import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Share2, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import type { LineupPlayer, MatchItem } from '../types/sports';

interface ShareMatchModalProps {
  lang: AppLang;
  match: MatchItem;
  homeFormation?: string;
  awayFormation?: string;
  homePlayers: LineupPlayer[];
  awayPlayers: LineupPlayer[];
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function ShareMatchModal({
  lang,
  match,
  homeFormation,
  awayFormation,
  homePlayers,
  awayPlayers,
  onClose,
}: ShareMatchModalProps) {
  const isAr = lang === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'score' | 'lineup'>('score');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const hasLineups =
    homePlayers.filter((p) => p.isStarter !== false).length >= 5 ||
    awayPlayers.filter((p) => p.isStarter !== false).length >= 5;

  const renderCard = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Background deep stadium emerald-obsidian gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#041A10');
    bg.addColorStop(0.5, '#08120E');
    bg.addColorStop(1, '#04100B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle emerald & crimson broadcast spotlights
    const glow1 = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, 460);
    glow1.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
    glow1.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    const glow2 = ctx.createRadialGradient(W * 0.14, H * 0.88, 10, W * 0.14, H * 0.88, 420);
    glow2.addColorStop(0, 'rgba(225, 29, 72, 0.22)');
    glow2.addColorStop(1, 'rgba(225, 29, 72, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(0, 0, W, H);

    // Crisp outer hairline frame
    drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 40);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Brand Header
    ctx.textAlign = 'center';
    ctx.fillStyle = '#10B981';
    ctx.font = '800 30px "Alexandria", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ALGERIA SPORTS', W / 2, 128);

    const leagueLabel =
      lang === 'ar'
        ? match.leagueNameAr
        : lang === 'fr'
        ? match.leagueNameFr
        : match.leagueName;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '600 24px "Alexandria", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${leagueLabel}${match.round ? ` · ${match.round}` : ''}`,
      W / 2,
      172
    );

    const homeName = lang === 'ar' ? match.home.nameAr : match.home.name;
    const awayName = lang === 'ar' ? match.away.nameAr : match.away.name;

    if (mode === 'score') {
      // Status badge
      const isLive = match.status === 'live';
      const statusText = isLive
        ? `${isAr ? 'مباشر الآن' : 'LIVE'} ${match.minuteDisplay}`
        : match.status === 'finished'
        ? isAr
          ? 'نهاية المباراة'
          : 'FULL TIME'
        : `${match.kickoffTime}`;

      drawRoundedRect(ctx, W / 2 - 140, 224, 280, 56, 28);
      ctx.fillStyle = isLive ? '#E11D48' : 'rgba(16,185,129,0.2)';
      ctx.fill();
      ctx.fillStyle = isLive ? '#FFFFFF' : '#6EE7B7';
      ctx.font = '700 24px "JetBrains Mono", "Alexandria", monospace';
      ctx.fillText(statusText, W / 2, 261);

      // Home & Away emblem circles
      const drawCrestCircle = (cx: number, cy: number, shortName: string, fill: string) => {
        ctx.beginPath();
        ctx.arc(cx, cy, 86, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(shortName.slice(0, 4).toUpperCase(), cx, cy + 14);
      };

      drawCrestCircle(230, 465, match.home.shortName, '#044E2B');
      drawCrestCircle(W - 230, 465, match.away.shortName, '#2D1422');

      // Score center
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 112px "JetBrains Mono", monospace';
      const scoreText =
        match.status === 'scheduled'
          ? 'VS'
          : `${match.home.score ?? 0} - ${match.away.score ?? 0}`;
      ctx.fillText(scoreText, W / 2, 500);

      // Full Club Names wrapped cleanly
      const drawWrappedName = (text: string, cx: number, y: number) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 32px "Alexandria", "Plus Jakarta Sans", sans-serif';
        const words = text.split(' ');
        if (words.length <= 2 || text.length <= 16) {
          ctx.fillText(text, cx, y);
        } else {
          const mid = Math.ceil(words.length / 2);
          ctx.fillText(words.slice(0, mid).join(' '), cx, y - 16);
          ctx.fillText(words.slice(mid).join(' '), cx, y + 26);
        }
      };

      drawWrappedName(homeName, 230, 622);
      drawWrappedName(awayName, W - 230, 622);

      // Key Goal Events
      const goals = match.events.filter((e) => e.type === 'goal').slice(0, 4);
      if (goals.length > 0) {
        drawRoundedRect(ctx, 110, 715, W - 220, 175, 24);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();
        ctx.fillStyle = '#6EE7B7';
        ctx.font = '700 22px "Alexandria", sans-serif';
        ctx.fillText(isAr ? 'أبرز الأهداف' : 'GOALS', W / 2, 760);

        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '600 23px "Alexandria", sans-serif';
        goals.forEach((g, idx) => {
          const line = `⚽ ${g.minute}  ${g.playerName}`;
          ctx.fillText(line, W / 2, 804 + idx * 32);
        });
      }

      // Venue line
      const venue = isAr && match.venueAr ? match.venueAr : match.venue;
      if (venue) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.font = '500 22px "Alexandria", sans-serif';
        ctx.fillText(venue, W / 2, 945);
      }
    } else {
      // Starting XI Lineup Card
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 32px "Alexandria", sans-serif';
      ctx.fillText(
        isAr ? 'التشكيلة الرسمية للفريقين' : 'STARTING LINEUPS',
        W / 2,
        245
      );

      const drawTeamColumn = (
        title: string,
        formation: string | undefined,
        players: LineupPlayer[],
        xStart: number,
        accent: string
      ) => {
        drawRoundedRect(ctx, xStart, 290, 450, 625, 26);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = '700 26px "Alexandria", sans-serif';
        ctx.fillText(title.slice(0, 22), xStart + 225, 340);

        if (formation) {
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.font = '700 20px "JetBrains Mono", monospace';
          ctx.fillText(formation, xStart + 225, 374);
        }

        const starters = players.filter((p) => p.isStarter !== false).slice(0, 11);
        ctx.textAlign = 'left';
        starters.forEach((p, idx) => {
          const py = 422 + idx * 43;
          ctx.fillStyle = accent;
          ctx.font = '700 20px "JetBrains Mono", monospace';
          ctx.fillText(p.jersey ? `#${p.jersey}` : '•', xStart + 32, py);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '600 22px "Plus Jakarta Sans", "Alexandria", sans-serif';
          ctx.fillText(p.name.slice(0, 22), xStart + 92, py);
        });
      };

      drawTeamColumn(homeName, homeFormation, homePlayers, 74, '#34D399');
      drawTeamColumn(awayName, awayFormation, awayPlayers, 556, '#FB7185');
    }

    // Footer Watermark
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('ALGERIA SPORTS · LIVE SCORES & NEWS', W / 2, 998);
  }, [awayFormation, awayPlayers, homeFormation, homePlayers, isAr, lang, match, mode]);

  useEffect(() => {
    renderCard();
  }, [renderCard]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `algeria-sports-${match.home.shortName}-${match.away.shortName}.png`
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, '-');
    a.click();
    setStatusMsg(isAr ? 'تم تحميل البطاقة بنجاح' : 'Image downloaded');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (blob && navigator.canShare) {
        const file = new File([blob], 'algeria-sports-match.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${match.home.name} vs ${match.away.name} — ALGERIA SPORTS`,
          });
          setStatusMsg(isAr ? 'تمت المشاركة' : 'Shared');
          return;
        }
      }
      handleDownload();
    } catch {
      handleDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.08] p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#0A1628] dark:text-white">
            {isAr ? 'مشاركة بطاقة المباراة' : lang === 'fr' ? 'Partager la fiche' : 'Share Match Card'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#F3F5F9] dark:bg-[#171D26] text-[#0A1628] dark:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasLineups && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19]">
            <button
              type="button"
              onClick={() => setMode('score')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'score'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'بطاقة النتيجة' : lang === 'fr' ? 'Score' : 'Score Card'}
            </button>
            <button
              type="button"
              onClick={() => setMode('lineup')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'lineup'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'بطاقة التشكيلة' : lang === 'fr' ? 'Compositions' : 'Lineup Card'}
            </button>
          </div>
        )}

        <div className="rounded-2xl overflow-hidden border border-slate-200/85 dark:border-white/[0.1] bg-[#04100B]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        {statusMsg && (
          <p className="text-xs font-bold text-[#1D4ED8] dark:text-sky-400 text-center inline-flex items-center justify-center gap-1.5 w-full">
            <Check className="w-3.5 h-3.5" />
            {statusMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] rounded-xl bg-[#F3F5F9] dark:bg-[#171D26] border border-slate-200/85 dark:border-white/[0.08] text-[#0A1628] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {isAr ? 'تحميل الصورة' : lang === 'fr' ? 'Télécharger' : 'Download PNG'}
          </button>
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="min-h-[44px] rounded-xl bg-[#1D4ED8] dark:bg-sky-400 text-white dark:text-[#070D19] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            {isAr ? 'مشاركة الآن' : lang === 'fr' ? 'Partager' : 'Share Now'}
          </button>
        </div>
      </div>
    </div>
  );
}
