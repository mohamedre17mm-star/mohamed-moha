import { useEffect, useState } from 'react';
import { Globe2, Trophy } from 'lucide-react';
import { DARK_CREST_LEAGUES, getLeagueLogoUrl } from '../data/leagueLogos';

interface LeagueLogoProps {
  leagueId?: string | null;
  alt?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
  fallbackLabel?: string;
  bare?: boolean;
  eager?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<LeagueLogoProps['size']>, { box: string; img: string; icon: string }> = {
  xs: { box: 'w-5 h-5 rounded-md', img: 'w-3.5 h-3.5', icon: 'w-3 h-3' },
  sm: { box: 'w-7 h-7 rounded-lg', img: 'w-5 h-5', icon: 'w-3.5 h-3.5' },
  md: { box: 'w-10 h-10 rounded-xl', img: 'w-7 h-7', icon: 'w-4 h-4' },
  lg: { box: 'w-11 h-11 rounded-xl', img: 'w-8 h-8', icon: 'w-5 h-5' },
};

export function LeagueLogo({
  leagueId,
  alt = '',
  size = 'md',
  className = '',
  fallbackLabel,
  bare = false,
  eager = false,
}: LeagueLogoProps) {
  const url = getLeagueLogoUrl(leagueId);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  const sz = SIZE_CLASSES[size];
  const isWorldOther = leagueId === 'world.other';
  const needsLightPlate = leagueId ? DARK_CREST_LEAGUES.has(leagueId) : false;

  if (!url || failed) {
    if (bare) {
      return isWorldOther ? (
        <Globe2 className={`${sz.icon} text-[#818CF8] shrink-0 ${className}`} />
      ) : (
        <Trophy className={`${sz.icon} text-[#A5B4FC] shrink-0 ${className}`} />
      );
    }
    return (
      <div
        className={`${sz.box} bg-gradient-to-br from-[#312E81] to-[#1E1B4B] border border-indigo-300/25 flex items-center justify-center shrink-0 text-indigo-100 ${className}`}
      >
        {fallbackLabel ? (
          <span className="font-mono text-[10px] font-black tracking-tight leading-none">
            {fallbackLabel.slice(0, 3)}
          </span>
        ) : isWorldOther ? (
          <Globe2 className={sz.icon} />
        ) : (
          <Trophy className={sz.icon} />
        )}
      </div>
    );
  }

  if (bare) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 ${sz.box} ${
          needsLightPlate ? 'bg-white/95 p-0.5 shadow-sm' : ''
        } ${className}`}
      >
        <img
          src={url}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={eager ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`${sz.img} object-contain`}
        />
      </span>
    );
  }

  return (
    <div
      className={`${sz.box} flex items-center justify-center shrink-0 overflow-hidden border shadow-inner ${
        needsLightPlate
          ? 'bg-white/95 border-slate-200/80 dark:border-white/25'
          : 'bg-[#EEF2FF] dark:bg-[#111834] border-slate-200/75 dark:border-indigo-300/20'
      } ${className}`}
    >
      <img
        src={url}
        alt={alt}
        referrerPolicy="no-referrer"
        loading={eager ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`${sz.img} object-contain`}
      />
    </div>
  );
}
