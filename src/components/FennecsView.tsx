import { useState } from 'react';
import { ALGERIAN_STARS } from '../data/algeriaClubs';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { MatchItem } from '../types/sports';
import { ClubBadge } from './ClubBadge';

interface FennecsViewProps {
  lang: AppLang;
  matches: MatchItem[];
  onOpenMatch: (match: MatchItem) => void;
}

const EMBLEM_IMAGE = '/src/assets/images/algeria_fennec_emblem_1797533476374.jpg';
const STADIUM_IMAGE = '/src/assets/images/algeria_stadium_night_1797532198846.jpg';

export function FennecsView({ lang, matches, onOpenMatch }: FennecsViewProps) {
  const t = TRANSLATIONS[lang];
  const [emblemErr, setEmblemErr] = useState(false);
  const [stadiumErr, setStadiumErr] = useState(false);

  const ntMatches = matches.filter((m) => m.leagueId === 'algeria.nt');

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-6">
      {/* National Team Identity Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-4 bg-[#0B110E] relative min-h-[240px] flex items-center justify-center p-6 overflow-hidden">
            {!emblemErr ? (
              <img
                src={EMBLEM_IMAGE}
                alt={t.fennecs.emblemAlt}
                referrerPolicy="no-referrer"
                onError={() => setEmblemErr(true)}
                className="w-52 h-52 sm:w-60 sm:h-60 object-cover rounded-2xl shadow-xl"
              />
            ) : (
              <div className="w-48 h-48 rounded-2xl bg-gradient-to-br from-[#006633] to-[#D21034] flex items-center justify-center text-white font-display font-bold text-2xl">
                ALG
              </div>
            )}
          </div>

          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F1714] dark:text-white [text-wrap:balance]">
                {t.fennecs.title}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2 max-w-2xl">
                {t.fennecs.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-emerald-950/60">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.fennecs.coachLabel}
                </p>
                <p className="text-sm font-bold text-[#0F1714] dark:text-white mt-1">
                  {t.fennecs.coachName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.fennecs.homeStadium}
                </p>
                <p className="text-sm font-bold text-[#0F1714] dark:text-white mt-1">
                  {t.fennecs.homeStadiumVal}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.fennecs.fifaRank}
                </p>
                <p className="font-mono text-sm font-bold text-[#006633] dark:text-emerald-400 mt-1 tabular-nums">
                  {t.fennecs.afconTitles}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* National Team Fixtures + Night Stadium Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0F1714] dark:text-white">
            {t.fennecs.nextFixtures}
          </h3>
          {ntMatches.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              {t.states.noMatchesTitle}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-emerald-950/60">
              {ntMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMatch(m)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-emerald-950/30 rounded-xl px-2 transition-colors cursor-pointer text-start"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ClubBadge
                      name={m.home.name}
                      shortName={m.home.shortName}
                      logo={m.home.logo}
                      size="sm"
                    />
                    <span className="font-bold text-[#0F1714] dark:text-white truncate">
                      {lang === 'ar' ? m.home.nameAr : m.home.name}
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums px-2.5 py-0.5 rounded bg-slate-100 dark:bg-[#0B110E] text-[#0F1714] dark:text-white">
                      {m.status === 'scheduled'
                        ? m.kickoffTime
                        : `${m.home.score ?? 0} - ${m.away.score ?? 0}`}
                    </span>
                    <span className="font-bold text-[#0F1714] dark:text-white truncate">
                      {lang === 'ar' ? m.away.nameAr : m.away.name}
                    </span>
                    <ClubBadge
                      name={m.away.name}
                      shortName={m.away.shortName}
                      logo={m.away.logo}
                      size="sm"
                    />
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0 hidden sm:inline">
                    {lang === 'ar' && m.venueAr ? m.venueAr : m.venue}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-[#0B110E] overflow-hidden relative min-h-[200px]">
          {!stadiumErr && (
            <img
              src={STADIUM_IMAGE}
              alt={t.fennecs.stadiumAlt}
              referrerPolicy="no-referrer"
              onError={() => setStadiumErr(true)}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute bottom-4 inset-x-4 text-white">
            <p className="text-sm font-bold">{t.fennecs.homeStadiumVal}</p>
            <p className="text-xs text-white/80">{t.fennecs.stadiumAlt}</p>
          </div>
        </div>
      </div>

      {/* Algerian International Stars Grid */}
      <div className="rounded-2xl border border-slate-200 dark:border-emerald-950/70 bg-white dark:bg-[#121B16] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0F1714] dark:text-white">
          {t.fennecs.squadTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ALGERIAN_STARS.map((player) => (
            <div
              key={player.name}
              className="rounded-xl border border-slate-200/80 dark:border-emerald-950/60 bg-slate-50/60 dark:bg-[#0B110E] p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-bold text-sm text-[#0F1714] dark:text-white truncate">
                  {lang === 'ar' ? player.nameAr : player.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {lang === 'ar' ? player.positionAr : player.positionEn}
                </p>
                <p className="text-xs font-semibold text-[#006633] dark:text-emerald-400 mt-1 truncate">
                  {lang === 'ar' ? player.clubAr : player.club}
                </p>
              </div>
              <span className="font-mono text-xl font-bold tabular-nums text-slate-300 dark:text-emerald-900 shrink-0">
                {player.number}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
