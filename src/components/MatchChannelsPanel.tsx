import { useState } from 'react';
import { Check, Copy, ExternalLink, Lock, Radio, Satellite, Tv } from 'lucide-react';
import type { AppLang } from '../i18n/translations';
import type { MatchItem } from '../types/sports';
import { getBroadcastChannel, getMatchGlobalChannels, type MatchBroadcastChannel } from '../utils/broadcastGuide';

interface MatchChannelsPanelProps {
  lang: AppLang;
  match: MatchItem;
}

type ChannelFilter = 'all' | 'free' | 'arab' | 'global';

export function MatchChannelsPanel({ lang, match }: MatchChannelsPanelProps) {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<ChannelFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const channels = getMatchGlobalChannels(match);
  const directBroadcast = getBroadcastChannel(match, lang);

  const filtered = channels.filter((ch) => {
    if (filter === 'free') return ch.isFree;
    if (filter === 'arab') return ch.regionGroup === 'arab';
    if (filter === 'global') return ch.regionGroup !== 'arab';
    return true;
  });

  const handleCopy = (ch: MatchBroadcastChannel) => {
    const parts = [
      isAr ? ch.nameAr : ch.name,
      ch.satellite,
      ch.frequency ? `${ch.frequency} ${ch.polarization || ''} ${ch.symbolRate || ''}`.trim() : '',
      ch.fec || '',
      ch.altSatellite || '',
    ].filter(Boolean);
    const text = parts.join(' | ');
    navigator.clipboard?.writeText(text).catch(() => {
      // ignore clipboard errors
    });
    setCopiedId(ch.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === ch.id ? null : prev)), 1600);
  };

  return (
    <div className="space-y-3.5">
      {/* Header Summary */}
      <div className="rounded-2xl border border-indigo-400/25 bg-gradient-to-r from-[#0C1430] via-[#111A3D] to-[#0A1026] text-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="inline-flex items-center gap-1.5 text-sky-300 text-xs font-extrabold">
            <Satellite className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? 'كل القنوات العالمية الناقلة والأقمار والترددات'
                : lang === 'fr'
                ? 'Chaînes mondiales, satellites et fréquences'
                : 'Global Broadcasters, Satellites & Frequencies'}
            </span>
          </div>
          {directBroadcast && (
            <p className="text-xs text-slate-200/90 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="truncate">
                {isAr ? `الناقل المسجّل: ${directBroadcast}` : `Listed feed: ${directBroadcast}`}
              </span>
            </p>
          )}
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold font-mono tabular-nums shrink-0">
          {channels.length} {isAr ? 'قناة' : 'ch'}
        </span>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'all', ar: 'الكل', fr: 'Toutes', en: 'All' },
            { id: 'free', ar: 'مفتوحة مجاناً', fr: 'Gratuites', en: 'Free / FTA' },
            { id: 'arab', ar: 'عربية والجزائر', fr: 'Arabes / DZ', en: 'Arab / DZ' },
            { id: 'global', ar: 'أوروبية وعالمية', fr: 'Europe / Monde', en: 'Europe & World' },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white dark:bg-sky-400 dark:text-[#070D19]'
                  : 'bg-[#F1F5FB] dark:bg-[#0D1530] text-[#526277] dark:text-[#CBD5E1] border border-slate-200/75 dark:border-white/[0.08] hover:bg-slate-200/70 dark:hover:bg-white/[0.08]'
              }`}
            >
              {isAr ? tab.ar : lang === 'fr' ? tab.fr : tab.en}
            </button>
          );
        })}
      </div>

      {/* Channels List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.07] bg-[#F8FAFC] dark:bg-[#0A1026] p-6 text-center text-xs text-[#526277] dark:text-[#94A3B8]">
          {isAr ? 'لا توجد قنوات ضمن هذا الفلتر لهذه البطولة.' : 'No channels match this filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filtered.map((ch) => {
            const hasFreq = Boolean(ch.frequency);
            const regionLabel = isAr ? ch.regionAr : lang === 'fr' ? ch.regionFr : ch.regionEn;
            const isCopied = copiedId === ch.id;
            return (
              <div
                key={ch.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0B1228] p-3.5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          ch.isFree
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                            : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25'
                        }`}
                      >
                        <Tv className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-[13px] font-extrabold text-[#0A1628] dark:text-white truncate">
                          {isAr ? ch.nameAr : ch.name}
                        </p>
                        <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] truncate">
                          {regionLabel}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-black shrink-0 inline-flex items-center gap-1 ${
                        ch.isFree
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {!ch.isFree && <Lock className="w-2.5 h-2.5" />}
                      {ch.isFree
                        ? isAr
                          ? 'مفتوحة'
                          : 'FTA'
                        : isAr
                        ? 'مشفرة'
                        : 'Paid'}
                    </span>
                  </div>

                  {/* Satellite & Frequency Box */}
                  <div className="rounded-xl bg-[#F3F6FB] dark:bg-[#060B1B] border border-slate-200/70 dark:border-white/[0.06] px-3 py-2 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#526277] dark:text-[#94A3B8] font-semibold">
                        {isAr ? 'القمر:' : 'Satellite:'}
                      </span>
                      <span className="font-bold text-[#0A1628] dark:text-sky-300 text-end" dir="ltr">
                        {ch.satellite}
                      </span>
                    </div>

                    {hasFreq && (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#526277] dark:text-[#94A3B8] font-semibold">
                          {isAr ? 'التردد:' : 'Frequency:'}
                        </span>
                        <span
                          className="font-mono font-bold tabular-nums text-[#0A1628] dark:text-white text-end"
                          dir="ltr"
                        >
                          {ch.frequency} {ch.polarization} · {ch.symbolRate}
                          {ch.fec ? ` (${ch.fec})` : ''}
                        </span>
                      </div>
                    )}

                    {ch.altSatellite && (
                      <div className="pt-1 border-t border-slate-200/60 dark:border-white/[0.05] flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="text-[#526277] dark:text-[#94A3B8]">
                          {isAr ? 'قمر بديل:' : 'Alt:'}
                        </span>
                        <span className="font-mono text-[#526277] dark:text-slate-300 truncate" dir="ltr">
                          {ch.altSatellite}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(ch)}
                    className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] dark:bg-white/[0.07] dark:hover:bg-white/[0.12] text-[#1D4ED8] dark:text-sky-300 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>
                      {isCopied
                        ? isAr
                          ? 'تم النسخ'
                          : 'Copied'
                        : isAr
                        ? 'نسخ التردد'
                        : 'Copy'}
                    </span>
                  </button>
                  {ch.watchUrl && (
                    <a
                      href={ch.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[32px] px-2.5 rounded-lg bg-[#1D4ED8] hover:bg-blue-600 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 shrink-0 transition-colors"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{isAr ? 'رسمي' : 'Official'}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[10.5px] text-[#526277] dark:text-[#94A3B8] text-center leading-relaxed">
        {isAr
          ? 'الترددات المعروضة هي الترددات المرجعية المعتادة لأبرز القنوات الناقلة لكل بطولة — قد تتغير بعض القنوات حسب حقوق البث في كل دولة.'
          : 'Frequencies shown are standard reference transponders for each competition’s official broadcasters.'}
      </p>
    </div>
  );
}
