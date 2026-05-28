import { useState } from 'react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { scanFolder, scanViaFileInput, hasFSAccessAPI, formatDuration } from '../services/WebLibraryScanner';

type Tab = 'songs' | 'albums' | 'artists';

export function LibraryScreen() {
  const { getAllTracks, getAlbumTracks, getArtistTracks, isScanning, scanProgress, totalTracks,
          setScanning, setScanProgress, setTracks, albums } = useLibraryStore();
  const { playTrack } = usePlayerStore();

  const [tab, setTab] = useState<Tab>('songs');
  const [scanCount, setScanCount] = useState(0);
  const [albumOpen, setAlbumOpen] = useState<string | null>(null);
  const [artistOpen, setArtistOpen] = useState<string | null>(null);

  const tracks = getAllTracks().sort((a, b) => String(a?.title || '').localeCompare(String(b?.title || '')));
  const { currentTrack, isPlaying } = usePlayerStore();
  const titleDuration = tracks.reduce((acc, t) => acc + (t.duration || 0), 0);

  const doScan = async () => {
    setScanning(true);
    setScanProgress(0);
    setScanCount(0);
    try {
      const onProgress = (prog: number, found: number) => {
        setScanProgress(prog);
        setScanCount(found);
      };
      const found = hasFSAccessAPI()
        ? await scanFolder(onProgress)
        : await scanViaFileInput(onProgress);
      setTracks(found);
    } catch (e: unknown) {
      if ((e as { name?: string })?.name !== 'AbortError') console.error(e);
    } finally {
      setScanning(false);
    }
  };

  if (totalTracks === 0 && !isScanning) {
    return (
      <div className="screen">
        <div className="empty-state">
          <div className="empty-state-icon">♫</div>
          <div className="empty-state-title">Your library is empty</div>
          <div className="empty-state-sub">
            {hasFSAccessAPI()
              ? 'Click below to open a music folder and scan your audio files.'
              : 'Click below to select your audio files from your device.'}
          </div>
          <button className="btn-primary" onClick={doScan}>
            {hasFSAccessAPI() ? '📂 Open Music Folder' : '🎵 Select Audio Files'}
          </button>
        </div>
      </div>
    );
  }

  if (isScanning) {
    return (
      <div className="screen">
        <div className="empty-state">
          <div className="empty-state-icon">⏳</div>
          <div className="empty-state-title">Scanning library…</div>
          <div className="empty-state-sub">Found {scanCount} tracks so far</div>
          <div style={{ width: '100%', maxWidth: 400 }}>
            <div className="scan-progress-bar">
              <div className="scan-progress-fill" style={{ width: `${Math.round(scanProgress * 100)}%` }} />
            </div>
            <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
              {Math.round(scanProgress * 100)}%
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="section-header">
        <h1 className="screen-title">Library</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span className="chip">
            {totalTracks} tracks {titleDuration > 0 && `• ${formatDuration(titleDuration)}`}
          </span>
          <button className="btn-ghost" onClick={doScan} style={{ padding: '6px 14px', fontSize: 12 }}>
            🔄 Rescan
          </button>
        </div>
      </div>

      <div className="tab-row">
        {(['songs', 'albums', 'artists'] as Tab[]).map(t => (
          <button key={t} className={`tab-btn${tab === t ? ' active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'songs' && (
        <div>
          {tracks.map((track, i) => (
            <TrackRow
              key={track.id} track={track} index={i} showIndex
              isPlaying={currentTrack?.id === track.id && isPlaying}
              onPress={() => playTrack(track, tracks)}
            />
          ))}
        </div>
      )}

      {tab === 'albums' && (
        albumOpen
          ? (() => {
              const albumTracks = getAlbumTracks(albumOpen);
              const album = albums[albumOpen];
              return (
                <div>
                  <button className="btn-ghost" style={{ marginBottom: 16, padding: '7px 16px', fontSize: 12 }}
                    onClick={() => setAlbumOpen(null)}>← Back to Albums</button>
                  <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{album?.title}</h2>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
                    {album?.artist} · {albumTracks.length} songs
                  </p>
                  {albumTracks.length > 0 && (
                    <button className="btn-primary" style={{ marginBottom: 18, padding: '9px 22px', fontSize: 13 }}
                      onClick={() => playTrack(albumTracks[0], albumTracks)}>
                      ▶ Play All
                    </button>
                  )}
                  {albumTracks.map((t, i) => (
                    <TrackRow key={t.id} track={t} index={i} showIndex
                      isPlaying={currentTrack?.id === t.id && isPlaying}
                      onPress={() => playTrack(t, albumTracks)} />
                  ))}
                </div>
              );
            })()
          : (
            <div className="grid">
              {Object.values(albums).sort((a, b) => String(a?.title || '').localeCompare(String(b?.title || ''))).map(album => (
                <div key={album.id} className="grid-card" onClick={() => setAlbumOpen(album.id)}>
                  <div className="grid-card-art">
                    {album.artwork ? <img src={album.artwork} alt="" /> : '💿'}
                  </div>
                  <div className="grid-card-info">
                    <div className="grid-card-title">{album.title}</div>
                    <div className="grid-card-sub">{album.artist}</div>
                  </div>
                </div>
              ))}
            </div>
          )
      )}

      {tab === 'artists' && (
        artistOpen
          ? (() => {
              const artistTracks = getArtistTracks(artistOpen);
              const artistName = artistOpen;
              return (
                <div>
                  <button className="btn-ghost" style={{ marginBottom: 16, padding: '7px 16px', fontSize: 12 }}
                    onClick={() => setArtistOpen(null)}>← Back to Artists</button>
                  <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>{artistName}</h2>
                  {artistTracks.map((t, i) => (
                    <TrackRow key={t.id} track={t} index={i} showIndex
                      isPlaying={currentTrack?.id === t.id && isPlaying}
                      onPress={() => playTrack(t, artistTracks)} />
                  ))}
                </div>
              );
            })()
          : (
            <div>
              {Object.values(useLibraryStore.getState().artists)
                .sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')))
                .map(artist => (
                  <div key={artist.id} className="playlist-card" onClick={() => setArtistOpen(artist.id)}>
                    <div className="playlist-art" style={{ fontSize: 28 }}>🎤</div>
                    <div className="playlist-info">
                      <div className="playlist-name">{artist.name}</div>
                      <div className="playlist-count">{artist.trackCount} songs · {artist.albumCount} albums</div>
                    </div>
                    <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>›</span>
                  </div>
                ))}
            </div>
          )
      )}
    </div>
  );
}
