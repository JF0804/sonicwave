import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { MiniPlayer } from './components/MiniPlayer';
import { LibraryScreen } from './screens/LibraryScreen';
import { SearchScreen } from './screens/SearchScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { PlaylistsScreen } from './screens/PlaylistsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AudioEffectsScreen } from './screens/AudioEffectsScreen';
import { PlayerModal } from './screens/PlayerModal';
import { usePlayerStore } from './store/playerStore';
import { AuraVisualizer } from './components/AuraVisualizer';

export default function App() {
  const [playerOpen, setPlayerOpen] = useState(false);
  const { isMiniPlayerVisible, togglePlay, next, previous, volume, setVolume } = usePlayerStore();

  // Global Keyboard Shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          next();
          break;
        case 'ArrowLeft':
          previous();
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(Math.min(1, volume + 0.05));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(Math.max(0, volume - 0.05));
          break;
        case 'KeyM':
          setVolume(volume > 0 ? 0 : 1);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, next, previous, volume, setVolume]);

  return (
    <BrowserRouter>
      <AuraVisualizer />
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <Routes>
            <Route path="/"          element={<Navigate to="/library" replace />} />
            <Route path="/library"   element={<LibraryScreen />} />
            <Route path="/search"    element={<SearchScreen />} />
            <Route path="/favorites" element={<FavoritesScreen />} />
            <Route path="/playlists" element={<PlaylistsScreen />} />
            <Route path="/effects"   element={<AudioEffectsScreen />} />
            <Route path="/settings"  element={<SettingsScreen />} />
          </Routes>
          {isMiniPlayerVisible && (
            <MiniPlayer onOpenPlayer={() => setPlayerOpen(true)} />
          )}
        </div>
      </div>
      {playerOpen && <PlayerModal onClose={() => setPlayerOpen(false)} />}
    </BrowserRouter>
  );
}
