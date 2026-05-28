import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Track, Album, Artist, LibraryState } from '../types';

interface LibraryStore extends LibraryState {
  setTracks:           (tracks: Track[]) => void;
  addTrack:            (track: Track) => void;
  updateTrack:         (id: string, updates: Partial<Track>) => void;
  removeTrack:         (id: string) => void;
  setScanning:         (v: boolean) => void;
  setScanProgress:     (v: number) => void;
  buildAlbumsAndArtists: () => void;
  incrementPlayCount:  (id: string) => void;
  toggleFavorite:      (id: string) => void;
  setRating:           (id: string, rating: number) => void;
  getTrackById:        (id: string) => Track | undefined;
  getAllTracks:         () => Track[];
  getAlbumTracks:      (albumId: string) => Track[];
  getArtistTracks:     (artistId: string) => Track[];
  getFavorites:        () => Track[];
  getRecentlyPlayed:   () => Track[];
  getMostPlayed:       () => Track[];
  searchTracks:        (query: string) => Track[];
}

export const useLibraryStore = create<LibraryStore>()(
  persist(
    (set, get) => ({
      tracks: {},
      albums: {},
      artists: {},
      isScanning: false,
      scanProgress: 0,
      totalTracks: 0,

      setTracks: (tracks) => {
        const trackMap: Record<string, Track> = {};
        tracks.forEach(t => { trackMap[t.id] = t; });
        set({ tracks: trackMap, totalTracks: tracks.length });
        get().buildAlbumsAndArtists();
        
        // Background duration enrichment (safe batching to prevent crashing Audio elements)
        setTimeout(() => {
          const state = get();
          const needsDuration = Object.values(state.tracks).filter(t => t.duration === 0);
          let i = 0;
          const processBatch = () => {
             const batch = needsDuration.slice(i, i + 5);
             if (batch.length === 0) return;
             
             batch.forEach(t => {
                const a = new Audio();
                a.preload = 'metadata';
                a.onloadedmetadata = () => {
                  if (a.duration && a.duration !== Infinity && !isNaN(a.duration)) {
                    get().updateTrack(t.id, { duration: a.duration });
                  }
                };
                a.src = t.path;
             });
             i += 5;
             setTimeout(processBatch, 200);
          };
          processBatch();
        }, 1500);
      },

      addTrack: (track) => {
        set(state => ({
          tracks: { ...state.tracks, [track.id]: track },
          totalTracks: state.totalTracks + 1,
        }));
        get().buildAlbumsAndArtists();
      },

      updateTrack: (id, updates) => {
        set(state => ({
          tracks: { ...state.tracks, [id]: { ...state.tracks[id], ...updates } },
        }));
        get().buildAlbumsAndArtists();
      },

      removeTrack: (id) => {
        set(state => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { [id]: _, ...rest } = state.tracks;
          return { tracks: rest, totalTracks: state.totalTracks - 1 };
        });
        get().buildAlbumsAndArtists();
      },

      setScanning:     (v) => set({ isScanning: v }),
      setScanProgress: (v) => set({ scanProgress: v }),

      buildAlbumsAndArtists: () => {
        const { tracks } = get();
        const albumMap:  Record<string, Album>  = {};
        const artistMap: Record<string, Artist> = {};

        Object.values(tracks).forEach(track => {
          const albumKey = `${track.album}__${track.artist}`;
          if (!albumMap[albumKey]) {
            albumMap[albumKey] = {
              id: albumKey, title: track.album || 'Unknown Album',
              artist: track.artist || 'Unknown Artist',
              artwork: track.artwork, artworkColor: track.artworkColor,
              year: track.year || '', genre: track.genre || '',
              trackCount: 0, tracks: [],
            };
          }
          albumMap[albumKey].tracks.push(track.id);
          albumMap[albumKey].trackCount++;
          if (!albumMap[albumKey].artwork && track.artwork) albumMap[albumKey].artwork = track.artwork;

          const artistKey = track.artist || 'Unknown Artist';
          if (!artistMap[artistKey]) {
            artistMap[artistKey] = {
              id: artistKey, name: track.artist || 'Unknown Artist',
              albumCount: 0, trackCount: 0, albums: [], tracks: [],
            };
          }
          artistMap[artistKey].tracks.push(track.id);
          artistMap[artistKey].trackCount++;
          if (!artistMap[artistKey].albums.includes(albumKey)) {
            artistMap[artistKey].albums.push(albumKey);
            artistMap[artistKey].albumCount++;
          }
        });

        set({ albums: albumMap, artists: artistMap });
      },

      incrementPlayCount: (id) => {
        set(state => ({
          tracks: {
            ...state.tracks,
            [id]: {
              ...state.tracks[id],
              playCount: (state.tracks[id]?.playCount || 0) + 1,
              lastPlayed: Date.now(),
            },
          },
        }));
      },

      toggleFavorite: (id) => {
        set(state => ({
          tracks: {
            ...state.tracks,
            [id]: { ...state.tracks[id], isFavorite: !state.tracks[id]?.isFavorite },
          },
        }));
      },

      setRating: (id, rating) => {
        set(state => ({
          tracks: { ...state.tracks, [id]: { ...state.tracks[id], rating } },
        }));
      },

      getTrackById:  (id) => get().tracks[id],
      getAllTracks:  () => Object.values(get().tracks),
      getAlbumTracks: (albumId) => {
        const album = get().albums[albumId];
        if (!album) return [];
        return album.tracks.map(id => get().tracks[id]).filter(Boolean) as Track[];
      },
      getArtistTracks: (artistId) => {
        const artist = get().artists[artistId];
        if (!artist) return [];
        return artist.tracks.map(id => get().tracks[id]).filter(Boolean) as Track[];
      },
      getFavorites: () => Object.values(get().tracks).filter(t => t.isFavorite),
      getRecentlyPlayed: () =>
        Object.values(get().tracks)
          .filter(t => t.lastPlayed)
          .sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0))
          .slice(0, 50),
      getMostPlayed: () =>
        Object.values(get().tracks)
          .filter(t => t.playCount > 0)
          .sort((a, b) => b.playCount - a.playCount)
          .slice(0, 50),
      searchTracks: (query) => {
        const q = query.toLowerCase();
        return Object.values(get().tracks).filter(t =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
        );
      },
    }),
    { name: 'sonicvault-library' }
  )
);
