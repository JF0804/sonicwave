import { useState } from 'react';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';

export function SearchScreen() {
  const [query, setQuery] = useState('');
  const { searchTracks } = useLibraryStore();
  const { playTrack, currentTrack, isPlaying } = usePlayerStore();

  const results = query.trim().length > 1 ? searchTracks(query) : [];

  return (
    <div className="screen">
      <h1 className="screen-title">Search</h1>
      <div className="search-input-wrap">
        <span className="search-icon">🔍</span>
        <input
          className="search-input"
          placeholder="Search by title, artist, or album…"
          value={query}
          onChange={e => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      {query.trim().length > 1 && results.length === 0 && (
        <div className="empty-state" style={{ paddingTop: 40 }}>
          <div className="empty-state-icon">🔍</div>
          <div className="empty-state-title">No results</div>
          <div className="empty-state-sub">Try a different search term.</div>
        </div>
      )}

      {results.length > 0 && (
        <>
          <div className="section-header" style={{ marginBottom: 10 }}>
            <span className="section-title">Results</span>
            <span className="chip">{results.length}</span>
          </div>
          {results.map((track, i) => (
            <TrackRow
              key={track.id} track={track} index={i}
              isPlaying={currentTrack?.id === track.id && isPlaying}
              onPress={() => playTrack(track, results)}
            />
          ))}
        </>
      )}

      {!query && (
        <div className="empty-state" style={{ paddingTop: 40 }}>
          <div className="empty-state-icon">🎵</div>
          <div className="empty-state-title">Search your library</div>
          <div className="empty-state-sub">Type above to find tracks, artists, or albums.</div>
        </div>
      )}
    </div>
  );
}
