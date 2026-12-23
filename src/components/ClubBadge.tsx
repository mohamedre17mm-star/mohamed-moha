import { useEffect, useState } from 'react';
import { CLUB_PALETTES, resolveLocalCrest } from '../data/algeriaClubs';

interface ClubBadgeProps {
  name: string;
  shortName: string;
  logo?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ClubBadge({ name, shortName, logo, size = 'md' }: ClubBadgeProps) {
  const resolvedLogo = logo || resolveLocalCrest(name);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedLogo]);

  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[10px]'
      : size === 'lg'
      ? 'w-12 h-12 text-sm'
      : 'w-9 h-9 text-[11px]';

  if (resolvedLogo && !imgFailed) {
    return (
      <div
        className={`${dims} shrink-0 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/60 p-1 flex items-center justify-center overflow-hidden`}
      >
        <img
          key={resolvedLogo}
          src={resolvedLogo}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  const palette = CLUB_PALETTES[name] || {
    primary: '#1E40AF',
    secondary: '#BE123C',
  };

  return (
    <div
      className={`${dims} shrink-0 rounded-xl border border-slate-200/80 dark:border-slate-700/60 flex items-center justify-center font-mono font-bold tracking-tight text-white shadow-xs select-none overflow-hidden relative`}
      style={{
        background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.primary} 68%, ${palette.secondary} 68%, ${palette.secondary} 100%)`,
      }}
      aria-hidden="true"
    >
      <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
        {shortName.slice(0, 3)}
      </span>
    </div>
  );
}
