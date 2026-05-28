import type { Track } from '../types';

const AUDIO_EXTENSIONS = ['.mp3', '.flac', '.aac', '.ogg', '.wav', '.m4a', '.wma', '.opus', '.aiff'];

function isAudioFile(name: string): boolean {
  const lower = name.toLowerCase();
  return AUDIO_EXTENSIONS.some(ext => lower.endsWith(ext));
}

function getFormat(name: string): string {
  const lower = name.toLowerCase();
  const ext = AUDIO_EXTENSIONS.find(e => lower.endsWith(e));
  return ext ? ext.replace('.', '').toUpperCase() : 'AUDIO';
}

async function readID3Tags(file: File): Promise<any> {
  const jsmediatags = (window as any).jsmediatags;
  if (!jsmediatags) return null;
  return new Promise((resolve) => {
    jsmediatags.read(file, {
      onSuccess: (tag: any) => resolve(tag),
      onError: () => resolve(null)
    });
  });
}

async function buildTrackFromFile(file: File, objectUrl: string): Promise<Track> {
  const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
  let title = nameWithoutExt;
  let artist = 'Unknown Artist';
  let album = 'Unknown Album';
  let year = '';
  let genre = '';
  let artwork: string | undefined = undefined;

  const dashMatch = nameWithoutExt.match(/^(.+?)\s*[-–]\s*(.+)$/);
  if (dashMatch) {
    artist = dashMatch[1].trim();
    title  = dashMatch[2].trim();
  }

  const trackMatch = title.match(/^\d+[.\s]+(.+)$/);
  if (trackMatch) title = trackMatch[1].trim();

  try {
    const tags = await readID3Tags(file);
    if (tags && tags.tags) {
      if (tags.tags.title) title = tags.tags.title;
      if (tags.tags.artist) artist = tags.tags.artist;
      if (tags.tags.album) album = tags.tags.album;
      if (tags.tags.year) year = tags.tags.year;
      if (tags.tags.genre) genre = tags.tags.genre;
      
      const picture = tags.tags.picture;
      if (picture && picture.data) {
        const bytes = new Uint8Array(picture.data);
        const blob = new Blob([bytes], { type: picture.format });
        artwork = URL.createObjectURL(blob);
      }
    }
  } catch (_) {}

  return {
    id:        crypto.randomUUID(),
    title,
    artist,
    album,
    genre,
    year,
    duration:  0,
    path:      objectUrl,
    artwork,
    size:      file.size,
    format:    getFormat(file.name),
    dateAdded: Date.now(),
    playCount: 0,
    isFavorite:false,
    rating:    0,
  };
}

// Recursively walk FileSystemDirectoryHandle
async function walkDir(
  dirHandle: FileSystemDirectoryHandle,
  onProgress: (found: number) => void,
  found: Track[],
  depth = 0
): Promise<Track[]> {
  if (depth > 6) return found;
  for await (const [name, handle] of dirHandle) {
    if (handle.kind === 'file' && isAudioFile(name)) {
      const fileHandle = handle as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      const url  = URL.createObjectURL(file);
      found.push(await buildTrackFromFile(file, url));
      onProgress(found.length);
    } else if (handle.kind === 'directory' && !name.startsWith('.')) {
      await walkDir(handle as FileSystemDirectoryHandle, onProgress, found, depth + 1);
    }
  }
  return found;
}

/** Uses the File System Access API (Chrome/Edge). Returns tracks. */
export async function scanFolder(
  onProgress: (progress: number, found: number) => void
): Promise<Track[]> {
  const dirHandle = await window.showDirectoryPicker({ mode: 'read' });
  const found: Track[] = [];
  await walkDir(dirHandle, (n) => onProgress(0.5, n), found);
  onProgress(1, found.length);
  return found;
}

/** Fallback: regular <input type="file"> for Firefox / Safari */
export function scanViaFileInput(
  onProgress: (progress: number, found: number) => void
): Promise<Track[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type     = 'file';
    input.multiple = true;
    input.accept   = AUDIO_EXTENSIONS.map(e => `audio/${e.slice(1)}`).join(',') + ',audio/*';
    input.onchange = () => {
      const files = Array.from(input.files || []);
      const tracks: Track[] = [];
      files.forEach((file, i) => {
        if (isAudioFile(file.name)) {
          const url = URL.createObjectURL(file);
          buildTrackFromFile(file, url).then(track => {
            tracks.push(track);
            // This fallback progress might be slightly out of order but ensures completion
          });
        }
        onProgress((i + 1) / files.length, tracks.length);
      });
      resolve(tracks);
    };
    input.click();
  });
}

export function hasFSAccessAPI(): boolean {
  return typeof window.showDirectoryPicker === 'function';
}

export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Fetch track metadata from MusicBrainz */
export async function fetchOnlineMetadata(track: Track): Promise<Partial<Track> | null> {
  try {
    const query = encodeURIComponent(`recording:"${track.title}" AND artist:"${track.artist}"`);
    const url = `https://musicbrainz.org/ws/2/recording/?query=${query}&fmt=json&limit=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'SonicVault/1.0.0 (contact@sonicvault.app)' } });
    if (!res.ok) return null;
    const data = await res.json();
    const recording = data.recordings?.[0];
    if (!recording) return null;
    const release = recording.releases?.[0];
    return {
      title:  recording.title || track.title,
      artist: recording['artist-credit']?.[0]?.name || track.artist,
      album:  release?.title || track.album,
      year:   release?.date?.slice(0, 4) || track.year,
    };
  } catch { return null; }
}
