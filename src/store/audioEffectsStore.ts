import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { audioPlayer } from '../services/WebAudioService';

export type EQPreset = 'Custom' | 'Flat' | 'Bass Boost' | 'Electronic' | 'Acoustic' | 'Classical';

export interface AudioEffectsState {
  eqBands: number[]; // 15 bands: 25, 40, 63, 100, 160, 250, 400, 630, 1k, 1.6k, 2.5k, 4k, 6.3k, 10k, 16k
  eightDAudio: boolean;
  reverb: boolean;
  activePreset: EQPreset;
  speed: number;
  balance: number;
  
  // Audiophile Effects
  crossfeed: boolean;
  tubeSaturation: boolean;
  compression: boolean;
  pitchCorrection: boolean;

  // Experimental Features
  hdMasterMode: boolean;
  vocalRemover: boolean;
  subBass: boolean;
  vinylCrackle: boolean;
  djTransitions: boolean;
  visualizer: boolean;

  setBand: (index: number, value: number) => void;
  setEightDAudio: (active: boolean) => void;
  setReverb: (active: boolean) => void;
  applyPreset: (preset: EQPreset) => void;
  setSpeed: (speed: number) => void;
  setBalance: (balance: number) => void;
  
  setCrossfeed: (active: boolean) => void;
  setTubeSaturation: (active: boolean) => void;
  setCompression: (active: boolean) => void;
  setPitchCorrection: (active: boolean) => void;
  
  setHdMasterMode: (active: boolean) => void;
  setVocalRemover: (active: boolean) => void;
  setSubBass: (active: boolean) => void;
  setVinylCrackle: (active: boolean) => void;
  setDjTransitions: (active: boolean) => void;
  setVisualizer: (active: boolean) => void;
}

export const PRESETS: Record<Exclude<EQPreset, 'Custom'>, number[]> = {
  'Flat':       [0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0],
  'Bass Boost': [6,  6,  5,  4,  3,  1,  0,  0,  0,  0,  0,  0,  0,  0,  0],
  'Electronic': [5,  4,  4,  1,  0, -1, -2, -1,  0,  1,  3,  4,  5,  4,  4],
  'Acoustic':   [2,  3,  3,  2,  1,  0,  0,  0,  0,  1,  1,  2,  3,  2,  2],
  'Classical':  [3,  3,  2,  2,  1,  0,  0,  0,  0,  0,  1,  1,  2,  3,  3],
};

export const useAudioEffectsStore = create<AudioEffectsState>()(
  persist(
    (set, get) => ({
      eqBands: [...PRESETS.Flat],
      eightDAudio: false,
      reverb: false,
      activePreset: 'Flat',
      speed: 1.0,
      balance: 0.0,
      
      crossfeed: false,
      tubeSaturation: false,
      compression: false,
      pitchCorrection: true,
      
      hdMasterMode: false,
      vocalRemover: false,
      subBass: false,
      vinylCrackle: false,
      djTransitions: false,
      visualizer: false,

      setBand: (index, value) => {
        const bands = [...get().eqBands];
        bands[index] = value;
        set({ eqBands: bands, activePreset: 'Custom' });
        audioPlayer.updateEQ(bands);
      },

      setEightDAudio: (active) => {
        set({ eightDAudio: active });
        audioPlayer.updateEightD(active);
      },

      setReverb: (active) => {
        set({ reverb: active });
        audioPlayer.updateReverb(active);
      },

      applyPreset: (preset) => {
        if (preset === 'Custom') return;
        const bands = [...PRESETS[preset]];
        set({ activePreset: preset, eqBands: bands });
        audioPlayer.updateEQ(bands);
      },
      
      setSpeed: (s) => {
        set({ speed: s });
        audioPlayer.updateSpeed(s);
      },

      setBalance: (b) => {
        set({ balance: b });
        audioPlayer.updateBalance(b);
      },

      setCrossfeed: (active) => {
        set({ crossfeed: active });
        audioPlayer.updateCrossfeed(active);
      },
      setTubeSaturation: (active) => {
        set({ tubeSaturation: active });
        audioPlayer.updateTubeSaturation(active);
      },
      setCompression: (active) => {
        set({ compression: active });
        audioPlayer.updateCompression(active);
      },
      setPitchCorrection: (active) => {
        set({ pitchCorrection: active });
        audioPlayer.updatePitchCorrection(active);
      },
      
      setHdMasterMode: (active) => {
        if (active) {
          // Disable all other destructive effects when Ultimate is ON
          set({ 
            hdMasterMode: true,
            activePreset: 'Flat',
            eqBands: new Array(15).fill(0),
            subBass: false,
            vocalRemover: false,
            vinylCrackle: false,
            djTransitions: false,
            tubeSaturation: false,
            compression: false,
            crossfeed: false,
            reverb: false,
            eightDAudio: false
          });
          audioPlayer.updateEQ(new Array(15).fill(0));
          audioPlayer.updateSubBass(false);
          audioPlayer.updateVocalRemover(false);
          audioPlayer.updateVinylCrackle(false);
          audioPlayer.updateTubeSaturation(false);
          audioPlayer.updateCompression(false);
          audioPlayer.updateCrossfeed(false);
          audioPlayer.updateReverb(false);
          audioPlayer.updateEightD(false);
          
          audioPlayer.updateHdMasterMode(true);
        } else {
          set({ hdMasterMode: false });
          audioPlayer.updateHdMasterMode(false);
        }
      },
      
      setVocalRemover: (active) => {
        set({ vocalRemover: active });
        audioPlayer.updateVocalRemover(active);
      },
      setSubBass: (active) => {
        set({ subBass: active });
        audioPlayer.updateSubBass(active);
      },
      setVinylCrackle: (active) => {
        set({ vinylCrackle: active });
        audioPlayer.updateVinylCrackle(active);
      },
      setDjTransitions: (active) => {
        set({ djTransitions: active });
        audioPlayer.updateDJTransitions(active);
      },
      setVisualizer: (active) => {
        set({ visualizer: active });
      }
    }),
    {
      name: 'sonicvault-audio-effects',
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Migration from 10 to 15 bands
          if (state.eqBands && state.eqBands.length === 10) {
            state.eqBands = [...PRESETS.Flat];
            state.activePreset = 'Flat';
          }
          setTimeout(() => {
            audioPlayer.updateEQ(state.eqBands);
            audioPlayer.updateEightD(state.eightDAudio);
            audioPlayer.updateReverb(state.reverb);
            audioPlayer.updateSpeed(state.speed);
            audioPlayer.updateBalance(state.balance);
            audioPlayer.updateCrossfeed(state.crossfeed);
            audioPlayer.updateTubeSaturation(state.tubeSaturation);
            audioPlayer.updateCompression(state.compression);
            audioPlayer.updatePitchCorrection(state.pitchCorrection !== undefined ? state.pitchCorrection : true);
            
            // Experimental
            audioPlayer.updateHdMasterMode(state.hdMasterMode);
            audioPlayer.updateVocalRemover(state.vocalRemover);
            audioPlayer.updateSubBass(state.subBass);
            audioPlayer.updateVinylCrackle(state.vinylCrackle);
            audioPlayer.updateDJTransitions(state.djTransitions);
          }, 100);
        }
      }
    }
  )
);
