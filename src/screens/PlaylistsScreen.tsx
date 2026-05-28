import { useState } from 'react';
import { usePlaylistStore } from '../store/playlistStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import type { Playlist } from '../types';
import { formatDuration } from '../services/WebLibraryScanner';

export function PlaylistsScreen() {
  const { getAllPlaylists, createPlaylist, deletePlaylist, renamePlaylist,
          removeTrackFromPlaylist, getPlaylistById } = usePlaylistStore();
  const { getTrackById } = useLibraryStore();
  const { playTrack, currentTrack, isPlaying } = usePlayerStore();

  const [open, setOpen]         = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName]   = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameName, setRenameName] = useState('');

  const playlists = getAllPlaylists();
  const openPl    = open ? getPlaylistById(open) : null;

  const handleCreate = () => {
    if (!newName.trim()) return;
    createPlaylist(newName.trim());
    setNewName('');
    setCreating(false);
  };

  const handleRename = (pl: Playlist) => {
    if (!renameName.trim()) { setRenaming(null); return; }
    renamePlaylist(pl.id, renameName.trim());
    setRenaming(null);
  };

  if (open && openPl) {
    const tracks = openPl.tracks.map(id => getTrackById(id)).filter(Boolean) as ReturnType<typeof getTrackById>[];
    const validTracks = tracks.filter(Boolean) as NonNullable<typeof tracks[0]>[];
    return (
      <div className="screen">
        <button className="btn-ghost" style={{ marginBottom: 16, padding: '7px 16px', fontSize: 12 }}
          onClick={() => setOpen(null)}>← Back to Playlists</button>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{openPl.name}</h2>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
          {validTracks.length} songs
        </p>
        {validTracks.length > 0 && (
          <button className="btn-primary" style={{ marginBottom: 18, padding: '9px 22px', fontSize: 13 }}
            onClick={() => playTrack(validTracks[0], validTracks)}>
            ▶ Play All
          </button>
        )}
        {validTracks.length === 0 && (
          <div className="empty-state" style={{ paddingTop: 30 }}>
            <div className="empty-state-icon">🎵</div>
            <div className="empty-state-title">No tracks yet</div>
            <div className="empty-state-sub">Right-click any track to add it to this playlist.</div>
          </div>
        )}
        {validTracks.map((track, i) => (
          <TrackRow key={track.id} track={track} index={i} showIndex
            isPlaying={currentTrack?.id === track.id && isPlaying}
            onPress={() => playTrack(track, validTracks)}
            extra={
              <button className="icon-btn" title="Remove from playlist"
                onClick={e => { e.stopPropagation(); removeTrackFromPlaylist(openPl.id, track.id); }}>
                ✕
              </button>
            }
          />
        ))}
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="section-header">
        <h1 className="screen-title">Playlists</h1>
        <button className="btn-primary" style={{ padding: '8px 18px', fontSize: 12 }}
          onClick={() => setCreating(true)}>
          ＋ New Playlist
        </button>
      </div>

      {playlists.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">≡</div>
          <div className="empty-state-title">No playlists yet</div>
          <div className="empty-state-sub">Create a playlist to organize your music.</div>
        </div>
      )}

      {playlists.map(pl => {
        const firstTrack = pl.tracks.length > 0 ? getTrackById(pl.tracks[0]) : null;
        return (
        <div key={pl.id} className="playlist-card" onClick={() => setOpen(pl.id)}>
          <div className="playlist-art" style={{ overflow: 'hidden' }}>
            {firstTrack?.artwork ? <img src={firstTrack.artwork} style={{width: '100%', height: '100%', objectFit: 'cover'}} alt="" /> : '♪'}
          </div>
          <div className="playlist-info">
            {renaming === pl.id
              ? <input
                  className="modal-input"
                  value={renameName}
                  style={{ margin: 0, padding: '4px 8px', fontSize: 13 }}
                  autoFocus
                  onClick={e => e.stopPropagation()}
                  onChange={e => setRenameName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleRename(pl); if (e.key === 'Escape') setRenaming(null); }}
                  onBlur={() => handleRename(pl)}
                />
              : <div className="playlist-name">{pl.name}</div>
            }
            <div className="playlist-count">
              {pl.tracks.length} songs
              {pl.tracks.length > 0 && ` • ${formatDuration(pl.tracks.map(id => getTrackById(id)).reduce((sum, t) => sum + (t?.duration || 0), 0))}`}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 4 }} onClick={e => e.stopPropagation()}>
            <button className="icon-btn" title="Rename" onClick={() => { setRenaming(pl.id); setRenameName(pl.name); }}>✏</button>
            <button className="icon-btn" title="Delete" onClick={() => deletePlaylist(pl.id)}>🗑</button>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: 14, marginLeft: 4 }}>›</span>
        </div>
        );
      })}

      {/* Create modal */}
      {creating && (
        <div className="modal-backdrop" onClick={() => setCreating(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">New Playlist</div>
            <input
              className="modal-input"
              placeholder="Playlist name…"
              value={newName}
              autoFocus
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setCreating(false); }}
            />
            <div className="modal-actions">
              <button className="btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleCreate}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
