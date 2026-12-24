import { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, ChevronDown, Moon, Search, Settings, Sun } from 'lucide-react';
import sportLiveHeroArena from '../assets/images/sport_live_hero_arena_1797985894253.jpg';
import { LEAGUE_META } from '../data/sportsFallbackData';
import type { AppLang } from '../i18n/translations';
import type { LeagueId } from '../types/sports';
import { LeagueLogo } from './LeagueLogo';
import { PWAInstallButton } from './PWAInstallButton';

const HERO_COVER_LEAGUES: Array<Exclude<LeagueId, 'all'>> = [
  'fifa.world',
  'fifa.cwc',
  'uefa.champions',
  'uefa.europa',
  'uefa.europa.conf',
  'uefa.super_cup',
  'uefa.nations',
  'eng.1',
  'esp.1',
  'ita.1',
  'ger.1',
  'fra.1',
  'eng.fa',
  'eng.league_cup',
  'esp.copa_del_rey',
  'esp.super_cup',
  'ita.coppa_italia',
  'ger.dfb_pokal',
  'fra.coupe_de_france',
  'sau.1',
  'caf.champions',
  'caf.nations',
  'afc.champions',
  'conmebol.libertadores',
  'concacaf.champions',
  'por.1',
  'ned.1',
  'tur.1',
  'bel.1',
  'bra.1',
  'arg.1',
  'usa.1',
  'dz.1',
  'egy.1',
  'mar.1',
  'tun.1',
  'qat.1',
  'fifa.friendly',
];

export interface HeroDateOption {
  iso: string;
  dayShort: string;
  dayNum: string;
  specialLabel?: string;
}

interface HeroSectionProps {
  lang: AppLang;
  isDark: boolean;
  liveCount: number;
  selectedDate: string;
  dateOptions: HeroDateOption[];
  onSelectDate: (iso: string) => void;
  onChangeLang: (lang: AppLang) => void;
  onToggleTheme: () => void;
  onOpenProfile?: () => void;
  onFocusSearch?: () => void;
  onOpenLeagueSchedule?: (leagueId: Exclude<LeagueId, 'all'>) => void;
}

function CrownBallMark() {
  return (
    <svg
      viewBox="0 0 64 68"
      className="w-12 h-13 sm:w-16 sm:h-17 shrink-0 drop-shadow-[0_6px_18px_rgba(99,102,241,0.55)]"
      aria-hidden="true"
    >
      {/* Golden crown */}
      <path
        d="M17 19 L14 7 L26 14 L32 4 L38 14 L50 7 L47 19 Z"
        fill="url(#crownGrad)"
        stroke="#FEF08A"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Stylized soccer ball */}
      <circle cx="32" cy="43" r="21" fill="url(#ballGrad)" stroke="#CBD5FF" strokeWidth="1.5" />
      <polygon
        points="32,33 41,39 37.5,49 26.5,49 23,39"
        fill="#1E1B4B"
      />
      <path
        d="M32 33 V22 M41 39 L51 35 M37.5 49 L44 59 M26.5 49 L20 59 M23 39 L13 35"
        stroke="#1E1B4B"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="crownGrad" x1="14" y1="4" x2="50" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <radialGradient id="ballGrad" cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#DCE4FF" />
          <stop offset="100%" stopColor="#818CF8" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function HeroSection({
  lang,
  isDark,
  liveCount,
  selectedDate,
  dateOptions,
  onSelectDate,
  onChangeLang,
  onToggleTheme,
  onOpenProfile,
  onFocusSearch,
  onOpenLeagueSchedule,
}: HeroSectionProps) {
  const isAr = lang === 'ar';
  const [dateMenuOpen, setDateMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!dateMenuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDateMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [dateMenuOpen]);

  const activeDate =
    dateOptions.find((d) => d.iso === selectedDate) || dateOptions[1] || dateOptions[0];
  const quickDates = dateOptions.slice(0, 4); // Yesterday, Today, Tomorrow, In 2 days

  const dayLabel = activeDate?.specialLabel || activeDate?.dayShort || '';

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-2 sm:pt-4 pb-2">
      <div className="relative rounded-[26px] overflow-visible bg-[#060919] shadow-[0_18px_50px_-20px_rgba(30,27,75,0.9)] border border-indigo-400/20">
        {/* Background Stadium Image Container */}
        <div className="absolute inset-0 rounded-[26px] overflow-hidden">
          <img
            src={sportLiveHeroArena}
            alt={isAr ? 'ملعب ALGERIA SPORTS الليلي' : 'ALGERIA SPORTS night stadium'}
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#050718]/65 via-[#070A20]/25 to-[#05060F]/92"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#05060F]/45 via-transparent to-[#05060F]/45"
          />
        </div>

        {/* Top Bar Inside Hero (Matches screenshot's Bell · Search · Gear layout) */}
        <div className="relative z-20 px-3.5 sm:px-5 pt-3.5 flex items-center justify-between gap-2">
          <div
            className="inline-flex items-center p-0.5 rounded-xl bg-[#070A1E]/75 backdrop-blur-md border border-white/15"
            role="group"
            aria-label="Language"
          >
            {(
              [
                { id: 'ar', label: 'AR' },
                { id: 'fr', label: 'FR' },
                { id: 'en', label: 'EN' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeLang(item.id)}
                className={`px-2.5 min-h-[30px] text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                  lang === item.id
                    ? 'bg-gradient-to-r from-[#6366F1] to-[#3B82F6] text-white shadow-sm'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={isAr ? 'التنبيهات والأصوات' : 'Alerts & notifications'}
                className="relative w-9 h-9 rounded-full bg-[#070A1E]/70 hover:bg-[#141A3F]/90 backdrop-blur-md border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Bell className="w-[18px] h-[18px]" />
                {liveCount > 0 && (
                  <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-[#FF3B5C] ring-2 ring-[#070A1E]" />
                )}
              </button>
            )}
            {onFocusSearch && (
              <button
                type="button"
                onClick={onFocusSearch}
                aria-label={isAr ? 'بحث' : 'Search'}
                className="w-9 h-9 rounded-full bg-[#070A1E]/70 hover:bg-[#141A3F]/90 backdrop-blur-md border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Search className="w-[18px] h-[18px]" />
              </button>
            )}
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={isAr ? 'الإعدادات' : 'Settings'}
                className="w-9 h-9 rounded-full bg-[#070A1E]/70 hover:bg-[#141A3F]/90 backdrop-blur-md border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <Settings className="w-[18px] h-[18px]" />
              </button>
            )}
            <div className="hidden md:inline-flex items-center gap-1.5 ms-1">
              <PWAInstallButton lang={lang} />
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Toggle color theme"
                className="w-9 h-9 rounded-full bg-[#070A1E]/70 hover:bg-[#141A3F]/90 backdrop-blur-md border border-white/15 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-[#FDE047]" />
                ) : (
                  <Moon className="w-4 h-4 text-white" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Center Brand Focal Point (matches screenshot's crown-ball + bold two-tone logo) */}
        <div className="relative z-10 px-4 pt-6 sm:pt-9 pb-5 sm:pb-7 flex items-center justify-center">
          <div className="flex items-center gap-2.5 sm:gap-4" dir="ltr">
            <CrownBallMark />
            <div className="text-left">
              <h1 className="font-display text-[28px] sm:text-[42px] leading-[0.94] font-black tracking-tight drop-shadow-[0_6px_22px_rgba(0,0,0,0.65)]">
                <span className="text-white block">Sport</span>
                <span className="block bg-gradient-to-r from-[#A5B4FC] via-[#818CF8] to-[#60A5FA] bg-clip-text text-transparent">
                  Live
                </span>
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-indigo-100/85 mt-1 tracking-wide">
                {isAr
                  ? 'كرة القدم · شغف · مباشر'
                  : lang === 'fr'
                  ? 'Football · Passion · En Direct'
                  : 'Football · Passion · Live'}
              </p>
            </div>
          </div>
        </div>

        {/* World Leagues & Cups Official Logos Strip Inside Cover */}
        <div
          className="relative z-10 mb-3 py-2 bg-[#050819]/60 backdrop-blur-md border-y border-white/10 overflow-hidden hero-logos-mask"
          aria-label={isAr ? 'شعارات الدوريات والكؤوس العالمية' : 'World leagues and cups logos'}
        >
          <div className="hero-logos-track gap-2 sm:gap-2.5 px-2" dir="ltr">
            {[...HERO_COVER_LEAGUES, ...HERO_COVER_LEAGUES].map((leagueId, idx) => {
              const meta = LEAGUE_META[leagueId];
              const label =
                lang === 'ar'
                  ? meta?.nameAr || leagueId
                  : lang === 'fr'
                  ? meta?.nameFr || leagueId
                  : meta?.name || leagueId;
              const isDuplicate = idx >= HERO_COVER_LEAGUES.length;
              return (
                <button
                  key={`${leagueId}-${idx}`}
                  type="button"
                  tabIndex={isDuplicate ? -1 : 0}
                  aria-hidden={isDuplicate ? true : undefined}
                  title={label}
                  aria-label={label}
                  onClick={() => onOpenLeagueSchedule?.(leagueId)}
                  className="shrink-0 p-1 rounded-xl bg-white/10 hover:bg-white/25 border border-white/15 hover:border-indigo-300/60 transition-all duration-200 hover:scale-110 cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.35)]"
                >
                  <LeagueLogo
                    leagueId={leagueId}
                    alt={isDuplicate ? '' : label}
                    size="sm"
                    eager={!isDuplicate}
                    className="!w-7 !h-7 sm:!w-8 sm:!h-8 !rounded-lg shadow-sm"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Date Bar + Quick Day Picker ("اليوم ▾") */}
        <div className="relative z-30 px-4 sm:px-5 pb-3.5 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 drop-shadow">
            <Calendar className="w-3.5 h-3.5 text-[#A5B4FC] shrink-0" />
            <span>{activeDate?.dayShort}</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="font-mono tabular-nums text-white">{activeDate?.dayNum}</span>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setDateMenuOpen((o) => !o)}
              className="min-h-[34px] px-3.5 rounded-xl bg-[#0D1330]/90 hover:bg-[#17204D] backdrop-blur-md border border-indigo-300/25 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-md"
            >
              <span>{dayLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#A5B4FC] transition-transform ${
                  dateMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dateMenuOpen && (
              <div
                className="absolute end-0 top-full mt-1.5 min-w-[164px] rounded-2xl bg-[#0B1024]/98 backdrop-blur-xl border border-indigo-300/25 shadow-2xl p-1.5 space-y-0.5 z-50"
                role="menu"
              >
                {quickDates.map((d) => {
                  const isActive = d.iso === selectedDate;
                  return (
                    <button
                      key={d.iso}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectDate(d.iso);
                        setDateMenuOpen(false);
                      }}
                      className={`w-full px-3 min-h-[38px] rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white'
                          : 'text-[#DCE2FF] hover:bg-white/10'
                      }`}
                    >
                      <span>{d.specialLabel || d.dayShort}</span>
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">
                        {d.dayNum}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
