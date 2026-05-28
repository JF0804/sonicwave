import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme       = 'dark' | 'amoled' | 'dim';
export type ArtworkSize = 'small' | 'medium' | 'large';

interface AppSettingsStore {
  theme:               Theme;
  artworkSize:         ArtworkSize;
  showArtworkInList:   boolean;
  crossfadeDuration:   number;
  gaplessPlayback:     boolean;
  normalizeVolume:     boolean;
  replayGain:          number;
  stopAfterCurrentTrack: boolean;
  autoScanOnLaunch:    boolean;
  ignoreShortTracks:   boolean;
  groupCompilations:   boolean;
  showTrackNumbers:    boolean;
  showDuration:        boolean;
  showBitrate:         boolean;
  defaultSortField:    string;
  defaultSortDir:      'asc' | 'desc';
  showLyrics:          boolean;
  sleepTimer:          number;

  setTheme:          (v: Theme) => void;
  setArtworkSize:    (v: ArtworkSize) => void;
  setCrossfade:      (v: number) => void;
  toggleNormalize:   () => void;
  toggleAutoScan:    () => void;
  toggleGapless:     () => void;
  toggleShortTracks: () => void;
  setDefaultSort:    (field: string, dir: 'asc' | 'desc') => void;
  setSleepTimer:     (minutes: number) => void;
  reset:             () => void;
}

const DEFAULTS = {
  theme:                 'dark' as Theme,
  artworkSize:           'medium' as ArtworkSize,
  showArtworkInList:     true,
  crossfadeDuration:     0,
  gaplessPlayback:       true,
  normalizeVolume:       false,
  replayGain:            0,
  stopAfterCurrentTrack: false,
  autoScanOnLaunch:      false,
  ignoreShortTracks:     true,
  groupCompilations:     true,
  showTrackNumbers:      true,
  showDuration:          true,
  showBitrate:           false,
  defaultSortField:      'title',
  defaultSortDir:        'asc' as 'asc' | 'desc',
  showLyrics:            false,
  sleepTimer:            0,
};

export const useAppSettings = create<AppSettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setTheme:         (theme) => set({ theme }),
      setArtworkSize:   (v)     => set({ artworkSize: v }),
      setCrossfade:     (v)     => {
        const value = Math.max(0, Math.min(12, v));
        set({ crossfadeDuration: value });
        import('../services/WebAudioService').then(m => m.audioPlayer.setCrossfade(value));
      },
      toggleNormalize:  ()      => set(s => ({ normalizeVolume: !s.normalizeVolume })),
      toggleAutoScan:   ()      => set(s => ({ autoScanOnLaunch: !s.autoScanOnLaunch })),
      toggleGapless:    ()      => set(s => ({ gaplessPlayback: !s.gaplessPlayback })),
      toggleShortTracks:()      => set(s => ({ ignoreShortTracks: !s.ignoreShortTracks })),
      setDefaultSort:   (field, dir) => set({ defaultSortField: field, defaultSortDir: dir }),
      setSleepTimer:    (minutes) => {
        set({ sleepTimer: minutes });
        import('../services/WebAudioService').then(m => m.audioPlayer.setSleepTimer(minutes));
      },
      reset:            ()      => set(DEFAULTS),
    }),
    { 
      name: 'sonicvault-settings',
      onRehydrateStorage: () => (state) => {
        if (state) {
          setTimeout(() => {
            import('../services/WebAudioService').then(m => {
              m.audioPlayer.setCrossfade(state.crossfadeDuration);
              m.audioPlayer.setSleepTimer(state.sleepTimer);
            });
          }, 100);
        }
      }
    }
  )
);
