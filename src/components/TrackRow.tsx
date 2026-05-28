import React, { useState } from 'react';
import type { Track } from '../types';
import { formatDuration } from '../services/WebLibraryScanner';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';

interface TrackRowProps {
  track: Track;
  index?: number;
  showIndex?: boolean;
  isPlaying?: boolean;
  onPress: () => void;
  extra?: React.ReactNode;
}

export function TrackRow({ track, index, showIndex, isPlaying, onPress, extra }: TrackRowProps) {
  const { toggleFavorite } = useLibraryStore();
  const { getAllPlaylists, addTrackToPlaylist } = usePlaylistStore();

  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setCtx({ x: e.clientX, y: e.clientY });
  };

  const closeCtx = () => setCtx(null);

  return (
    <>
      <div
        className={`track-row${isPlaying ? ' playing' : ''}`}
        onClick={onPress}
        onContextMenu={handleContextMenu}
      >
        {showIndex && (
          <div style={{ width: 24, textAlign: 'center', flexShrink: 0 }}>
            {isPlaying
              ? <div className="playing-bars"><span/><span/><span/></div>
              : <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{(index ?? 0) + 1}</span>
            }
          </div>
        )}
        <div className="track-artwork">
          {track.artwork ? <img src={track.artwork} alt="" /> : '♫'}
        </div>
        <div className="track-info">
          <div className={`track-title${isPlaying ? ' playing-text' : ''}`}>{track.title}</div>
          <div className="track-meta">{track.artist}{track.album ? ` · ${track.album}` : ''}</div>
        </div>
        {extra}
        <div className="track-actions" onClick={e => e.stopPropagation()}>
          <button
            className={`icon-btn${track.isFavorite ? ' active' : ''}`}
            title="Favorite"
            onClick={() => toggleFavorite(track.id)}
          >
            {track.isFavorite ? '♥' : '♡'}
          </button>
        </div>
        <div className="track-duration">{formatDuration(track.duration)}</div>
      </div>

      {ctx && (
        <>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 199 }}
            onClick={closeCtx}
          />
          <div className="ctx-menu" style={{ left: ctx.x, top: ctx.y }}>
            <div className="ctx-item" onClick={() => { onPress(); closeCtx(); }}>▶ Play</div>
            <div className="ctx-item" onClick={() => { toggleFavorite(track.id); closeCtx(); }}>
              {track.isFavorite ? '♡ Remove from Favorites' : '♥ Add to Favorites'}
            </div>
            {getAllPlaylists().length > 0 && (
              <>
                <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
                {getAllPlaylists().map(pl => (
                  <div key={pl.id} className="ctx-item" onClick={() => { addTrackToPlaylist(pl.id, track.id); closeCtx(); }}>
                    ＋ {pl.name}
                  </div>
                ))}
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
