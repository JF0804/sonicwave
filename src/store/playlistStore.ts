import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Playlist } from '../types';

interface PlaylistStore {
  playlists: Record<string, Playlist>;
  createPlaylist:           (name: string, description?: string) => Playlist;
  deletePlaylist:           (id: string) => void;
  renamePlaylist:           (id: string, name: string) => void;
  addTrackToPlaylist:       (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist:  (playlistId: string, trackId: string) => void;
  reorderPlaylistTrack:     (playlistId: string, from: number, to: number) => void;
  setPlaylistArtwork:       (playlistId: string, artwork: string) => void;
  getAllPlaylists:           () => Playlist[];
  getPlaylistById:          (id: string) => Playlist | undefined;
}

export const usePlaylistStore = create<PlaylistStore>()(
  persist(
    (set, get) => ({
      playlists: {},

      createPlaylist: (name, description) => {
        const playlist: Playlist = {
          id: crypto.randomUUID(),
          name, description,
          tracks: [],
          dateCreated: Date.now(),
          dateModified: Date.now(),
        };
        set(s => ({ playlists: { ...s.playlists, [playlist.id]: playlist } }));
        return playlist;
      },

      deletePlaylist: (id) => {
        set(s => { const { [id]: _, ...rest } = s.playlists; return { playlists: rest }; });
      },

      renamePlaylist: (id, name) => {
        set(s => ({
          playlists: { ...s.playlists, [id]: { ...s.playlists[id], name, dateModified: Date.now() } },
        }));
      },

      addTrackToPlaylist: (playlistId, trackId) => {
        const playlist = get().playlists[playlistId];
        if (!playlist || playlist.tracks.includes(trackId)) return;
        set(s => ({
          playlists: {
            ...s.playlists,
            [playlistId]: { ...playlist, tracks: [...playlist.tracks, trackId], dateModified: Date.now() },
          },
        }));
      },

      removeTrackFromPlaylist: (playlistId, trackId) => {
        const playlist = get().playlists[playlistId];
        if (!playlist) return;
        set(s => ({
          playlists: {
            ...s.playlists,
            [playlistId]: { ...playlist, tracks: playlist.tracks.filter(id => id !== trackId), dateModified: Date.now() },
          },
        }));
      },

      reorderPlaylistTrack: (playlistId, from, to) => {
        const playlist = get().playlists[playlistId];
        if (!playlist) return;
        const tracks = [...playlist.tracks];
        const [moved] = tracks.splice(from, 1);
        tracks.splice(to, 0, moved);
        set(s => ({
          playlists: { ...s.playlists, [playlistId]: { ...playlist, tracks, dateModified: Date.now() } },
        }));
      },

      setPlaylistArtwork: (playlistId, artwork) => {
        set(s => ({
          playlists: { ...s.playlists, [playlistId]: { ...s.playlists[playlistId], artwork } },
        }));
      },

      getAllPlaylists:  () => Object.values(get().playlists).sort((a, b) => b.dateModified - a.dateModified),
      getPlaylistById: (id) => get().playlists[id],
    }),
    { name: 'sonicvault-playlists' }
  )
);
