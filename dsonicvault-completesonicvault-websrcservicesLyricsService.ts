export interface LyricLine { time: number; text: string; }

export const fetchLyrics = async (title: string, artist: string): Promise<LyricLine[]> => {
  try {
    const url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const data = await res.json();
    if (!data.syncedLyrics) return [];
    
    const lines = data.syncedLyrics.split('\n');
    const lyrics: LyricLine[] = [];
    for (const line of lines) {
      const match = line.match(/\[(\d+):(\d+\.\d+)\](.*)/);
      if (match) {
        const m = parseInt(match[1]);
        const s = parseFloat(match[2]);
        const text = match[3].trim();
        if (text) lyrics.push({ time: m * 60 + s, text });
      }
    }
    return lyrics;
  } catch (e) {
    return [];
  }
};
