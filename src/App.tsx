import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppDownloadBox } from './components/AppDownloadBox';
import { FavoritesView } from './components/FavoritesView';
import { FennecsView } from './components/FennecsView';
import { HeroSection } from './components/HeroSection';
import { MatchDetailModal } from './components/MatchDetailModal';
import { MatchList } from './components/MatchList';
import { MobileTabBar } from './components/MobileTabBar';
import { StandingsView } from './components/StandingsView';
import type { ActiveTab } from './components/TopBar';
import { TopBar } from './components/TopBar';
import type { AppLang } from './i18n/translations';
import { TRANSLATIONS } from './i18n/translations';
import type { LeagueId, MatchesResponse, MatchItem } from './types/sports';

function getAlgiersTodayIso(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Algiers' });
}

function addDaysIso(baseIso: string, delta: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export default function App() {
  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem('algeria_sports_lang');
      if (saved === 'ar' || saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore
    }
    return 'ar';
  });

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('algeria_sports_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('matches');
  const todayIso = useMemo(() => getAlgiersTodayIso(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyLive, setOnlyLive] = useState(false);

  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<MatchItem | null>(null);

  const [favoriteTeamIds, setFavoriteTeamIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('algeria_sports_favorites');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return ['MC Alger', 'Algeria'];
  });

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try {
      localStorage.setItem('algeria_sports_lang', lang);
    } catch {
      // ignore
    }
  }, [lang, t.dir]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('algeria_sports_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem('algeria_sports_favorites', JSON.stringify(favoriteTeamIds));
    } catch {
      // ignore
    }
  }, [favoriteTeamIds]);

  const fetchMatches = useCallback(async (dateIso: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/matches?date=${encodeURIComponent(dateIso)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as MatchesResponse;
      setMatches(json.matches || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMatches(selectedDate);
  }, [selectedDate, fetchMatches]);

  useEffect(() => {
    if (selectedDate !== todayIso) return;
    const interval = setInterval(() => {
      fetchMatches(selectedDate);
    }, 60_000);
    return () => clearInterval(interval);
  }, [selectedDate, todayIso, fetchMatches]);

  const dateOptions = useMemo(() => {
    const locale = lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-GB';
    return [-2, -1, 0, 1, 2].map((offset) => {
      const iso = addDaysIso(todayIso, offset);
      const [y, m, d] = iso.split('-').map(Number);
      const dateObj = new Date(Date.UTC(y, m - 1, d));
      const dayShort = dateObj.toLocaleDateString(locale, {
        weekday: 'short',
        timeZone: 'UTC',
      });
      const dayNum = dateObj.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        timeZone: 'UTC',
      });
      const specialLabel =
        offset === -1
          ? t.filters.yesterday
          : offset === 0
          ? t.filters.today
          : offset === 1
          ? t.filters.tomorrow
          : undefined;
      return { iso, dayShort, dayNum, specialLabel };
    });
  }, [todayIso, lang, t.filters]);

  const toggleFavorite = useCallback((teamName: string) => {
    setFavoriteTeamIds((prev) =>
      prev.includes(teamName)
        ? prev.filter((item) => item !== teamName)
        : [...prev, teamName]
    );
  }, []);

  const handleLiveCta = useCallback(() => {
    setActiveTab('matches');
    setOnlyLive((prev) => (activeTab === 'matches' ? !prev : true));
  }, [activeTab]);

  const liveCount = useMemo(
    () => matches.filter((m) => m.status === 'live').length,
    [matches]
  );

  const dzCount = useMemo(
    () => matches.filter((m) => m.leagueId === 'dz.1' || m.leagueId === 'algeria.nt').length,
    [matches]
  );

  return (
    <div id="top" className="min-h-screen flex flex-col pb-20 md:pb-6">
      <TopBar
        lang={lang}
        activeTab={activeTab}
        onlyLive={onlyLive}
        onSelectTab={setActiveTab}
        onToggleLiveCta={handleLiveCta}
      />

      <main className="flex-1">
        {activeTab === 'matches' && (
          <>
            <HeroSection
              lang={lang}
              isDark={isDark}
              totalMatches={matches.length}
              liveCount={liveCount}
              dzCount={dzCount}
              favoritesCount={favoriteTeamIds.length}
              onChangeLang={setLang}
              onToggleTheme={() => setIsDark((d) => !d)}
            />
            <AppDownloadBox lang={lang} />
            <MatchList
              lang={lang}
              selectedDate={selectedDate}
              dateOptions={dateOptions}
              selectedLeague={selectedLeague}
              searchQuery={searchQuery}
              onlyLive={onlyLive}
              loading={loading}
              error={error}
              matches={matches}
              favoriteTeamIds={favoriteTeamIds}
              onSelectDate={setSelectedDate}
              onSelectLeague={setSelectedLeague}
              onChangeSearch={setSearchQuery}
              onToggleOnlyLive={() => setOnlyLive((v) => !v)}
              onRefresh={() => fetchMatches(selectedDate)}
              onToggleFavorite={toggleFavorite}
              onOpenMatch={setSelectedMatch}
              onResetFilters={() => {
                setSelectedLeague('all');
                setSearchQuery('');
                setOnlyLive(false);
                setSelectedDate(todayIso);
              }}
            />
          </>
        )}

        {activeTab === 'standings' && <StandingsView lang={lang} />}

        {activeTab === 'fennecs' && (
          <FennecsView
            lang={lang}
            matches={matches}
            onOpenMatch={setSelectedMatch}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            lang={lang}
            favoriteTeamIds={favoriteTeamIds}
            matches={matches}
            onToggleFavorite={toggleFavorite}
            onOpenMatch={setSelectedMatch}
            onBrowseMatches={() => setActiveTab('matches')}
          />
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-8 pb-6 border-t border-slate-200/80 dark:border-emerald-950/60 mt-10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>{t.footer.tagline}</span>
        <span>{t.footer.rights}</span>
      </footer>

      <MobileTabBar lang={lang} activeTab={activeTab} onSelectTab={setActiveTab} />

      <MatchDetailModal
        lang={lang}
        match={selectedMatch}
        favoriteTeamIds={favoriteTeamIds}
        onClose={() => setSelectedMatch(null)}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  );
}
