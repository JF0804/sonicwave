import { useAudioEffectsStore, PRESETS } from '../store/audioEffectsStore';
import type { EQPreset } from '../store/audioEffectsStore';

const BANDS = [25, 40, 63, 100, 160, 250, 400, 630, '1k', '1.6k', '2.5k', '4k', '6.3k', '10k', '16k'];

export function AudioEffectsScreen() {
  const { 
    eqBands, eightDAudio, reverb, activePreset, speed, balance, 
    crossfeed, tubeSaturation, compression, pitchCorrection,
    hdMasterMode, vocalRemover, subBass, vinylCrackle, djTransitions, visualizer,
    setBand, setEightDAudio, setReverb, applyPreset, setSpeed, setBalance,
    setCrossfeed, setTubeSaturation, setCompression, setPitchCorrection,
    setHdMasterMode, setVocalRemover, setSubBass, setVinylCrackle, setDjTransitions, setVisualizer
  } = useAudioEffectsStore();

  return (
    <div className="screen">
      <h1 className="screen-title">Audio Effects</h1>

      {/* Hero Master Mode Card */}
      <div 
        className={`settings-section master-hero-card ${hdMasterMode ? 'active' : ''}`}
        onClick={() => setHdMasterMode(!hdMasterMode)}
        style={{
          padding: '30px', 
          marginBottom: '30px', 
          cursor: 'pointer',
          background: hdMasterMode 
            ? 'linear-gradient(135deg, rgba(147, 51, 234, 0.15), rgba(79, 70, 229, 0.15))' 
            : 'var(--surface-color)',
          border: hdMasterMode ? '1px solid rgba(147, 51, 234, 0.5)' : '1px solid var(--border-color)',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          boxShadow: hdMasterMode ? '0 10px 30px rgba(147, 51, 234, 0.2)' : 'none',
          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
        }}
      >
        <div style={{
          width: '60px', height: '60px', borderRadius: '50%', flexShrink: 0,
          background: hdMasterMode ? 'linear-gradient(135deg, #9333ea, #4f46e5)' : 'rgba(255,255,255,0.05)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', marginRight: '24px',
          boxShadow: hdMasterMode ? '0 0 20px rgba(147, 51, 234, 0.5)' : 'none',
          color: hdMasterMode ? '#fff' : 'rgba(255,255,255,0.4)',
          transition: 'all 0.3s ease'
        }}>
          💎
        </div>
        <div style={{ flex: 1, paddingRight: '20px' }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 4, color: hdMasterMode ? '#fff' : 'var(--text-primary)' }}>SonicVault Ultimate Richness</h2>
          <p style={{ fontSize: 13, color: hdMasterMode ? 'rgba(255,255,255,0.8)' : 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
            Instantly engages a massive, clipping-free mastering engine. Fills out tracks with huge cinematic bass (+6dB), pushes vocals incredibly loud, and saturates the mix into a brickwall limiter for pure audio richness. Activating this overrides all other effects.
          </p>
        </div>
        <div className="toggle" style={{ pointerEvents: 'none' }}>
          <input type="checkbox" readOnly checked={hdMasterMode} />
          <span className="toggle-track" style={hdMasterMode ? { background: '#fff', boxShadow: '0 0 10px rgba(255,255,255,0.5)' } : undefined} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 30 }}>
        
        {/* Equalizer Panel */}
        <div className="settings-section" style={{ padding: '24px', margin: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>15-Band Equalizer</h2>
            <span className="chip">{activePreset}</span>
          </div>

              <div className="eq-sliders" style={{ margin: '30px 0' }}>
                {eqBands.map((val, i) => (
                  <div key={i} className="eq-slider-col">
                    <span className="eq-db">{val > 0 ? `+${val}` : val}</span>
                    <div className="eq-slider-wrapper">
                      <input
                        type="range"
                        className="vertical-slider"
                        min={-12}
                        max={12}
                        step={1}
                        value={val}
                        onChange={(e) => setBand(i, Number(e.target.value))}
                      />
                    </div>
                    <span className="eq-hz">{BANDS[i]}</span>
                  </div>
                ))}
              </div>

          <div style={{ marginTop: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 10 }}>PRESETS</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(Object.keys(PRESETS) as EQPreset[]).map(preset => (
                <button
                  key={preset}
                  className={`preset-btn${activePreset === preset ? ' active' : ''}`}
                  onClick={() => applyPreset(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Spatial Audio & Reverb Panel */}
        <div className="settings-section" style={{ padding: '24px', margin: 0, height: 'fit-content' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Spatial Audio & Reverb</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>
            Widen the stereo image to create a rich, immersive 360° soundstage. Best experienced with headphones.
          </p>

          <div
            className={`spatial-toggle-card${eightDAudio ? ' active' : ''}`}
            onClick={() => setEightDAudio(!eightDAudio)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🎧</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: eightDAudio ? '#fff' : 'var(--text-primary)' }}>8D Surround Sound</div>
              <div style={{ fontSize: 12, color: eightDAudio ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {eightDAudio ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={eightDAudio} />
              <span className="toggle-track" style={eightDAudio ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${reverb ? ' active' : ''}`}
            onClick={() => setReverb(!reverb)}
          >
            <div className="spatial-icon">🎼</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: reverb ? '#fff' : 'var(--text-primary)' }}>Studio Reverb</div>
              <div style={{ fontSize: 12, color: reverb ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {reverb ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={reverb} />
              <span className="toggle-track" style={reverb ? { background: '#fff' } : undefined} />
            </div>
          </div>
        </div>

        {/* Audiophile DSP Panel */}
        <div className="settings-section" style={{ padding: '24px', margin: 0, height: 'fit-content' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Audiophile Mastering</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>
            Premium digital signal processing for the discerning listener.
          </p>

          <div
            className={`spatial-toggle-card${crossfeed ? ' active' : ''}`}
            onClick={() => setCrossfeed(!crossfeed)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🎧</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: crossfeed ? '#fff' : 'var(--text-primary)' }}>Binaural Crossfeed</div>
              <div style={{ fontSize: 12, color: crossfeed ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {crossfeed ? 'Natural Headphone Soundstage' : 'Reduces fatigue on headphones'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={crossfeed} />
              <span className="toggle-track" style={crossfeed ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${tubeSaturation ? ' active' : ''}`}
            onClick={() => setTubeSaturation(!tubeSaturation)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🔥</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: tubeSaturation ? '#fff' : 'var(--text-primary)' }}>Analogue Warmth</div>
              <div style={{ fontSize: 12, color: tubeSaturation ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {tubeSaturation ? 'Tube Saturation Active' : 'Adds even-order harmonics'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={tubeSaturation} />
              <span className="toggle-track" style={tubeSaturation ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${compression ? ' active' : ''}`}
            onClick={() => setCompression(!compression)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🌙</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: compression ? '#fff' : 'var(--text-primary)' }}>Night Mode (Compression)</div>
              <div style={{ fontSize: 12, color: compression ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {compression ? 'Volume Normalized' : 'Tames loud peaks dynamically'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={compression} />
              <span className="toggle-track" style={compression ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${pitchCorrection ? ' active' : ''}`}
            onClick={() => setPitchCorrection(!pitchCorrection)}
          >
            <div className="spatial-icon">🎵</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: pitchCorrection ? '#fff' : 'var(--text-primary)' }}>Pitch Correction</div>
              <div style={{ fontSize: 12, color: pitchCorrection ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {pitchCorrection ? 'Time-stretching Active' : 'Speed changes alter pitch'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={pitchCorrection} />
              <span className="toggle-track" style={pitchCorrection ? { background: '#fff' } : undefined} />
            </div>
          </div>
        </div>

        {/* Experimental Features */}
        <div className="settings-section" style={{ padding: '24px', margin: 0, height: 'fit-content' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Experimental</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>
            Highly creative features that dramatically alter the listening experience.
          </p>

          <div
            className={`spatial-toggle-card${subBass ? ' active' : ''}`}
            onClick={() => setSubBass(!subBass)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🎛️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: subBass ? '#fff' : 'var(--text-primary)' }}>Psychoacoustic Sub-Bass</div>
              <div style={{ fontSize: 12, color: subBass ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {subBass ? 'Earth-shaking lows active' : 'Generates sub-harmonics below 80hz'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={subBass} />
              <span className="toggle-track" style={subBass ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${vocalRemover ? ' active' : ''}`}
            onClick={() => setVocalRemover(!vocalRemover)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🎤</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: vocalRemover ? '#fff' : 'var(--text-primary)' }}>Live Vocal Remover</div>
              <div style={{ fontSize: 12, color: vocalRemover ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {vocalRemover ? 'Center channel isolated' : 'Phase cancels center panned audio'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={vocalRemover} />
              <span className="toggle-track" style={vocalRemover ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${vinylCrackle ? ' active' : ''}`}
            onClick={() => setVinylCrackle(!vinylCrackle)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">💿</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: vinylCrackle ? '#fff' : 'var(--text-primary)' }}>Vinyl Dust Engine</div>
              <div style={{ fontSize: 12, color: vinylCrackle ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {vinylCrackle ? 'Generating crackle' : 'Algorithmic tape hiss & pops'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={vinylCrackle} />
              <span className="toggle-track" style={vinylCrackle ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${djTransitions ? ' active' : ''}`}
            onClick={() => setDjTransitions(!djTransitions)}
            style={{ marginBottom: 16 }}
          >
            <div className="spatial-icon">🎚️</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: djTransitions ? '#fff' : 'var(--text-primary)' }}>Tape-Stop DJ Transitions</div>
              <div style={{ fontSize: 12, color: djTransitions ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {djTransitions ? 'Active during crossfades' : 'Slows track down on skip'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={djTransitions} />
              <span className="toggle-track" style={djTransitions ? { background: '#fff' } : undefined} />
            </div>
          </div>

          <div
            className={`spatial-toggle-card${visualizer ? ' active' : ''}`}
            onClick={() => setVisualizer(!visualizer)}
          >
            <div className="spatial-icon">✨</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: visualizer ? '#fff' : 'var(--text-primary)' }}>Dynamic Aura Visualizer</div>
              <div style={{ fontSize: 12, color: visualizer ? 'rgba(255,255,255,0.7)' : 'var(--text-secondary)' }}>
                {visualizer ? 'Background reacting to audio' : 'Audio-reactive UI glow'}
              </div>
            </div>
            <div className="toggle" style={{ pointerEvents: 'none' }}>
              <input type="checkbox" readOnly checked={visualizer} />
              <span className="toggle-track" style={visualizer ? { background: '#fff' } : undefined} />
            </div>
          </div>
        </div>

        {/* Playback Settings Panel */}
        <div className="settings-section" style={{ padding: '24px', margin: 0, height: 'fit-content' }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Playback Settings</h2>
          
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Speed</span>
              <span className="chip" style={{ background: 'var(--surface2)' }}>{speed.toFixed(2)}x</span>
            </div>
            <input 
              type="range" 
              min="0.25" max="3" step="0.25" 
              value={speed} 
              onChange={e => setSpeed(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>0.25x</span>
              <span>1.0x</span>
              <span>3.0x</span>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>L/R Balance</span>
              <span className="chip" style={{ background: 'var(--surface2)' }}>
                {balance === 0 ? 'Center' : balance > 0 ? `R +${Math.round(balance*100)}%` : `L +${Math.round(-balance*100)}%`}
              </span>
            </div>
            <input 
              type="range" 
              min="-1" max="1" step="0.1" 
              value={balance} 
              onChange={e => setBalance(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>Left</span>
              <span>Center</span>
              <span>Right</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
