type AudioEventType = 'play' | 'pause' | 'ended' | 'timeupdate' | 'durationchange' | 'error';
type AudioListener = (data?: unknown) => void;

class WebAudioPlayer {
  private audioA: HTMLAudioElement;
  private audioB: HTMLAudioElement;
  private activeIsB: boolean = false;
  
  private listeners: Map<AudioEventType, Set<AudioListener>> = new Map();

  // Web Audio Context & Nodes
  private audioCtx: AudioContext | null = null;
  private gainA: GainNode | null = null;
  private gainB: GainNode | null = null;
  
  private eqFilters: BiquadFilterNode[] = [];
  
  // Audiophile DSP
  private compressorNode: DynamicsCompressorNode | null = null;
  private waveShaperNode: WaveShaperNode | null = null;
  private cfWetGain: GainNode | null = null;
  private _pitchCorrection: boolean = true;
  
  // Experimental Features
  private subBassGain: GainNode | null = null;
  private vrPassR: GainNode | null = null;
  private vrInvRtoL: GainNode | null = null;
  private vrInvRtoR: GainNode | null = null;
  private vrLtoR: GainNode | null = null;
  private vinylGain: GainNode | null = null;
  private vinylBufferSource: AudioBufferSourceNode | null = null;
  private djTransitions: boolean = false;
  private tapeStopInterval: number | null = null;
  
  // SonicVault HD Master Engine
  private hdPreGainNode: GainNode | null = null;
  private hdBassNode: BiquadFilterNode | null = null;
  private hdMudDipNode: BiquadFilterNode | null = null;
  private hdVocalNode: BiquadFilterNode | null = null;
  private hdDeEssNode: BiquadFilterNode | null = null;
  private hdAirNode: BiquadFilterNode | null = null;
  
  // Exclusives to Ultimate Richness
  private hdLimiterNode: DynamicsCompressorNode | null = null;

  // Spatial Audio & Visualization
  private panner3DNode: PannerNode | null = null;
  private convolverNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private orbitRef: number = 0;
  private orbitAngle: number = 0;
  private analyser: AnalyserNode | null = null;
  private pannerNode: StereoPannerNode | null = null;
  
  private sleepTimerId: number | null = null;
  private _mainVolume: number = 1.0;
  private _crossfadeSeconds: number = 0.0;

  get currentAudio() { return this.activeIsB ? this.audioB : this.audioA; }
  get previousAudio() { return this.activeIsB ? this.audioA : this.audioB; }
  get currentGain() { return this.activeIsB ? this.gainB : this.gainA; }
  get previousGain() { return this.activeIsB ? this.gainA : this.gainB; }

  constructor() {
    this.audioA = new Audio();
    this.audioB = new Audio();
    
    [this.audioA, this.audioB].forEach(audio => {
      audio.crossOrigin = 'anonymous';
      audio.preload = 'metadata';
      (audio as any).preservesPitch = this._pitchCorrection;

      audio.addEventListener('play',           () => { if (audio === this.currentAudio) this.emit('play') });
      audio.addEventListener('pause',          () => { if (audio === this.currentAudio) this.emit('pause') });
      audio.addEventListener('ended',          () => { if (audio === this.currentAudio) this.emit('ended') });
      audio.addEventListener('durationchange', () => { if (audio === this.currentAudio) this.emit('durationchange') });
      audio.addEventListener('timeupdate',     () => {
        if (audio === this.currentAudio) {
          this.emit('timeupdate', {
            position: audio.currentTime,
            duration: isFinite(audio.duration) ? audio.duration : 0,
          });
        }
      });
      audio.addEventListener('error', (e) => { if (audio === this.currentAudio) this.emit('error', e) });
    });
  }

  on(event: AudioEventType, cb: AudioListener) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(cb);
    return () => this.listeners.get(event)?.delete(cb);
  }

  private emit(event: AudioEventType, data?: unknown) {
    this.listeners.get(event)?.forEach(cb => cb(data));
  }
  
  setCrossfade(seconds: number) {
    this._crossfadeSeconds = Math.max(0, seconds);
  }

  async load(url: string) {
    // Swap active player
    this.activeIsB = !this.activeIsB;
    this.currentAudio.src = url;
    this.currentAudio.load();
  }

  private initAudioContext() {
    if (this.audioCtx) return;

    const actx = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.audioCtx = actx;
    
    const sourceA = actx.createMediaElementSource(this.audioA);
    const sourceB = actx.createMediaElementSource(this.audioB);

    this.gainA = actx.createGain();
    this.gainB = actx.createGain();
    
    // Initially A is fully loud, B is silent (since A is default)
    this.gainA.gain.value = this._mainVolume;
    this.gainB.gain.value = 0;

    sourceA.connect(this.gainA);
    sourceB.connect(this.gainB);

    // Merge nodes
    const masterGain = actx.createGain();
    this.gainA.connect(masterGain);
    this.gainB.connect(masterGain);

    // 15-Band EQ frequencies
    const freqs = [25, 40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000];
    let lastNode: AudioNode = masterGain;

    freqs.forEach((freq, i) => {
      const filter = actx.createBiquadFilter();
      if (i === 0) filter.type = 'lowshelf';
      else if (i === freqs.length - 1) filter.type = 'highshelf';
      else filter.type = 'peaking';
      
      filter.frequency.value = freq;
      filter.Q.value = 1.0;
      filter.gain.value = 0; // Default flat
      
      this.eqFilters.push(filter);
      lastNode.connect(filter);
      lastNode = filter;
    });

    // --- PSYCHOACOUSTIC BASS EXCITER ---
    // Grabs the low-mids, adds rich harmonics, and removes harsh highs.
    // The ear hears these harmonics and perceives deep bass even if the song has none.
    const subBassBandpass = actx.createBiquadFilter();
    subBassBandpass.type = 'bandpass';
    subBassBandpass.frequency.value = 90;
    subBassBandpass.Q.value = 1.0;
    
    const subBassShaper = actx.createWaveShaper();
    subBassShaper.curve = this.makeDistortionCurve(60); // Warm harmonic generation
    
    const subBassLowpass = actx.createBiquadFilter();
    subBassLowpass.type = 'lowpass';
    subBassLowpass.frequency.value = 250; // Keep the warmth, discard high hiss

    this.subBassGain = actx.createGain();
    this.subBassGain.gain.value = 0; // Off by default

    // Parallel processing
    lastNode.connect(subBassBandpass);
    subBassBandpass.connect(subBassShaper);
    subBassShaper.connect(subBassLowpass);
    subBassLowpass.connect(this.subBassGain);
    
    const preVocalMixer = actx.createGain();
    lastNode.connect(preVocalMixer);
    this.subBassGain.connect(preVocalMixer);
    lastNode = preVocalMixer;

    // --- VOCAL REMOVER (Phase Cancellation) ---
    const vrSplitter = actx.createChannelSplitter(2);
    const vrMerger = actx.createChannelMerger(2);
    lastNode.connect(vrSplitter);
    
    const vrPassL = actx.createGain(); vrPassL.gain.value = 1;
    this.vrPassR = actx.createGain(); this.vrPassR.gain.value = 1;
    
    this.vrInvRtoL = actx.createGain(); this.vrInvRtoL.gain.value = 0;
    this.vrInvRtoR = actx.createGain(); this.vrInvRtoR.gain.value = 0;
    this.vrLtoR = actx.createGain(); this.vrLtoR.gain.value = 0;
    
    vrSplitter.connect(vrPassL, 0); vrPassL.connect(vrMerger, 0, 0);
    vrSplitter.connect(this.vrPassR, 1); this.vrPassR.connect(vrMerger, 0, 1);
    
    vrSplitter.connect(this.vrInvRtoL, 1); this.vrInvRtoL.connect(vrMerger, 0, 0); // R inverted to L
    vrSplitter.connect(this.vrInvRtoR, 1); this.vrInvRtoR.connect(vrMerger, 0, 1); // R inverted to R
    vrSplitter.connect(this.vrLtoR, 0); this.vrLtoR.connect(vrMerger, 0, 1);       // L normal to R

    lastNode = vrMerger;
    // --- COMPRESSOR (Night Mode) ---
    this.compressorNode = actx.createDynamicsCompressor();
    this.compressorNode.threshold.value = -24;
    this.compressorNode.knee.value = 30;
    this.compressorNode.ratio.value = 1; // 1 = off by default
    this.compressorNode.attack.value = 0.003;
    this.compressorNode.release.value = 0.25;
    
    lastNode.connect(this.compressorNode);
    lastNode = this.compressorNode;

    // --- TUBE SATURATION (Analogue Warmth) ---
    this.waveShaperNode = actx.createWaveShaper();
    this.waveShaperNode.oversample = '4x';
    this.waveShaperNode.curve = this.makeDistortionCurve(0); // 0 = clean by default
    lastNode.connect(this.waveShaperNode);
    lastNode = this.waveShaperNode;

    // --- CROSSFEED (Chu Moy / Binaural Width) ---
    const cfSplitter = actx.createChannelSplitter(2);
    const cfMerge = actx.createChannelMerger(2);
    lastNode.connect(cfSplitter);
    
    // Dry signals
    const dryGainL = actx.createGain(); dryGainL.gain.value = 1;
    const dryGainR = actx.createGain(); dryGainR.gain.value = 1;
    cfSplitter.connect(dryGainL, 0); // L -> L Out
    cfSplitter.connect(dryGainR, 1); // R -> R Out
    dryGainL.connect(cfMerge, 0, 0); // -> L in
    dryGainR.connect(cfMerge, 0, 1); // -> R in

    // Wet signals (Crossfeed delays & filters)
    this.cfWetGain = actx.createGain();
    this.cfWetGain.gain.value = 0; // Off by default

    const delayL2R = actx.createDelay(); delayL2R.delayTime.value = 0.0003; // 300us
    const lpfL2R = actx.createBiquadFilter(); lpfL2R.type = 'lowpass'; lpfL2R.frequency.value = 700;
    cfSplitter.connect(delayL2R, 0); // L out
    delayL2R.connect(lpfL2R);
    lpfL2R.connect(this.cfWetGain);
    this.cfWetGain.connect(cfMerge, 0, 1); // Mix into R

    const delayR2L = actx.createDelay(); delayR2L.delayTime.value = 0.0003; // 300us
    const lpfR2L = actx.createBiquadFilter(); lpfR2L.type = 'lowpass'; lpfR2L.frequency.value = 700;
    cfSplitter.connect(delayR2L, 1); // R out
    delayR2L.connect(lpfR2L);
    lpfR2L.connect(this.cfWetGain);
    this.cfWetGain.connect(cfMerge, 0, 0); // Mix into L

    lastNode = cfMerge;
    // --- REVERB (Studio Convolver) ---
    this.convolverNode = actx.createConvolver();
    this.reverbGain = actx.createGain();
    this.reverbGain.gain.value = 0; // Off by default

    // Synthetic impulse response (2.5 seconds reverb)
    const length = actx.sampleRate * 2.5; 
    const impulse = actx.createBuffer(2, length, actx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const channel = impulse.getChannelData(c);
      for (let i = 0; i < length; i++) {
        channel[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.5);
      }
    }
    this.convolverNode.buffer = impulse;

    // --- 8D SPATIAL PANNER (HRTF) ---
    this.panner3DNode = actx.createPanner();
    this.panner3DNode.panningModel = 'HRTF';
    this.panner3DNode.distanceModel = 'inverse';
    this.panner3DNode.refDistance = 1;
    this.panner3DNode.maxDistance = 10000;
    this.panner3DNode.rolloffFactor = 1;
    this.panner3DNode.positionX.value = 0;
    this.panner3DNode.positionY.value = 0;
    this.panner3DNode.positionZ.value = 1;

    // Standard Stereo Panner (Balance)
    this.pannerNode = actx.createStereoPanner();
    this.pannerNode.pan.value = 0;

    this.analyser = actx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;

    // Routing
    // EQ -> 3D Panner -> Reverb (Parallel) -> Stereo Pan -> Analyser -> Destination
    lastNode.connect(this.panner3DNode);
    
    // Wet Reverb Path
    this.panner3DNode.connect(this.convolverNode);
    this.convolverNode.connect(this.reverbGain);
    
    // Mix Dry & Wet together
    const mixGain = actx.createGain();
    this.panner3DNode.connect(mixGain);
    this.reverbGain.connect(mixGain);

    mixGain.connect(this.pannerNode);
    // (Previous direct connection replaced by routing below)

    // --- SONICVAULT HD MASTER ENGINE (Massive Rich Clarity Array) ---
    // Pre-gain prevents digital peaking when massive EQ boosts are applied
    this.hdPreGainNode = actx.createGain();
    this.hdPreGainNode.gain.value = 1.0; 

    // Punchy 65Hz cinematic bass boost (Peaking filter prevents subsonic rumble from squashing the track)
    this.hdBassNode = actx.createBiquadFilter();
    this.hdBassNode.type = 'peaking';
    this.hdBassNode.frequency.value = 65;
    this.hdBassNode.Q.value = 0.8;
    this.hdBassNode.gain.value = 0; 

    // Warm punch at 150Hz (This produces the physical 'Richness' without distortion)
    this.hdMudDipNode = actx.createBiquadFilter();
    this.hdMudDipNode.type = 'peaking';
    this.hdMudDipNode.frequency.value = 150;
    this.hdMudDipNode.Q.value = 0.8;
    this.hdMudDipNode.gain.value = 0; 
    
    // Pristine Vocals at 2500Hz
    this.hdVocalNode = actx.createBiquadFilter();
    this.hdVocalNode.type = 'peaking';
    this.hdVocalNode.frequency.value = 2500;
    this.hdVocalNode.Q.value = 1.0;
    this.hdVocalNode.gain.value = 0; 

    // 6kHz De-Esser (Eliminates the "Sss" effectively for CMF Buds)
    this.hdDeEssNode = actx.createBiquadFilter();
    this.hdDeEssNode.type = 'peaking';
    this.hdDeEssNode.frequency.value = 6000;
    this.hdDeEssNode.Q.value = 1.4;
    this.hdDeEssNode.gain.value = 0;

    // 12kHz Air
    this.hdAirNode = actx.createBiquadFilter();
    this.hdAirNode.type = 'highshelf';
    this.hdAirNode.frequency.value = 12000;
    this.hdAirNode.gain.value = 0; 
    
    // Limiter (Prevents the audio from "cracking" or "breaking")
    this.hdLimiterNode = actx.createDynamicsCompressor();
    this.hdLimiterNode.threshold.value = -0.1;
    this.hdLimiterNode.knee.value = 0;
    this.hdLimiterNode.ratio.value = 20; // Brickwall
    this.hdLimiterNode.attack.value = 0.002;
    this.hdLimiterNode.release.value = 0.1;

    mixGain.disconnect(); 
    mixGain.connect(this.hdPreGainNode);
    this.hdPreGainNode.connect(this.hdBassNode);
    this.hdBassNode.connect(this.hdMudDipNode);
    this.hdMudDipNode.connect(this.hdVocalNode);
    this.hdVocalNode.connect(this.hdDeEssNode);
    this.hdDeEssNode.connect(this.hdAirNode);
    this.hdAirNode.connect(this.hdLimiterNode);
    this.hdLimiterNode.connect(this.pannerNode);

    this.pannerNode.connect(this.analyser);
    this.analyser.connect(actx.destination);

    // --- VINYL CRACKLE & HISS ---
    this.vinylGain = actx.createGain();
    this.vinylGain.gain.value = 0; // Off initially
    this.vinylGain.connect(actx.destination); // Connect directly to destination bypassing filters

    const sampleRate = actx.sampleRate;
    const bufferSize = sampleRate * 10; // 10 seconds loop
    const vinylBuffer = actx.createBuffer(2, bufferSize, sampleRate);
    
    const noiseL = vinylBuffer.getChannelData(0);
    const noiseR = vinylBuffer.getChannelData(1);
    
    for (let i = 0; i < bufferSize; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.05;
        const crackle = Math.random() > 0.9999 ? (Math.random() * 2 - 1) * 0.8 : 0;
        const pop = Math.random() > 0.999 ? (Math.random() * 2 - 1) * 0.2 : 0;
        
        noiseL[i] = hiss + crackle + pop;
        noiseR[i] = hiss + crackle + pop;
    }
    
    this.vinylBufferSource = actx.createBufferSource();
    this.vinylBufferSource.buffer = vinylBuffer;
    this.vinylBufferSource.loop = true;
    
    const vinylFilter = actx.createBiquadFilter();
    vinylFilter.type = 'bandpass';
    vinylFilter.frequency.value = 4000;
    vinylFilter.Q.value = 0.5;
    
    this.vinylBufferSource.connect(vinylFilter);
    vinylFilter.connect(this.vinylGain);
    this.vinylBufferSource.start();
  }

  getFrequencyData(array: Uint8Array) {
    if (this.analyser) {
      this.analyser.getByteFrequencyData(array as any);
    }
  }

  updateEQ(bands: number[]) {
    if (!this.audioCtx) this.initAudioContext();
    bands.forEach((val, i) => {
      if (this.eqFilters[i]) {
        this.eqFilters[i].gain.value = val;
      }
    });
  }

  updateEightD(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (!this.panner3DNode) return;
    
    if (this.orbitRef) cancelAnimationFrame(this.orbitRef);
    
    if (active) {
      const orbit = () => {
        if (!this.panner3DNode) return;
        this.orbitAngle += 0.015; // Smooth orbit speed
        // Circle around the listener head (radius 3)
        this.panner3DNode.positionX.value = Math.sin(this.orbitAngle) * 4;
        this.panner3DNode.positionZ.value = Math.cos(this.orbitAngle) * 4;
        this.orbitRef = requestAnimationFrame(orbit);
      };
      orbit();
    } else {
      // Smoothly snap back to dead front center
      this.panner3DNode.positionX.setTargetAtTime(0, this.audioCtx!.currentTime, 0.5);
      this.panner3DNode.positionZ.setTargetAtTime(1, this.audioCtx!.currentTime, 0.5);
    }
  }

  updateReverb(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.reverbGain && this.audioCtx) {
      // Mix reverb in at 60% wetness
      this.reverbGain.gain.setTargetAtTime(active ? 0.6 : 0, this.audioCtx.currentTime, 0.5);
    }
  }

  updateBalance(balance: number) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.pannerNode && this.audioCtx) {
      this.pannerNode.pan.setTargetAtTime(balance, this.audioCtx.currentTime, 0.05);
    }
  }

  // --- NEW AUDIOPHILE EFFECTS ---
  
  private makeDistortionCurve(amount: number) {
    if (amount === 0) return null;
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  updateTubeSaturation(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.waveShaperNode) {
      this.waveShaperNode.curve = this.makeDistortionCurve(active ? 50 : 0);
    }
  }

  updateCompression(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.compressorNode && this.audioCtx) {
      this.compressorNode.ratio.setTargetAtTime(active ? 4 : 1, this.audioCtx.currentTime, 0.1);
    }
  }

  updateCrossfeed(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.cfWetGain && this.audioCtx) {
      this.cfWetGain.gain.setTargetAtTime(active ? 0.25 : 0, this.audioCtx.currentTime, 0.1);
    }
  }

  updatePitchCorrection(active: boolean) {
    this._pitchCorrection = active;
    (this.audioA as any).preservesPitch = active;
    (this.audioB as any).preservesPitch = active;
  }

  // --- EXPERIMENTAL EFFECTS ---

  updateSubBass(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.subBassGain && this.audioCtx) {
      this.subBassGain.gain.setTargetAtTime(active ? 1.0 : 0, this.audioCtx.currentTime, 0.1);
    }
  }

  updateVocalRemover(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (!this.vrPassR || !this.audioCtx) return;
    const t = this.audioCtx.currentTime;
    if (active) {
      this.vrPassR.gain.setTargetAtTime(0, t, 0.05); 
      this.vrInvRtoL!.gain.setTargetAtTime(-1, t, 0.05);
      this.vrLtoR!.gain.setTargetAtTime(1, t, 0.05); 
      this.vrInvRtoR!.gain.setTargetAtTime(-1, t, 0.05);
    } else {
      this.vrPassR.gain.setTargetAtTime(1, t, 0.05);
      this.vrInvRtoL!.gain.setTargetAtTime(0, t, 0.05);
      this.vrLtoR!.gain.setTargetAtTime(0, t, 0.05);
      this.vrInvRtoR!.gain.setTargetAtTime(0, t, 0.05);
    }
  }

  updateVinylCrackle(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (this.vinylGain && this.audioCtx) {
      this.vinylGain.gain.setTargetAtTime(active ? 0.3 : 0, this.audioCtx.currentTime, 0.5);
    }
  }

  updateDJTransitions(active: boolean) {
    this.djTransitions = active;
  }

  updateHdMasterMode(active: boolean) {
    if (!this.audioCtx) this.initAudioContext();
    if (!this.audioCtx) return;
    const t = this.audioCtx.currentTime;
    
    // Application of Massive, Clipping-Free V-Curve (Pushed into limiter for richness)
    if (this.hdPreGainNode) {
      this.hdPreGainNode.gain.setTargetAtTime(active ? 0.9 : 1.0, t, 0.1);
    }
    if (this.hdBassNode) {
      this.hdBassNode.gain.setTargetAtTime(active ? 7.5 : 0, t, 0.1); 
    }
    if (this.hdMudDipNode) {
      this.hdMudDipNode.gain.setTargetAtTime(active ? 3.0 : 0, t, 0.1); // Warmth Boost instead of Dip
    }
    if (this.hdVocalNode) {
      this.hdVocalNode.gain.setTargetAtTime(active ? 4.5 : 0, t, 0.1); 
    }
    if (this.hdDeEssNode) {
      this.hdDeEssNode.gain.setTargetAtTime(active ? -2.5 : 0, t, 0.1); 
    }
    if (this.hdAirNode) {
      this.hdAirNode.gain.setTargetAtTime(active ? 3.5 : 0, t, 0.1); 
    }
  }

  updateSpeed(speed: number) {
    [this.audioA, this.audioB].forEach(a => a.playbackRate = Math.max(0.25, Math.min(3.0, speed)));
  }

  setSleepTimer(minutes: number) {
    if (this.sleepTimerId) {
      clearTimeout(this.sleepTimerId);
      this.sleepTimerId = null;
    }
    if (minutes > 0) {
      this.sleepTimerId = window.setTimeout(() => {
        this.pause();
        this.sleepTimerId = null;
      }, minutes * 60 * 1000);
    }
  }

  async play() {
    try {
      if (this.audioCtx?.state === 'suspended') {
        await this.audioCtx.resume();
      }
      if (!this.audioCtx) {
        this.initAudioContext();
      }
      
      const cf = this._crossfadeSeconds;
      
      // If we're starting a new track and previous is playing, crossfade (or stop immediately if cf is 0)
      if (!this.previousAudio.paused && this.previousGain && this.currentGain) {
        if (cf > 0) {
          const now = this.audioCtx!.currentTime;
          
          // Fade in new
          this.currentGain.gain.setValueAtTime(0, now);
          this.currentGain.gain.linearRampToValueAtTime(this._mainVolume, now + cf);
          
          // Fade out old
          this.previousGain.gain.cancelScheduledValues(now);
          this.previousGain.gain.setValueAtTime(this._mainVolume, now);
          this.previousGain.gain.linearRampToValueAtTime(0, now + cf);

          if (this.djTransitions) {
            const startSpeed = this.previousAudio.playbackRate;
            let steps = 0;
            const totalSteps = cf * 30; // approx 30fps
            if (this.tapeStopInterval) clearInterval(this.tapeStopInterval);
            this.tapeStopInterval = window.setInterval(() => {
              steps++;
              const ratio = 1 - Math.min(1, steps / totalSteps);
              this.previousAudio.playbackRate = Math.max(0.1, startSpeed * ratio);
              if (steps >= totalSteps) {
                if (this.tapeStopInterval) clearInterval(this.tapeStopInterval);
                this.previousAudio.pause();
                this.previousAudio.playbackRate = startSpeed; // Reset for future plays
              }
            }, 33);
          } else {
            setTimeout(() => this.previousAudio.pause(), cf * 1000);
          }
        } else {
          this.currentGain.gain.value = this._mainVolume;
          this.previousGain.gain.value = 0;
          this.previousAudio.pause();
        }
      } else if (this.currentGain) {
        this.currentGain.gain.value = this._mainVolume;
        this.previousAudio.pause();
      }
      
      await this.currentAudio.play();
      
    } catch (e) {
      console.warn('[WebAudio] play failed:', e);
    }
  }

  pause() { 
    this.currentAudio.pause(); 
    this.previousAudio.pause();
  }

  seek(seconds: number) { this.currentAudio.currentTime = seconds; }

  setVolume(v: number) { 
    this._mainVolume = Math.max(0, Math.min(1, v));
    if (this.currentGain) {
      this.currentGain.gain.value = this._mainVolume;
    }
  }

  get currentTime() { return this.currentAudio.currentTime; }
  get duration()    { return isFinite(this.currentAudio.duration) ? this.currentAudio.duration : 0; }
  get paused()      { return this.currentAudio.paused; }
  get volume()      { return this._mainVolume; }
}

export const audioPlayer = new WebAudioPlayer();
