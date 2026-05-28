import React, { useState, useCallback } from 'react';
import { usePlayerStore } from '../store/playerStore';
import { formatDuration } from '../services/WebLibraryScanner';

interface MiniPlayerProps {
  onOpenPlayer: () => void;
}

export function MiniPlayer({ onOpenPlayer }: MiniPlayerProps) {
  const {
    currentTrack, isPlaying, position, duration,
    togglePlay, next, previous, seekTo, volume, setVolume,
    repeat, toggleRepeat, shuffle, toggleShuffle,
  } = usePlayerStore();

  const [dragging, setDragging] = useState(false);
  const [localPos, setLocalPos] = useState(0);

  const displayPos = dragging ? localPos : position;
  const pct = duration > 0 ? (displayPos / duration) * 100 : 0;

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setLocalPos(val);
    seekTo(val);
  }, [seekTo]);

  if (!currentTrack) return null;

  return (
    <div className="mini-player">
      <div className="mini-player-artwork" onClick={onOpenPlayer}>
        {currentTrack.artwork ? <img src={currentTrack.artwork} alt="" /> : '♫'}
      </div>

      <div className="mini-player-info" onClick={onOpenPlayer}>
        <div className="mini-player-title">{currentTrack.title}</div>
        <div className="mini-player-artist">{currentTrack.artist}</div>
      </div>

      <div className="mini-player-seek">
        <div className="seek-bar-wrap">
          <div className="seek-bar-fill" style={{ width: `${pct}%` }} />
          <input
            type="range" min={0} max={duration || 1}
            value={displayPos}
            step={0.5}
            onMouseDown={() => setDragging(true)}
            onMouseUp={() => setDragging(false)}
            onChange={handleSeek}
          />
        </div>
        <div className="seek-times">
          <span>{formatDuration(displayPos)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
      </div>

      <div className="mini-player-controls">
        <button
          className={`ctrl-btn${shuffle ? ' active' : ''}`}
          title="Shuffle"
          onClick={toggleShuffle}
        >⇄</button>

        <button className="ctrl-btn" title="Previous" onClick={previous}>⏮</button>

        <button className="ctrl-btn play-btn" title={isPlaying ? 'Pause' : 'Play'} onClick={togglePlay}>
          {isPlaying ? '⏸' : '▶'}
        </button>

        <button className="ctrl-btn" title="Next" onClick={next}>⏭</button>

        <button
          className={`ctrl-btn${repeat !== 'off' ? ' active' : ''}`}
          title="Repeat"
          onClick={toggleRepeat}
        >
          {repeat === 'one' ? '🔂' : '🔁'}
        </button>
      </div>

      <div className="volume-wrap">
        <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>
          {volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
        </span>
        <input
          className="volume-slider"
          type="range" min={0} max={1} step={0.01}
          value={volume}
          onChange={e => setVolume(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
