export interface LyricLine { time: number; text: string; }

export const fetchLyrics = async (title: string, artist: string): Promise<LyricLine[]> => {
  try {
    const cleanStr = (s: string) => s
      .replace(/\(.*?\)/g, '')
      .replace(/\[.*?\]/g, '')
      .replace(/(ft\.|feat\.|featuring|remastered|version|official|audio|video|lyric).*/i, '')
      .trim();

    const cleanTitle = cleanStr(title);
    const cleanArtist = cleanStr(artist);

    // Strict 5-second timeout so it never hangs for 30 seconds
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const options = { signal: controller.signal };

    try {
      // 1. Try EXACT MATCH first (Much faster than search)
      const getUrl = `https://lrclib.net/api/get?track_name=${encodeURIComponent(cleanTitle)}&artist_name=${encodeURIComponent(cleanArtist)}`;
      const getRes = await fetch(getUrl, options);
      if (getRes.ok) {
        const data = await getRes.json();
        if (data && data.syncedLyrics) {
          clearTimeout(timeoutId);
          return parseLrc(data.syncedLyrics);
        }
      }

      // 2. Fallback to broad search (combining title and artist)
      const url = `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle + ' ' + cleanArtist)}`;
      const res = await fetch(url, options);
      if (!res.ok) {
        clearTimeout(timeoutId);
        return [];
      }
      
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) {
        // 3. Last resort fallback: search just by title if the joint search fails
        const fallbackUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTitle)}`;
        const fallbackRes = await fetch(fallbackUrl, options);
        if (!fallbackRes.ok) {
          clearTimeout(timeoutId);
          return [];
        }
        const fallbackData = await fallbackRes.json();
        clearTimeout(timeoutId);
        if (!Array.isArray(fallbackData) || fallbackData.length === 0) return [];
        
        const fallbackTrack = fallbackData.find(t => t.syncedLyrics);
        if (!fallbackTrack) return [];
        
        return parseLrc(fallbackTrack.syncedLyrics);
      }
      
      // Find the first result from broad search that actually has synced lyrics
      const trackWithLyrics = data.find(t => t.syncedLyrics);
      clearTimeout(timeoutId);
      if (!trackWithLyrics) return [];
      
      return parseLrc(trackWithLyrics.syncedLyrics);

    } catch (fetchErr) {
      clearTimeout(timeoutId);
      // Fall through to returning empty array
    }

    return [];
  } catch (e) {
    return [];
  }
};

const parseLrc = (lrcStr: string): LyricLine[] => {
  const lines = lrcStr.split('\n');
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
};
