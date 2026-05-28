
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';

export function FavoritesScreen() {
  const { getFavorites } = useLibraryStore();
  const { playTrack, currentTrack, isPlaying } = usePlayerStore();
  const favorites = getFavorites();

  if (favorites.length === 0) {
    return (
      <div className="screen">
        <h1 className="screen-title">Favorites</h1>
        <div className="empty-state">
          <div className="empty-state-icon">♡</div>
          <div className="empty-state-title">No favorites yet</div>
          <div className="empty-state-sub">
            Tap the heart icon on any track to add it to your favorites.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="section-header">
        <h1 className="screen-title">Favorites</h1>
        <span className="chip">{favorites.length}</span>
      </div>
      {favorites.length > 0 && (
        <button
          className="btn-primary"
          style={{ marginBottom: 18, padding: '9px 22px', fontSize: 13 }}
          onClick={() => playTrack(favorites[0], favorites)}
        >
          ▶ Play All
        </button>
      )}
      {favorites.map((track, i) => (
        <TrackRow
          key={track.id} track={track} index={i} showIndex
          isPlaying={currentTrack?.id === track.id && isPlaying}
          onPress={() => playTrack(track, favorites)}
        />
      ))}
    </div>
  );
}
