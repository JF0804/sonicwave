export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  duration: number;       // seconds
  path: string;           // object URL or file path
  artwork?: string;
  artworkColor?: string;
  size: number;           // bytes
  bitrate?: number;
  sampleRate?: number;
  format: string;
  dateAdded: number;
  playCount: number;
  lastPlayed?: number;
  isFavorite: boolean;
  rating: number;         // 0-5
  comment?: string;
  trackNumber?: number;
  discNumber?: number;
  composer?: string;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  artwork?: string;
  artworkColor?: string;
  year: string;
  genre: string;
  trackCount: number;
  tracks: string[];
}

export interface Artist {
  id: string;
  name: string;
  artwork?: string;
  albumCount: number;
  trackCount: number;
  albums: string[];
  tracks: string[];
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  artwork?: string;
  artworkColor?: string;
  tracks: string[];
  dateCreated: number;
  dateModified: number;
  isSmartPlaylist?: boolean;
  smartRules?: SmartRule[];
}

export interface SmartRule {
  field: 'genre' | 'artist' | 'album' | 'year' | 'playCount' | 'rating' | 'dateAdded';
  operator: 'is' | 'contains' | 'greaterThan' | 'lessThan';
  value: string | number;
}

export interface LibraryState {
  tracks: Record<string, Track>;
  albums: Record<string, Album>;
  artists: Record<string, Artist>;
  isScanning: boolean;
  scanProgress: number;
  lastScanDate?: number;
  totalTracks: number;
}

export type ViewMode = 'list' | 'grid' | 'compact';
export type LibraryTab = 'songs' | 'albums' | 'artists' | 'genres';
