import { useEffect, useRef, useState } from 'react';
import { Download, Scale, X } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import type { StandingRow, TopScorerRow } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface CompareModalProps {
  lang: AppLang;
  open: boolean;
  onClose: () => void;
  clubs: StandingRow[];
  scorers: TopScorerRow[];
  initialClubName?: string;
}

function barShare(a: number, b: number): [number, number] {
  const safeA = Math.max(0, a);
  const safeB = Math.max(0, b);
  const sum = safeA + safeB;
  if (sum <= 0) return [50, 50];
  return [Math.round((safeA / sum) * 100), Math.round((safeB / sum) * 100)];
}

export function CompareModal({
  lang,
  open,
  onClose,
  clubs,
  scorers,
  initialClubName,
}: CompareModalProps) {
  const isAr = lang === 'ar';
  const [mode, setMode] = useState<'clubs' | 'players'>('clubs');
  const [clubAIdx, setClubAIdx] = useState(0);
  const [clubBIdx, setClubBIdx] = useState(1);
  const [playerAIdx, setPlayerAIdx] = useState(0);
  const [playerBIdx, setPlayerBIdx] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialClubName && clubs.length > 1) {
      const found = clubs.findIndex(
        (c) => c.teamName.toLowerCase() === initialClubName.toLowerCase()
      );
      if (found >= 0) {
        setClubAIdx(found);
        setClubBIdx(found === 0 ? 1 : 0);
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clubs, initialClubName, onClose, open]);

  if (!open) return null;

  const clubA = clubs[Math.min(clubAIdx, Math.max(0, clubs.length - 1))];
  const clubB = clubs[Math.min(clubBIdx, Math.max(0, clubs.length - 1))];
  const playerA = scorers[Math.min(playerAIdx, Math.max(0, scorers.length - 1))];
  const playerB = scorers[Math.min(playerBIdx, Math.max(0, scorers.length - 1))];

  const metrics =
    mode === 'clubs' && clubA && clubB
      ? [
          { label: isAr ? 'النقاط' : 'Points', a: clubA.points, b: clubB.points },
          { label: isAr ? 'الانتصارات' : 'Wins', a: clubA.won, b: clubB.won },
          { label: isAr ? 'الأهداف المسجلة' : 'Goals For', a: clubA.goalsFor, b: clubB.goalsFor },
          {
            label: isAr ? 'الأهداف المستقبلة (أقل أفضل)' : 'Goals Against',
            a: clubA.goalsAgainst,
            b: clubB.goalsAgainst,
          },
          {
            label: isAr ? 'معدل النقاط للمباراة' : 'PPG',
            a: Number((clubA.points / Math.max(1, clubA.played)).toFixed(2)),
            b: Number((clubB.points / Math.max(1, clubB.played)).toFixed(2)),
          },
        ]
      : mode === 'players' && playerA && playerB
      ? [
          { label: isAr ? 'الأهداف' : 'Goals', a: playerA.goals, b: playerB.goals },
          { label: isAr ? 'المباريات' : 'Matches', a: playerA.matches || 0, b: playerB.matches || 0 },
          {
            label: isAr ? 'معدل الهدف/مباراة' : 'Goals/Match',
            a: Number((playerA.goals / Math.max(1, playerA.matches || 1)).toFixed(2)),
            b: Number((playerB.goals / Math.max(1, playerB.matches || 1)).toFixed(2)),
          },
        ]
      : [];

  const handleDownloadCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#041A10');
    bg.addColorStop(1, '#08100C');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#34D399';
    ctx.font = '800 32px "Alexandria", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ALGERIA SPORTS · COMPARE', W / 2, 110);

    const nameA =
      mode === 'clubs' && clubA
        ? isAr
          ? clubA.teamNameAr
          : clubA.teamName
        : playerA?.playerName || '';
    const nameB =
      mode === 'clubs' && clubB
        ? isAr
          ? clubB.teamNameAr
          : clubB.teamName
        : playerB?.playerName || '';

    ctx.fillStyle = '#34D399';
    ctx.font = '800 38px "Alexandria", sans-serif';
    ctx.fillText(nameA.slice(0, 22), 260, 240);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 34px "JetBrains Mono", monospace';
    ctx.fillText('VS', W / 2, 240);
    ctx.fillStyle = '#FB7185';
    ctx.font = '800 38px "Alexandria", sans-serif';
    ctx.fillText(nameB.slice(0, 22), W - 260, 240);

    metrics.forEach((m, idx) => {
      const y = 370 + idx * 120;
      const [pctA] = barShare(m.a, m.b);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(m.a), 110, y);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 24px "Alexandria", sans-serif';
      ctx.fillText(m.label, W / 2, y - 6);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      ctx.fillText(String(m.b), W - 110, y);

      ctx.fillStyle = '#1F2937';
      ctx.fillRect(110, y + 20, W - 220, 18);
      ctx.fillStyle = '#10B981';
      ctx.fillRect(110, y + 20, ((W - 220) * pctA) / 100, 18);
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(110 + ((W - 220) * pctA) / 100, y + 20, ((W - 220) * (100 - pctA)) / 100, 18);
    });

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `algeria-sports-compare.png`;
    a.click();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.08] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-r from-[#062114] via-[#0A1628] to-[#070D19] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-sky-400" />
            <h2 className="font-display text-base font-extrabold">
              {isAr ? 'مقارنة الأندية واللاعبين' : 'Compare Clubs & Players'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19]">
            <button
              type="button"
              onClick={() => setMode('clubs')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'clubs'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'مقارنة ناديين' : 'Compare Clubs'}
            </button>
            <button
              type="button"
              onClick={() => setMode('players')}
              className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'players'
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'text-[#526277] dark:text-[#94A3B8]'
              }`}
            >
              {isAr ? 'مقارنة هدّافين' : 'Compare Scorers'}
            </button>
          </div>

          {mode === 'clubs' ? (
            clubs.length < 2 ? (
              <p className="text-xs text-[#526277] dark:text-[#94A3B8] py-6 text-center">
                {isAr ? 'افتح جدول ترتيب دوري به ناديان على الأقل للمقارنة.' : 'Load a league table first.'}
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={clubAIdx}
                  onChange={(e) => setClubAIdx(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-xs font-bold text-[#0A1628] dark:text-white"
                >
                  {clubs.map((c, i) => (
                    <option key={c.teamId + i} value={i}>
                      #{c.rank} {isAr ? c.teamNameAr : c.teamName}
                    </option>
                  ))}
                </select>
                <select
                  value={clubBIdx}
                  onChange={(e) => setClubBIdx(Number(e.target.value))}
                  className="min-h-[40px] px-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-xs font-bold text-[#0A1628] dark:text-white"
                >
                  {clubs.map((c, i) => (
                    <option key={c.teamId + i} value={i}>
                      #{c.rank} {isAr ? c.teamNameAr : c.teamName}
                    </option>
                  ))}
                </select>
              </div>
            )
          ) : scorers.length < 2 ? (
            <p className="text-xs text-[#526277] dark:text-[#94A3B8] py-6 text-center">
              {isAr
                ? 'بيانات الهدافين تُحمَّل عند فتح تبويب الهدافين في هذا الدوري.'
                : 'Open the Scorers tab in this league to load player stats.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <select
                value={playerAIdx}
                onChange={(e) => setPlayerAIdx(Number(e.target.value))}
                className="min-h-[40px] px-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-xs font-bold text-[#0A1628] dark:text-white"
              >
                {scorers.map((p, i) => (
                  <option key={p.playerId + i} value={i}>
                    {p.playerName}
                  </option>
                ))}
              </select>
              <select
                value={playerBIdx}
                onChange={(e) => setPlayerBIdx(Number(e.target.value))}
                className="min-h-[40px] px-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/85 dark:border-white/[0.08] text-xs font-bold text-[#0A1628] dark:text-white"
              >
                {scorers.map((p, i) => (
                  <option key={p.playerId + i} value={i}>
                    {p.playerName}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'clubs' && clubA && clubB && (
            <div className="flex items-center justify-between gap-3 py-2">
              <div className="flex flex-col items-center gap-1.5 flex-1 text-center">
                <ClubBadge name={clubA.teamName} shortName={clubA.shortName} logo={clubA.logo} size="md" />
                <span className="text-xs font-extrabold text-[#1D4ED8] dark:text-sky-400">
                  {isAr ? clubA.teamNameAr : clubA.teamName}
                </span>
              </div>
              <span className="font-mono text-sm font-extrabold text-[#526277] dark:text-[#94A3B8]">VS</span>
              <div className="flex flex-col items-center gap-1.5 flex-1 text-center">
                <ClubBadge name={clubB.teamName} shortName={clubB.shortName} logo={clubB.logo} size="md" />
                <span className="text-xs font-extrabold text-rose-500">
                  {isAr ? clubB.teamNameAr : clubB.teamName}
                </span>
              </div>
            </div>
          )}

          {metrics.length > 0 && (
            <div className="space-y-3 pt-2">
              {metrics.map((m) => {
                const [pctA, pctB] = barShare(m.a, m.b);
                return (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-extrabold tabular-nums text-[#1D4ED8] dark:text-sky-400">
                        {m.a}
                      </span>
                      <span className="font-semibold text-[#526277] dark:text-[#94A3B8]">
                        {m.label}
                      </span>
                      <span className="font-mono font-extrabold tabular-nums text-rose-500">
                        {m.b}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex gap-0.5">
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-sky-400 transition-all"
                        style={{ width: `${pctA}%` }}
                      />
                      <div
                        className="h-full bg-rose-500 transition-all"
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleDownloadCard}
                className="w-full min-h-[42px] mt-2 rounded-xl bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {isAr ? 'تحميل بطاقة المقارنة PNG' : 'Download Comparison Card'}
              </button>
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>
      </div>
    </div>
  );
}
