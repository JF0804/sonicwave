import React from 'react';
import { useAppSettings } from '../store/settingsStore';
import { useLibraryStore } from '../store/libraryStore';

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="toggle-track" />
    </label>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase',
                  color: 'var(--text-secondary)', marginBottom: 10, marginTop: 20 }}>
      {children}
    </div>
  );
}

export function SettingsScreen() {
  const {
    theme, setTheme,
    showArtworkInList,
    crossfadeDuration, setCrossfade,
    gaplessPlayback, toggleGapless,
    normalizeVolume, toggleNormalize,
    showDuration, setDefaultSort,
    ignoreShortTracks, toggleShortTracks,
    sleepTimer, setSleepTimer,
    reset,
  } = useAppSettings();

  const { totalTracks } = useLibraryStore();

  return (
    <div className="screen">
      <h1 className="screen-title">Settings</h1>

      <SectionTitle>Appearance</SectionTitle>
      <div className="settings-section">
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Theme</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['dark', 'amoled', 'dim'] as const).map(t => (
              <button key={t}
                onClick={() => setTheme(t)}
                style={{
                  padding: '5px 12px', borderRadius: 'var(--radius-full)', fontSize: 11, fontWeight: 600,
                  background: theme === t ? 'var(--accent)' : 'var(--surface1)',
                  color: theme === t ? '#fff' : 'var(--text-secondary)',
                  border: 'none', cursor: 'pointer',
                }}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Show Artwork in List</div>
          </div>
          <Toggle checked={showArtworkInList} onChange={() => useAppSettings.setState(s => ({ showArtworkInList: !s.showArtworkInList }))} />
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Show Duration</div>
          </div>
          <Toggle checked={showDuration} onChange={() => useAppSettings.setState(s => ({ showDuration: !s.showDuration }))} />
        </div>
      </div>

      <SectionTitle>Playback</SectionTitle>
      <div className="settings-section">
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Gapless Playback</div>
            <div className="settings-row-sub">No silence between tracks</div>
          </div>
          <Toggle checked={gaplessPlayback} onChange={toggleGapless} />
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Volume Normalize</div>
          </div>
          <Toggle checked={normalizeVolume} onChange={toggleNormalize} />
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Crossfade</div>
            <div className="settings-row-sub">{crossfadeDuration === 0 ? 'Off' : `${crossfadeDuration}s`}</div>
          </div>
          <input type="range" min={0} max={12} step={1} value={crossfadeDuration}
            onChange={e => setCrossfade(Number(e.target.value))}
            style={{ width: 100 }} />
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Sleep Timer</div>
            <div className="settings-row-sub">{sleepTimer === 0 ? 'Off' : `Pause music after ${sleepTimer} minutes`}</div>
          </div>
          <select
            style={{ background: 'var(--surface1)', border: 'none', color: 'var(--text-primary)',
                     borderRadius: 'var(--radius-sm)', padding: '4px 8px', fontSize: 12 }}
            value={sleepTimer}
            onChange={e => setSleepTimer(Number(e.target.value))}
          >
            <option value="0">Off</option>
            <option value="15">15 Minutes</option>
            <option value="30">30 Minutes</option>
            <option value="45">45 Minutes</option>
            <option value="60">1 Hour</option>
            <option value="120">2 Hours</option>
          </select>
        </div>
      </div>

      <SectionTitle>Library</SectionTitle>
      <div className="settings-section">
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Total Tracks</div>
          </div>
          <span className="chip">{totalTracks}</span>
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Ignore Short Tracks (&lt;30s)</div>
          </div>
          <Toggle checked={ignoreShortTracks} onChange={toggleShortTracks} />
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Default Sort</div>
          </div>
          <select
            style={{ background: 'var(--surface1)', border: 'none', color: 'var(--text-primary)',
                     borderRadius: 'var(--radius-sm)', padding: '4px 8px', fontSize: 12 }}
            onChange={e => setDefaultSort(e.target.value, 'asc')}
          >
            <option value="title">Title</option>
            <option value="artist">Artist</option>
            <option value="album">Album</option>
            <option value="dateAdded">Date Added</option>
            <option value="playCount">Play Count</option>
          </select>
        </div>
      </div>

      <SectionTitle>About</SectionTitle>
      <div className="settings-section">
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">SonicVault Web</div>
            <div className="settings-row-sub">v1.0.0 — Built with Vite + React</div>
          </div>
        </div>
        <div className="settings-row">
          <div className="settings-row-label">
            <div className="settings-row-title">Reset All Settings</div>
          </div>
          <button className="btn-ghost" style={{ padding: '6px 14px', fontSize: 12, color: 'var(--error)' }}
            onClick={() => { if (confirm('Reset all settings to defaults?')) reset(); }}>
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
