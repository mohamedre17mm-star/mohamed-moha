export type VideoKind = 'youtube' | 'dailymotion' | 'mp4';

export interface ParsedVideoSource {
  kind: VideoKind;
  youtubeId?: string;
  dailymotionId?: string;
  videoUrl?: string;
  embedUrl?: string;
  thumbnailUrl?: string;
}

export function extractYouTubeId(input: string): string | null {
  const raw = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  const match = raw.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] || null;
}

export function extractDailymotionId(input: string): string | null {
  const raw = input.trim();
  const match = raw.match(
    /(?:dailymotion\.com\/(?:video|embed\/video)\/|dai\.ly\/|geo\.dailymotion\.com\/player\.html\?video=)([a-zA-Z0-9]{5,12})/i
  );
  return match?.[1] || null;
}

export function isSafeDirectVideoUrl(input: string): boolean {
  const raw = input.trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    return /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(parsed.pathname + parsed.search) || parsed.hostname.includes('cloudinary') || parsed.hostname.includes('streamable') || parsed.hostname.includes('firebasestorage');
  } catch {
    return false;
  }
}

export function parseVideoSource(input: string, autoplay = false): ParsedVideoSource | null {
  const raw = input.trim();
  if (!raw) return null;

  const ytId = extractYouTubeId(raw);
  if (ytId) {
    return {
      kind: 'youtube',
      youtubeId: ytId,
      embedUrl: `https://www.youtube.com/embed/${ytId}?rel=0&playsinline=1&modestbranding=1${autoplay ? '&autoplay=1' : ''}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    };
  }

  const dmId = extractDailymotionId(raw);
  if (dmId) {
    return {
      kind: 'dailymotion',
      dailymotionId: dmId,
      videoUrl: `https://www.dailymotion.com/video/${dmId}`,
      embedUrl: `https://geo.dailymotion.com/player.html?video=${dmId}${autoplay ? '&autoplay=1' : '&autoplay=0'}`,
      thumbnailUrl: `https://www.dailymotion.com/thumbnail/video/${dmId}`,
    };
  }

  if (isSafeDirectVideoUrl(raw)) {
    return {
      kind: 'mp4',
      videoUrl: raw,
    };
  }

  return null;
}

export function isHlsUrl(input: string): boolean {
  try {
    const u = new URL(input.trim());
    return u.protocol === 'https:' && /\.m3u8(\?.*)?$/i.test(u.pathname + u.search);
  } catch {
    return false;
  }
}

export function getVideoPlayerProps(
  doc: {
    videoKind?: string;
    youtubeId?: string;
    videoUrl?: string;
    dailymotionId?: string;
  },
  options?: { autoplay?: boolean }
): {
  kind: VideoKind;
  src: string;
  isHls?: boolean;
  externalUrl?: string;
  thumbnailUrl?: string;
} | null {
  const autoplay = options?.autoplay ?? true;
  const kind = doc.videoKind;

  if (kind === 'mp4' && doc.videoUrl) {
    try {
      const u = new URL(doc.videoUrl);
      if (u.protocol === 'https:') {
        return {
          kind: 'mp4',
          src: u.toString(),
          isHls: /\.m3u8(\?.*)?$/i.test(u.pathname + u.search),
          externalUrl: u.toString(),
        };
      }
    } catch {
      return null;
    }
  }

  if (kind === 'dailymotion' || (doc.dailymotionId && /^[a-zA-Z0-9]{5,12}$/.test(doc.dailymotionId))) {
    const dmId =
      (doc.dailymotionId && /^[a-zA-Z0-9]{5,12}$/.test(doc.dailymotionId) && doc.dailymotionId) ||
      (doc.videoUrl ? extractDailymotionId(doc.videoUrl) : null);
    if (dmId) {
      return {
        kind: 'dailymotion',
        src: `https://geo.dailymotion.com/player.html?video=${dmId}${autoplay ? '&autoplay=1' : '&autoplay=0'}`,
        externalUrl: `https://www.dailymotion.com/video/${dmId}`,
        thumbnailUrl: `https://www.dailymotion.com/thumbnail/video/${dmId}`,
      };
    }
  }

  if (doc.youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(doc.youtubeId)) {
    return {
      kind: 'youtube',
      src: `https://www.youtube.com/embed/${doc.youtubeId}?rel=0&playsinline=1&modestbranding=1${autoplay ? '&autoplay=1' : ''}`,
      externalUrl: `https://www.youtube.com/watch?v=${doc.youtubeId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${doc.youtubeId}/hqdefault.jpg`,
    };
  }

  if (doc.videoUrl) {
    const parsed = parseVideoSource(doc.videoUrl, autoplay);
    if (parsed?.kind === 'mp4' && parsed.videoUrl) {
      return {
        kind: 'mp4',
        src: parsed.videoUrl,
        isHls: isHlsUrl(parsed.videoUrl),
        externalUrl: parsed.videoUrl,
      };
    }
    if (parsed?.kind === 'dailymotion' && parsed.embedUrl) {
      return {
        kind: 'dailymotion',
        src: parsed.embedUrl,
        externalUrl: parsed.videoUrl,
        thumbnailUrl: parsed.thumbnailUrl,
      };
    }
    if (parsed?.kind === 'youtube' && parsed.embedUrl) {
      return {
        kind: 'youtube',
        src: parsed.embedUrl,
        externalUrl: `https://www.youtube.com/watch?v=${parsed.youtubeId}`,
        thumbnailUrl: parsed.thumbnailUrl,
      };
    }
  }

  return null;
}
