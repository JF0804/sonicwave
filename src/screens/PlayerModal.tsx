import React, { useState, useCallback, useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { formatDuration } from '../services/WebLibraryScanner';
import { audioPlayer } from '../services/WebAudioService';
import { useAppSettings } from '../store/settingsStore';
import { useAudioEffectsStore, PRESETS } from '../store/audioEffectsStore';
import type { EQPreset } from '../store/audioEffectsStore';
import { extractDominantColor } from '../utils/colorExtractor';
import { fetchLyrics, type LyricLine } from '../services/LyricsService';

interface PlayerModalProps {
  onClose: () => void;
}

export function PlayerModal({ onClose }: PlayerModalProps) {
  const {
    currentTrack, isPlaying, position, duration,
    togglePlay, next, previous, seekTo, volume, setVolume,
    repeat, toggleRepeat, shuffle, toggleShuffle, queue,
    queueIndex, playQueue,
  } = usePlayerStore();

  const { theme } = useAppSettings();
  const { 
    eqBands, setBand, activePreset, applyPreset, 
    eightDAudio, setEightDAudio, reverb, setReverb,
    speed, setSpeed, balance, setBalance 
  } = useAudioEffectsStore();

  const [tab, setTab] = useState<'player' | 'queue' | 'effects' | 'lyrics'>('player');
  const [dragging, setDragging] = useState(false);
  const [localPos, setLocalPos] = useState(0);
  
  const [lyrics, setLyrics] = useState<LyricLine[]>([]);
  const [lyricsStatus, setLyricsStatus] = useState<'loading' | 'loaded' | 'not-found'>('loading');
  const [dynamicColor, setDynamicColor] = useState<string>('');
  const lyricsContainerRef = useRef<HTMLDivElement>(null);

  // Swipe-to-close state
  const [dragY, setDragY] = useState(0);
  const dragStartRef = useRef<number | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const displayPos = dragging ? localPos : position;
  const pct = duration > 0 ? (displayPos / duration) * 100 : 0;

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setLocalPos(val);
    seekTo(val);
  }, [seekTo]);

  // Audio Visualizer Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentTrack) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dataArray = new Uint8Array(256);

    const draw = () => {
      animRef.current = requestAnimationFrame(draw);
      
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      audioPlayer.getFrequencyData(dataArray);

      // Draw shiny bars across the bottom
      const barWidth = (width / 128) * 2;
      let x = 0;

      for (let i = 0; i < 128; i++) {
        const barHeight = (dataArray[i] / 255) * (height * 0.4); // max 40% height

        // Premium glowing gradient for bars
        const grad = ctx.createLinearGradient(0, height, 0, height - barHeight);
        grad.addColorStop(0, 'rgba(124, 106, 255, 0.1)');
        grad.addColorStop(1, 'rgba(255, 106, 176, 0.6)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, height - barHeight, barWidth - 2, barHeight, 4);
        ctx.fill();

        x += barWidth;
      }
    };

    draw();

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [currentTrack]);

  // Handle Resize for Canvas
  useEffect(() => {
    const resize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', resize);
    resize();
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Fetch color and lyrics when track changes
  useEffect(() => {
    if (!currentTrack) return;
    if (currentTrack.artwork) extractDominantColor(currentTrack.artwork, setDynamicColor);
    else setDynamicColor('');

    setLyricsStatus('loading');
    setLyrics([]); // Loading state
    fetchLyrics(currentTrack.title, currentTrack.artist).then(lines => {
      setLyrics(lines);
      setLyricsStatus(lines.length > 0 ? 'loaded' : 'not-found');
    });
  }, [currentTrack]);
  
  // Auto-scroll lyrics
  useEffect(() => {
    if (tab === 'lyrics' && lyricsContainerRef.current) {
      const activeIdx = lyrics.findIndex((l, i) => 
        displayPos >= l.time && (!lyrics[i+1] || displayPos < lyrics[i+1].time)
      );
      if (activeIdx !== -1) {
        const lineEl = lyricsContainerRef.current.children[activeIdx] as HTMLElement;
        if (lineEl) {
          lineEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }
  }, [displayPos, tab, lyrics]);

  if (!currentTrack) return null;

  // Swipe gesture handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    // Only drag from the top bar so we don't interfere with sliders
    if ((e.target as HTMLElement).closest('.player-top-bar')) {
      dragStartRef.current = e.clientY;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartRef.current !== null) {
      const delta = e.clientY - dragStartRef.current;
      if (delta > 0) {
        setDragY(delta);
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartRef.current !== null) {
      if (dragY > 150) {
        onClose(); // Threshold met, close it
      } else {
        setDragY(0); // Snap back
      }
      dragStartRef.current = null;
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    }
  };

  const BANDS = [25, 40, 63, 100, 160, 250, 400, 630, '1k', '1.6k', '2.5k', '4k', '6.3k', '10k', '16k'];

  return (
    <div 
      className={`player-modal theme-${theme}`} 
      style={{ 
        padding: 0, 
        overflow: 'hidden',
        transform: `translateY(${dragY}px)`,
        transition: dragStartRef.current !== null ? 'none' : 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        opacity: dragY > 0 ? 1 - (dragY / window.innerHeight) : 1,
        '--dynamic-bg': dynamicColor || 'var(--primary)'
      } as React.CSSProperties}
    >
      
      {/* Premium Dynamic Blurred Background */}
      <div className="player-dynamic-bg">
        {currentTrack.artwork && (
          <img src={currentTrack.artwork} alt="" className="player-bg-artwork" />
        )}
        <div className="player-bg-overlay" />
      </div>

      <canvas ref={canvasRef} className="player-visualizer-canvas" />

      {/* Main Content */}
      <div 
        className="player-content-wrapper" 
        onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      >
        
        {/* Top Bar (Draggable) */}
        <div 
          className="player-top-bar glassmorphism" 
          style={{ cursor: 'grab', touchAction: 'none' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <button className="icon-btn" onClick={onClose} style={{ color: '#fff' }}>⌄</button>
          <div className="tab-row" style={{ borderBottom: 'none', margin: 0, overflowX: 'auto', flexWrap: 'nowrap', WebkitOverflowScrolling: 'touch' }}>
            <button className={`tab-btn${tab === 'player' ? ' active' : ''}`} onClick={() => setTab('player')}>Now Playing</button>
            <button className={`tab-btn${tab === 'queue' ? ' active' : ''}`} onClick={() => setTab('queue')}>Queue ({queue.length})</button>
            <button className={`tab-btn${tab === 'effects' ? ' active' : ''}`} onClick={() => setTab('effects')}>Effects</button>
            <button className={`tab-btn${tab === 'lyrics' ? ' active' : ''}`} onClick={() => setTab('lyrics')}>Lyrics</button>
          </div>
          <div style={{ width: 30 }} />
        </div>

        {tab === 'player' && (
          <div className="player-main-view">
            
            <div className="player-artwork-premium glassmorphism">
              {currentTrack.artwork ? (
                <img src={currentTrack.artwork} alt="Artwork" className="artwork-premium-img" />
              ) : (
                <div className="artwork-premium-placeholder">♫</div>
              )}
            </div>

            <div className="player-controls-container glassmorphism">
              
              <div className="player-info-premium">
                <div className="player-title">{currentTrack.title}</div>
                <div className="player-artist">{currentTrack.artist}</div>
                {currentTrack.album && (
                  <div className="player-album">{currentTrack.album}</div>
                )}
              </div>

              {/* Seek Bar */}
              <div className="seek-container">
                <div className="seek-times" style={{ marginBottom: 6 }}>
                  <span>{formatDuration(displayPos)}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
                <div className="seek-bar-wrap premium-seek">
                  <div className="seek-bar-fill" style={{ width: `${pct}%` }} />
                  <input
                    type="range" min={0} max={duration || 1} value={displayPos} step={0.5}
                    onMouseDown={() => setDragging(true)}
                    onMouseUp={() => setDragging(false)}
                    onChange={handleSeek}
                  />
                </div>
              </div>

              {/* Controls */}
              <div className="player-controls">
                <button className={`player-ctrl-btn${shuffle ? ' active' : ''}`} title="Shuffle" onClick={toggleShuffle}>⇄</button>
                <button className="player-ctrl-btn" title="Previous" onClick={previous}>⏮</button>
                <button className="player-play-btn-premium" onClick={togglePlay}>
                  {isPlaying ? '⏸' : '▶'}
                </button>
                <button className="player-ctrl-btn" title="Next" onClick={next}>⏭</button>
                <button className={`player-ctrl-btn${repeat !== 'off' ? ' active' : ''}`} title="Repeat" onClick={toggleRepeat}>
                  {repeat === 'one' ? '🔂' : '🔁'}
                </button>
              </div>

              {/* Meta & Volume */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  {currentTrack.format && <span className="chip-premium">{currentTrack.format.toUpperCase()}</span>}
                  {currentTrack.bitrate && <span className="chip-premium">{currentTrack.bitrate} KBPS</span>}
                </div>
                <div className="volume-wrap premium-volume">
                  <span style={{ fontSize: 13, color: '#fff' }}>{volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}</span>
                  <input className="volume-slider" style={{ width: 100 }}
                    type="range" min={0} max={1} step={0.01} value={volume}
                    onChange={e => setVolume(Number(e.target.value))} />
                </div>
              </div>

            </div>
          </div>
        )}

        {tab === 'queue' && (
          <div className="queue-container glassmorphism">
            {queue.map((track, i) => (
              <div key={`${track.id}-${i}`}
                className={`track-row premium-track-row${i === queueIndex ? ' playing' : ''}`}
                onClick={() => playQueue(queue, i)}
              >
                <div style={{ width: 24, textAlign: 'center', fontSize: 12, color: 'rgba(255,255,255,0.5)', flexShrink: 0 }}>
                  {i === queueIndex
                    ? <div className="playing-bars" style={{ filter: 'brightness(1.5)' }}><span/><span/><span/></div>
                    : i + 1
                  }
                </div>
                <div className="track-artwork premium-small-art">
                  {track.artwork ? <img src={track.artwork} alt="" /> : '♫'}
                </div>
                <div className="track-info">
                  <div className={`track-title${i === queueIndex ? ' playing-text' : ''}`} style={{ color: '#fff' }}>{track.title}</div>
                  <div className="track-meta" style={{ color: 'rgba(255,255,255,0.7)' }}>{track.artist}</div>
                </div>
                <div className="track-duration" style={{ color: 'rgba(255,255,255,0.5)' }}>{formatDuration(track.duration)}</div>
              </div>
            ))}
          </div>
        )}

        {tab === 'effects' && (
          <div className="queue-container glassmorphism" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            
            {/* EQ Panel */}
            <div style={{ padding: '24px', margin: 0, background: 'rgba(255,255,255,0.03)', borderRadius: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: '#fff' }}>15-Band Pro Equalizer</h2>
                <span className="chip-premium">{activePreset}</span>
              </div>

              <div className="eq-sliders" style={{ margin: '30px 0', overflowX: 'auto', paddingBottom: '16px', gap: '20px' }}>
                {eqBands.map((val, i) => (
                  <div key={i} className="eq-slider-col" style={{ minWidth: 30 }}>
                    <span className="eq-db" style={{ color: 'rgba(255,255,255,0.7)' }}>{val > 0 ? `+${val}` : val}</span>
                    <div className="eq-slider-wrapper">
                      <input
                        type="range"
                        className="vertical-slider"
                        min={-12}
                        max={12}
                        step={1}
                        value={val}
                        onChange={(e) => setBand(i, Number(e.target.value))}
                        style={{ background: 'rgba(255,255,255,0.2)' }}
                      />
                    </div>
                    <span className="eq-hz" style={{ color: 'rgba(255,255,255,0.5)' }}>{BANDS[i]}</span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 24 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {(Object.keys(PRESETS) as EQPreset[]).map(preset => (
                    <button
                      key={preset}
                      className={`preset-btn${activePreset === preset ? ' active' : ''}`}
                      onClick={() => applyPreset(preset)}
                      style={{ background: activePreset === preset ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.1)' }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Audiophile Effects Panel */}
            <div style={{ padding: '24px', margin: 0, background: 'rgba(255,255,255,0.03)', borderRadius: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: '#fff' }}>Audiophile Effects</h2>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)', marginBottom: 24 }}>
                Transform the soundstage. Best experienced with high-end headphones.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* 8D Orbit */}
                <div
                  className={`spatial-toggle-card${eightDAudio ? ' active' : ''}`}
                  onClick={() => setEightDAudio(!eightDAudio)}
                  style={{ background: eightDAudio ? undefined : 'rgba(255,255,255,0.1)' }}
                >
                  <div className="spatial-icon" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>🌀</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>True 8D Orbit</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                      {eightDAudio ? 'HRTF Spin Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="toggle" style={{ pointerEvents: 'none', background: eightDAudio ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)' }}>
                    <input type="checkbox" readOnly checked={eightDAudio} />
                    <span className="toggle-track" style={eightDAudio ? { background: '#fff' } : undefined} />
                  </div>
                </div>

                {/* Studio Reverb */}
                <div
                  className={`spatial-toggle-card${reverb ? ' active' : ''}`}
                  onClick={() => setReverb(!reverb)}
                  style={{ background: reverb ? undefined : 'rgba(255,255,255,0.1)' }}
                >
                  <div className="spatial-icon" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>🎙️</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>Studio Reverb</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>
                      {reverb ? 'Concert Hall Enabled' : 'Disabled'}
                    </div>
                  </div>
                  <div className="toggle" style={{ pointerEvents: 'none', background: reverb ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)' }}>
                    <input type="checkbox" readOnly checked={reverb} />
                    <span className="toggle-track" style={reverb ? { background: '#fff' } : undefined} />
                  </div>
                </div>
              </div>
            </div>

            {/* Playback Settings Panel */}
            <div style={{ padding: '24px', margin: 0, background: 'rgba(255,255,255,0.03)', borderRadius: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16, color: '#fff' }}>Playback Settings</h2>
              
              <div style={{ marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Speed</span>
                  <span className="chip-premium">{speed.toFixed(2)}x</span>
                </div>
                <input 
                  type="range" min="0.25" max="3" step="0.25" 
                  value={speed} onChange={e => setSpeed(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>L/R Balance</span>
                  <span className="chip-premium">
                    {balance === 0 ? 'Center' : balance > 0 ? `R +${Math.round(balance*100)}%` : `L +${Math.round(-balance*100)}%`}
                  </span>
                </div>
                <input 
                  type="range" min="-1" max="1" step="0.1" 
                  value={balance} onChange={e => setBalance(Number(e.target.value))}
                  style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
                />
              </div>
            </div>

          </div>
        )}

        {tab === 'lyrics' && (
          <div className="queue-container glassmorphism" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, margin: '20px 24px 0', color: '#fff' }}>Lyrics</h2>
            <div 
              ref={lyricsContainerRef}
              className="lyrics-scroll-container" 
              style={{ flex: 1, overflowY: 'auto', padding: '0 24px 40px', scrollBehavior: 'smooth' }}
            >
              {lyricsStatus === 'loading' && (
                <div style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginTop: 40, fontSize: 18 }}>
                  Loading lyrics...
                </div>
              )}
              {lyricsStatus === 'not-found' && (
                <div style={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', marginTop: 40, fontSize: 18 }}>
                  No lyrics found for this track.
                </div>
              )}
              {lyricsStatus === 'loaded' && lyrics.map((line, i) => {
                  const isActive = displayPos >= line.time && (!lyrics[i+1] || displayPos < lyrics[i+1].time);
                  return (
                    <div 
                      key={i} 
                      className={`lyric-line ${isActive ? 'active' : ''}`}
                      style={{ 
                        fontSize: isActive ? 28 : 22, 
                        fontWeight: isActive ? 800 : 600,
                        color: isActive ? '#fff' : 'rgba(255, 255, 255, 0.4)',
                        margin: '16px 0',
                        transition: 'all 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
                        transformOrigin: 'left center',
                        textShadow: isActive ? '0 0 20px rgba(255,255,255,0.3)' : 'none'
                      }}
                    >
                      {line.text}
                    </div>
                  );
                })
              }
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
