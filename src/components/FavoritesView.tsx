import { useState } from 'react';
import { Bell, CheckCircle2, Star, Volume2 } from 'lucide-react';
import { QUICK_PICK_CLUBS } from '../data/algeriaClubs';
import type { AppLang } from '../i18n/translations';
import { TRANSLATIONS } from '../i18n/translations';
import type { MatchItem } from '../types/sports';
import {
  getNotificationDiagnostics,
  playAlertChime,
  requestBrowserNotificationPermission,
  sendBrowserGoalNotification,
  unlockAlertAudio,
  type GoalAlertPrefs,
} from '../utils/goalAlerts';
import { ClubBadge } from './ClubBadge';
import type { EntityDetailPayload } from './EntityDetailModal';

interface FavoritesViewProps {
  lang: AppLang;
  favoriteTeamIds: string[];
  matches: MatchItem[];
  alertPrefs: GoalAlertPrefs;
  onUpdateAlertPrefs: (next: GoalAlertPrefs) => void;
  onPreviewGoalAlert: () => void;
  onToggleFavorite: (teamName: string) => void;
  onOpenMatch: (match: MatchItem) => void;
  onBrowseMatches: () => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

export function FavoritesView({
  lang,
  favoriteTeamIds,
  matches,
  alertPrefs,
  onUpdateAlertPrefs,
  onPreviewGoalAlert,
  onToggleFavorite,
  onOpenMatch,
  onBrowseMatches,
  onSelectEntity,
}: FavoritesViewProps) {
  const t = TRANSLATIONS[lang];
  const isAr = lang === 'ar';
  const [diag, setDiag] = useState(() => getNotificationDiagnostics());
  const [testStatus, setTestStatus] = useState<string | null>(null);

  const handleActivateAndTest = async () => {
    unlockAlertAudio();
    const res = await requestBrowserNotificationPermission();
    const updated = getNotificationDiagnostics();
    setDiag(updated);
    playAlertChime('goal');
    onPreviewGoalAlert();

    if (res === 'granted') {
      const sent = await sendBrowserGoalNotification(
        isAr ? 'هدف مباشر · اختبار ALGERIA SPORTS ⚽' : 'LIVE GOAL · ALGERIA SPORTS Test ⚽',
        isAr
          ? 'تم تفعيل إشعارات الأهداف على هاتفك بنجاح!'
          : 'Goal notifications are now working on your phone!',
        'algeria-sports-test'
      );
      setTestStatus(
        sent
          ? isAr
            ? '✓ تم إرسال إشعار تجريبي إلى هاتفك بنجاح'
            : '✓ Test notification sent to your device'
          : isAr
          ? 'تنبيهات الصوت واللافتة تعمل داخل التطبيق، لكن المتصفح منع الإشعار الخارجي (افتح الرابط المنشور مباشرة في Chrome).'
          : 'In-app sound/banner work, but the browser blocked the system notification (open the published link directly in Chrome).'
      );
    } else if (res === 'denied') {
      setTestStatus(
        isAr
          ? 'الإشعارات محظورة من إعدادات المتصفح — اضغط على أيقونة القفل بجانب الرابط واختر «السماح بالإشعارات».'
          : 'Notifications are blocked in browser site settings — tap the lock icon beside the URL and allow Notifications.'
      );
    } else if (updated.needsIOSInstall) {
      setTestStatus(
        isAr
          ? 'على آيفون: يجب أولاً الضغط على زر المشاركة في Safari ثم «إضافة إلى الشاشة الرئيسية»، وبعدها افتح التطبيق من الشاشة الرئيسية وفعّل الإشعارات.'
          : 'On iPhone: first tap Share in Safari → Add to Home Screen, then open the installed app to enable notifications.'
      );
    }
  };

  const favMatches = matches.filter(
    (m) =>
      favoriteTeamIds.includes(m.home.name) || favoriteTeamIds.includes(m.away.name)
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* Goal Alerts Preferences */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400" />
              {t.favorites.alertsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-[#526277] dark:text-[#94A3B8] mt-1">
              {t.favorites.alertsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleActivateAndTest()}
            className="min-h-[42px] px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-600 dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-[#070D19] text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0 self-start sm:self-auto inline-flex items-center gap-1.5"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>
              {diag.permission === 'granted'
                ? isAr
                  ? 'تجربة إشعار الهاتف الآن'
                  : 'Send Test Phone Alert'
                : isAr
                ? 'تفعيل وتجربة إشعارات الهاتف'
                : 'Enable & Test Phone Alerts'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-black/[0.05] dark:border-white/[0.06]">
          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, enabled: !alertPrefs.enabled })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.enabled
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] dark:bg-sky-400 dark:border-sky-500 dark:text-[#070D19]'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            {t.favorites.alertsEnabled}
          </button>

          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, sound: !alertPrefs.sound })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.sound
                ? 'bg-blue-50 dark:bg-blue-950/45 text-[#1D4ED8] dark:text-sky-300 border-[#1D4ED8]/40 dark:border-blue-600/60'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            {t.favorites.alertsSound}
          </button>

          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, kickoff: !alertPrefs.kickoff })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.kickoff
                ? 'bg-blue-50 dark:bg-blue-950/45 text-[#1D4ED8] dark:text-sky-300 border-[#1D4ED8]/40 dark:border-blue-600/60'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            {t.favorites.alertsKickoffToggle}
          </button>

          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, lineups: !alertPrefs.lineups })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.lineups
                ? 'bg-blue-50 dark:bg-blue-950/45 text-[#1D4ED8] dark:text-sky-300 border-[#1D4ED8]/40 dark:border-blue-600/60'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            {t.favorites.alertsLineupToggle}
          </button>

          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, allGoals: !alertPrefs.allGoals })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.allGoals
                ? 'bg-blue-50 dark:bg-blue-950/45 text-[#1D4ED8] dark:text-sky-300 border-[#1D4ED8]/40 dark:border-blue-600/60'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            {isAr
              ? 'جميع الأهداف المباشرة'
              : lang === 'fr'
              ? 'Tous les buts en direct'
              : 'All Live Goals'}
          </button>

          <button
            type="button"
            onClick={() => onUpdateAlertPrefs({ ...alertPrefs, fullTime: !alertPrefs.fullTime })}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
              alertPrefs.fullTime
                ? 'bg-blue-50 dark:bg-blue-950/45 text-[#1D4ED8] dark:text-sky-300 border-[#1D4ED8]/40 dark:border-blue-600/60'
                : 'bg-[#F3F5F9] dark:bg-[#070D19] text-[#526277] dark:text-[#CBD5E1] border-slate-200/75 dark:border-white/[0.07]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            {isAr
              ? 'نهاية المباريات'
              : lang === 'fr'
              ? 'Fin des matchs'
              : 'Full-Time Alerts'}
          </button>
        </div>

        {/* Live Status & Phone Troubleshooting Feedback */}
        <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] border border-slate-200/75 dark:border-white/[0.06] px-3.5 py-2.5 text-[11.5px] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
              {diag.permission === 'granted' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" />
              ) : (
                <Bell className="w-3.5 h-3.5 text-blue-600" />
              )}
              <span>
                {t.favorites.alertsBrowser}:{' '}
                {diag.permission === 'granted'
                  ? isAr
                    ? 'مفعّلة على هاتفك ✓'
                    : 'Active ✓'
                  : diag.permission === 'denied'
                  ? isAr
                    ? 'محظورة من المتصفح'
                    : 'Blocked'
                  : diag.needsIOSInstall
                  ? isAr
                    ? 'ثبّت التطبيق على الآيفون أولاً'
                    : 'Install to Home Screen on iOS'
                  : isAr
                  ? 'غير مفعّلة بعد — اضغط الزر بالأعلى'
                  : 'Not enabled yet'}
              </span>
            </span>
          </div>

          {testStatus && (
            <p
              className={`font-semibold leading-relaxed ${
                testStatus.startsWith('✓')
                  ? 'text-[#1D4ED8] dark:text-sky-400'
                  : 'text-sky-600 dark:text-sky-400'
              }`}
            >
              {testStatus}
            </p>
          )}

          {diag.isInIframe && (
            <p className="text-sky-600 dark:text-sky-400 leading-relaxed">
              {isAr
                ? 'تنبيه: المتصفحات تمنع إشعارات الهاتف داخل نافذة المعاينة. افتح الرابط العام المنشور مباشرة في Chrome أو Safari لتصل الإشعارات لشريط هاتفك.'
                : 'Note: Browsers block phone notifications inside embedded previews. Open the published app directly in Chrome or Safari.'}
            </p>
          )}
        </div>
      </div>

      {/* Header + Quick Pick Clubs */}
      <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0A1628] dark:text-white">
            {t.favorites.title}
          </h2>
          <p className="text-sm text-[#526277] dark:text-[#94A3B8] mt-1">
            {t.favorites.subtitle}
          </p>
        </div>

        <div className="pt-3 border-t border-black/[0.05] dark:border-white/[0.06] space-y-3">
          <p className="text-xs font-bold text-[#526277] dark:text-[#94A3B8]">
            {t.favorites.quickPick}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {QUICK_PICK_CLUBS.map((club) => {
              const followed = favoriteTeamIds.includes(club.name);
              return (
                <div
                  key={club.id}
                  className={`min-h-[48px] px-2.5 py-2 rounded-xl border flex items-center justify-between gap-1.5 transition-colors ${
                    followed
                      ? 'border-[#1D4ED8] dark:border-[#38BDF8] bg-[#1D4ED8]/10 dark:bg-[#38BDF8]/10'
                      : 'border-slate-200/75 dark:border-white/[0.08] bg-[#F3F5F9] dark:bg-[#070D19]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      onSelectEntity?.({
                        kind: 'club',
                        name: club.name,
                        nameAr: club.nameAr,
                        shortName: club.shortName,
                        logo: club.logo,
                      })
                    }
                    className="flex items-center gap-2 min-w-0 flex-1 text-start cursor-pointer group"
                  >
                    <ClubBadge name={club.name} shortName={club.shortName} logo={club.logo} size="sm" />
                    <span className="text-xs font-bold text-[#0A1628] dark:text-white group-hover:text-[#1D4ED8] dark:group-hover:text-[#38BDF8] truncate">
                      {lang === 'ar' ? club.nameAr : club.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(club.name)}
                    aria-label={`Follow ${club.name}`}
                    className="min-h-[34px] min-w-[34px] rounded-lg flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer shrink-0"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        followed ? 'text-[#FFB300]' : 'text-slate-400 dark:text-slate-600'
                      }`}
                      fill={followed ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Matches for Favorite Clubs */}
      {favoriteTeamIds.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] p-10 text-center space-y-3">
          <p className="text-base font-bold text-[#0A1628] dark:text-white">
            {t.favorites.emptyTitle}
          </p>
          <p className="text-sm text-[#526277] dark:text-[#94A3B8] max-w-md mx-auto">
            {t.favorites.emptyDesc}
          </p>
          <button
            type="button"
            onClick={onBrowseMatches}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
          >
            {t.favorites.browseMatches}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.07] bg-white dark:bg-[#0F172A] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-black/[0.05] dark:border-white/[0.06] bg-[#F1F5FB] dark:bg-[#162238] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0A1628] dark:text-white">
              {t.favorites.matchesTitle}
            </h3>
            <span className="font-mono text-xs tabular-nums text-[#526277] dark:text-[#94A3B8]">
              {favMatches.length}
            </span>
          </div>

          {favMatches.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#526277] dark:text-[#94A3B8]">
              {t.states.noMatchesTitle}
            </p>
          ) : (
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {favMatches.map((m) => (
                <div
                  key={m.id}
                  onClick={() => onOpenMatch(m)}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F3F5F9] dark:hover:bg-[#162238] transition-colors cursor-pointer"
                >
                  <span className="hidden sm:inline text-xs font-semibold text-[#526277] dark:text-[#94A3B8] truncate max-w-[130px]">
                    {lang === 'ar' ? m.leagueNameAr : m.leagueName}
                  </span>
                  <div className="flex items-center justify-center gap-2.5 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEntity?.({
                          kind: 'club',
                          name: m.home.name,
                          nameAr: m.home.nameAr,
                          shortName: m.home.shortName,
                          logo: m.home.logo,
                          leagueId: m.leagueId,
                        });
                      }}
                      className="text-xs sm:text-sm font-bold text-[#0A1628] dark:text-white hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] truncate cursor-pointer"
                    >
                      {lang === 'ar' ? m.home.nameAr : m.home.name}
                    </button>
                    <span className="font-mono text-xs sm:text-sm font-bold tabular-nums px-2.5 py-0.5 rounded bg-[#F3F5F9] dark:bg-[#070D19] text-[#0A1628] dark:text-white shrink-0">
                      {m.status === 'scheduled'
                        ? m.kickoffTime
                        : `${m.home.score ?? 0} - ${m.away.score ?? 0}`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEntity?.({
                          kind: 'club',
                          name: m.away.name,
                          nameAr: m.away.nameAr,
                          shortName: m.away.shortName,
                          logo: m.away.logo,
                          leagueId: m.leagueId,
                        });
                      }}
                      className="text-xs sm:text-sm font-bold text-[#0A1628] dark:text-white hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] truncate cursor-pointer"
                    >
                      {lang === 'ar' ? m.away.nameAr : m.away.name}
                    </button>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#38BDF8] shrink-0">
                    {m.minuteDisplay}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
