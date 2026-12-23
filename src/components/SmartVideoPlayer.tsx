import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Check, Settings2 } from 'lucide-react';
import type { VideoKind } from '../utils/videoSource';

interface SmartVideoPlayerProps {
  kind: VideoKind;
  src: string;
  title: string;
  isHls?: boolean;
  autoplay?: boolean;
  poster?: string;
}

interface QualityOption {
  levelIndex: number; // -1 = Auto
  height: number;
  bitrate: number;
  label: string;
  subLabel: string;
}

function formatQualityLabel(height: number): string {
  if (height >= 2160) return '4K';
  if (height >= 1440) return '1440p';
  if (height >= 1080) return '1080p Full HD';
  if (height >= 720) return '720p HD';
  if (height >= 540) return '540p';
  if (height >= 480) return '480p SD';
  if (height >= 360) return '360p';
  if (height > 0) return `${height}p`;
  return 'Auto';
}

function formatBitrate(bps: number): string {
  if (!bps || bps <= 0) return '';
  if (bps >= 1_000_000) return `${(bps / 1_000_000).toFixed(1)} Mbps`;
  return `${Math.round(bps / 1000)} kbps`;
}

export function SmartVideoPlayer({
  kind,
  src,
  title,
  isHls = false,
  autoplay = false,
  poster,
}: SmartVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [mediaError, setMediaError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(-1);
  const [activeHeight, setActiveHeight] = useState<number>(0);
  const [menuOpen, setMenuOpen] = useState(false);

  // Provide branded MediaSession metadata so mobile lock-screen/notification cards show the app icon and channel name
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (kind !== 'mp4' || typeof MediaMetadata === 'undefined') return;
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || 'ALGERIA SPORTS',
        artist: 'ALGERIA SPORTS',
        album: 'Live TV',
        artwork: [
          { src: `${origin}/pwa-192x192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${origin}/pwa-512x512.png`, sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {
      // ignore browsers without MediaMetadata support
    }
    return () => {
      try {
        navigator.mediaSession.metadata = null;
      } catch {
        // ignore
      }
    };
  }, [kind, title]);

  useEffect(() => {
    setMediaError(false);
    setQualities([]);
    setSelectedLevel(-1);
    setActiveHeight(0);
    setMenuOpen(false);
    hlsRef.current = null;

    if (kind !== 'mp4' || !isHls || !videoRef.current) return;

    const video = videoRef.current;

    const updateVideoHeight = () => {
      if (video.videoHeight > 0) {
        setActiveHeight(video.videoHeight);
      }
    };
    video.addEventListener('loadedmetadata', updateVideoHeight);
    video.addEventListener('resize', updateVideoHeight);

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      if (autoplay) {
        video.play().catch(() => {});
      }
      return () => {
        video.removeEventListener('loadedmetadata', updateVideoHeight);
        video.removeEventListener('resize', updateVideoHeight);
      };
    }

    if (Hls.isSupported()) {
      let networkRetries = 0;
      let mediaRetries = 0;
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_e, data) => {
        const seenHeights = new Map<number, QualityOption>();
        data.levels.forEach((lvl, idx) => {
          const h = lvl.height || 0;
          const prev = seenHeights.get(h);
          if (!prev || lvl.bitrate > prev.bitrate) {
            seenHeights.set(h, {
              levelIndex: idx,
              height: h,
              bitrate: lvl.bitrate || 0,
              label: formatQualityLabel(h),
              subLabel: formatBitrate(lvl.bitrate || 0),
            });
          }
        });
        const sorted = Array.from(seenHeights.values()).sort(
          (a, b) => b.height - a.height || b.bitrate - a.bitrate
        );
        setQualities(sorted);

        if (autoplay) {
          video.play().catch(() => {});
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
        const lvl = hls.levels[data.level];
        if (lvl?.height) {
          setActiveHeight(lvl.height);
        }
      });

      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 2) {
          networkRetries += 1;
          hls.startLoad();
          return;
        }
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && mediaRetries < 1) {
          mediaRetries += 1;
          hls.recoverMediaError();
          return;
        }
        setMediaError(true);
        hls.destroy();
      });

      return () => {
        video.removeEventListener('loadedmetadata', updateVideoHeight);
        video.removeEventListener('resize', updateVideoHeight);
        hlsRef.current = null;
        hls.destroy();
      };
    }

    setMediaError(true);
    return () => {
      video.removeEventListener('loadedmetadata', updateVideoHeight);
      video.removeEventListener('resize', updateVideoHeight);
    };
  }, [kind, isHls, src, autoplay, retryKey]);

  const handleSelectQuality = (levelIndex: number) => {
    setSelectedLevel(levelIndex);
    setMenuOpen(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      if (levelIndex >= 0) {
        const lvl = hlsRef.current.levels[levelIndex];
        if (lvl?.height) setActiveHeight(lvl.height);
      }
    }
  };

  if (kind === 'mp4') {
    if (mediaError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#070D19] text-white/85 text-xs font-bold p-5 text-center">
          <p>{title} — تعذر تشغيل البث حالياً</p>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="min-h-[38px] px-4 rounded-xl bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#070D19] text-xs font-extrabold cursor-pointer transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      );
    }

    const activeBadgeLabel =
      selectedLevel === -1
        ? activeHeight > 0
          ? `تلقائي · ${activeHeight}p`
          : 'تلقائي HD'
        : qualities.find((q) => q.levelIndex === selectedLevel)?.label || `${activeHeight}p`;

    return (
      <div className="relative w-full h-full bg-black group">
        <video
          ref={videoRef}
          src={isHls ? undefined : src}
          controls
          autoPlay={autoplay}
          playsInline
          poster={poster}
          onLoadedMetadata={(e) => {
            const h = e.currentTarget.videoHeight;
            if (h > 0) setActiveHeight(h);
          }}
          onError={() => setMediaError(true)}
          className="w-full h-full bg-black object-contain"
        />

        {/* Stream Quality Badge & Switcher */}
        {(qualities.length > 0 || activeHeight > 0) && (
          <div className="absolute top-3 end-3 z-20">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="جودة البث"
              className="min-h-[34px] px-2.5 rounded-lg bg-black/75 hover:bg-black/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span className="font-mono tabular-nums">{activeBadgeLabel}</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="اختر جودة البث"
                className="absolute top-10 end-0 w-48 rounded-xl bg-[#070D19]/95 backdrop-blur-md border border-white/15 shadow-2xl overflow-hidden py-1"
              >
                <div className="px-3 py-1.5 border-b border-white/10 text-[10.5px] font-extrabold text-[#38BDF8]">
                  جودة البث المتاحة
                </div>

                {qualities.length > 1 ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSelectQuality(-1)}
                      className={`w-full px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        selectedLevel === -1
                          ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'text-white/90 hover:bg-white/10'
                      }`}
                    >
                      <span>تلقائي (Auto)</span>
                      {selectedLevel === -1 && <Check className="w-3.5 h-3.5" />}
                    </button>
                    {qualities.map((q) => {
                      const active = selectedLevel === q.levelIndex;
                      return (
                        <button
                          key={q.levelIndex}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSelectQuality(q.levelIndex)}
                          className={`w-full px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/15 text-[#38BDF8]'
                              : 'text-white/90 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex flex-col items-start text-start">
                            <span className="font-mono tabular-nums">{q.label}</span>
                            {q.subLabel && (
                              <span className="text-[10px] font-mono text-slate-400">
                                {q.subLabel}
                              </span>
                            )}
                          </div>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <div className="px-3 py-2.5 text-xs text-white/85 flex items-center justify-between gap-2">
                    <span>البث الحالي</span>
                    <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                      {activeHeight > 0 ? formatQualityLabel(activeHeight) : 'HD'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <iframe
      src={src}
      title={title}
      referrerPolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      className="w-full h-full border-0"
    />
  );
}
