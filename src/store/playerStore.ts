import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Track } from '../types';
import { audioPlayer } from '../services/WebAudioService';
import { useLibraryStore } from './libraryStore';

interface PlayerStore {
  currentTrack:       Track | null;
  queue:              Track[];
  queueIndex:         number;
  isPlaying:          boolean;
  position:           number;
  duration:           number;
  repeat:             'off' | 'one' | 'all';
  shuffle:            boolean;
  volume:             number;
  isMiniPlayerVisible:boolean;
  originalQueue:      Track[];

  playTrack:          (track: Track, queue?: Track[]) => void;
  playQueue:          (tracks: Track[], startIndex?: number) => void;
  togglePlay:         () => void;
  next:               () => void;
  previous:           () => void;
  seekTo:             (seconds: number) => void;
  toggleRepeat:       () => void;
  toggleShuffle:      () => void;
  setVolume:          (v: number) => void;
  setPosition:        (p: number) => void;
  setDuration:        (d: number) => void;
  setIsPlaying:       (v: boolean) => void;
  addToQueue:         (track: Track) => void;
  removeFromQueue:    (index: number) => void;
  clearQueue:         () => void;
  reorderQueue:       (from: number, to: number) => void;
  setCurrentTrack:    (track: Track | null) => void;
  setQueueIndex:      (i: number) => void;
  hideMiniPlayer:     () => void;
}

// Wire up audio events to the store
function wireAudioEvents(store: typeof usePlayerStore) {
  audioPlayer.on('play',  () => store.getState().setIsPlaying(true));
  audioPlayer.on('pause', () => store.getState().setIsPlaying(false));
  audioPlayer.on('timeupdate', (data) => {
    const { position, duration } = data as { position: number; duration: number };
    store.getState().setPosition(position);
    store.getState().setDuration(duration);
    
    if ('mediaSession' in navigator && isFinite(duration) && duration > 0) {
      try {
        navigator.mediaSession.setPositionState({
          duration: duration,
          playbackRate: 1, // Will update when we add speed control
          position: position
        });
      } catch (e) { /* Ignore DOMException if position is slightly off bounds occasionally */ }
    }
  });
  audioPlayer.on('ended', () => {
    const { repeat } = store.getState();
    if (repeat === 'one') {
      audioPlayer.seek(0);
      audioPlayer.play();
    } else {
      store.getState().next();
    }
  });
  audioPlayer.on('error', () => {
    setTimeout(() => store.getState().next(), 1200);
  });

  // Wire up Media Session Actions
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => store.getState().togglePlay());
    navigator.mediaSession.setActionHandler('pause', () => store.getState().togglePlay());
    navigator.mediaSession.setActionHandler('previoustrack', () => store.getState().previous());
    navigator.mediaSession.setActionHandler('nexttrack', () => store.getState().next());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (details.seekTime !== undefined) {
        store.getState().seekTo(details.seekTime);
      }
    });
  }

  // Sync Metadata when track changes
  store.subscribe((state, prevState) => {
    if (state.currentTrack?.id !== prevState.currentTrack?.id) {
      const track = state.currentTrack;
      if (track && 'mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist,
          album: track.album || '',
          artwork: track.artwork ? [
            { src: track.artwork, sizes: '512x512', type: 'image/jpeg' },
          ] : []
        });
      }
    }
    if (state.isPlaying !== prevState.isPlaying) {
      if ('mediaSession' in navigator) {
         navigator.mediaSession.playbackState = state.isPlaying ? 'playing' : 'paused';
      }
    }
  });
}

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      currentTrack:        null,
      queue:               [],
      queueIndex:          0,
      isPlaying:           false,
      position:            0,
      duration:            0,
      repeat:              'off',
      shuffle:             false,
      volume:              1,
      isMiniPlayerVisible: false,
      originalQueue:       [],

      playTrack: (track, queue) => {
        const q   = queue || [track];
        const idx = q.findIndex(t => t.id === track.id);
        get().playQueue(q, idx >= 0 ? idx : 0);
      },

      playQueue: (tracks, startIndex = 0) => {
        const track = tracks[startIndex];
        if (!track) return;
        audioPlayer.load(track.path);
        audioPlayer.play();
        audioPlayer.setVolume(get().volume);
        set({
          queue:               tracks,
          queueIndex:          startIndex,
          currentTrack:        track,
          isPlaying:           true,
          isMiniPlayerVisible: true,
          originalQueue:       tracks,
        });
        useLibraryStore.getState().incrementPlayCount(track.id);
      },

      togglePlay: () => {
        if (get().isPlaying) { audioPlayer.pause(); set({ isPlaying: false }); }
        else                 { audioPlayer.play();  set({ isPlaying: true }); }
      },

      next: () => {
        const { queue, queueIndex, repeat } = get();
        let nextIdx = queueIndex + 1;
        if (nextIdx >= queue.length) {
          if (repeat === 'all') nextIdx = 0;
          else { audioPlayer.pause(); set({ isPlaying: false }); return; }
        }
        const track = queue[nextIdx];
        audioPlayer.load(track.path);
        audioPlayer.play();
        set({ queueIndex: nextIdx, currentTrack: track, isPlaying: true });
        useLibraryStore.getState().incrementPlayCount(track.id);
      },

      previous: () => {
        const { queue, queueIndex, position } = get();
        if (position > 3) { audioPlayer.seek(0); return; }
        const prevIdx = Math.max(0, queueIndex - 1);
        const track = queue[prevIdx];
        audioPlayer.load(track.path);
        audioPlayer.play();
        set({ queueIndex: prevIdx, currentTrack: track, isPlaying: true });
      },

      seekTo: (seconds) => { audioPlayer.seek(seconds); set({ position: seconds }); },

      toggleRepeat: () => {
        const { repeat } = get();
        const next = repeat === 'off' ? 'one' : repeat === 'one' ? 'all' : 'off';
        set({ repeat: next });
      },

      toggleShuffle: () => {
        const { shuffle, queue, originalQueue, queueIndex, currentTrack } = get();
        if (!shuffle) {
          const rest    = queue.filter((_, i) => i !== queueIndex);
          const shuffled = [...rest].sort(() => Math.random() - 0.5);
          const newQueue = currentTrack ? [currentTrack, ...shuffled] : shuffled;
          set({ shuffle: true, queue: newQueue, queueIndex: 0 });
        } else {
          const newIdx = originalQueue.findIndex(t => t.id === currentTrack?.id);
          set({ shuffle: false, queue: originalQueue, queueIndex: Math.max(0, newIdx) });
        }
      },

      setVolume: (v) => { audioPlayer.setVolume(v); set({ volume: v }); },

      setPosition:     (p) => set({ position: p }),
      setDuration:     (d) => set({ duration: d }),
      setIsPlaying:    (v) => set({ isPlaying: v }),

      addToQueue: (track) => {
        set(s => ({ queue: [...s.queue, track] }));
      },

      removeFromQueue: (index) => {
        const { queue, queueIndex } = get();
        const newQueue = queue.filter((_, i) => i !== index);
        set({ queue: newQueue, queueIndex: index < queueIndex ? queueIndex - 1 : queueIndex });
      },

      clearQueue: () => {
        audioPlayer.pause();
        set({ queue: [], queueIndex: 0, currentTrack: null, isPlaying: false, isMiniPlayerVisible: false });
      },

      reorderQueue: (from, to) => {
        const { queue } = get();
        const q = [...queue];
        const [moved] = q.splice(from, 1);
        q.splice(to, 0, moved);
        set({ queue: q });
      },

      setCurrentTrack:  (track) => set({ currentTrack: track }),
      setQueueIndex:    (i)     => set({ queueIndex: i }),
      hideMiniPlayer:   ()      => set({ isMiniPlayerVisible: false }),
    }),
    {
      name: 'sonicvault-player',
      partialize: (s) => ({ repeat: s.repeat, shuffle: s.shuffle, volume: s.volume }),
    }
  )
);

// Wire audio events after store is created
wireAudioEvents(usePlayerStore);
