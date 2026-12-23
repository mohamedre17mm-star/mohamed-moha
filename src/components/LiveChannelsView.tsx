import { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Globe2,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Satellite,
  Search,
  ShieldAlert,
  Tv,
  X,
} from 'lucide-react';
import studioBanner from '../assets/images/live_tv_studio_banner_1797892496005.jpg';
import type { AppLang } from '../i18n/translations';
import { matchesSearchQuery } from '../utils/searchNormalize';
import { db } from '../lib/firebase';
import {
  loadLiveStreamsWithFallback,
  type LiveStreamItem,
} from '../services/sportsClientApi';
import {
  loadWorldChannels,
  WORLD_REGIONS,
  type WorldChannel,
  type WorldRegionId,
} from '../services/worldChannelsApi';
import type { LeagueId, MatchItem } from '../types/sports';
import { getBroadcastChannel } from '../utils/broadcastGuide';
import { getVideoPlayerProps } from '../utils/videoSource';
import type { EntityDetailPayload } from './EntityDetailModal';
import { SmartVideoPlayer } from './SmartVideoPlayer';

type MainFilter =
  | 'all'
  | 'algeria'
  | 'bein'
  | 'arab'
  | 'football'
  | 'sports'
  | 'news'
  | 'world';

type LiveSourceKind = 'admin' | 'youtube_live' | 'free_hls' | 'world_hls';

interface PlayableLiveChannel extends LiveStreamItem {
  sourceKind: LiveSourceKind;
  group: 'arab' | 'football' | 'sports' | 'news' | 'world';
  badgeCode: string;
  accent: string;
  subtitleAr: string;
  subtitleEn: string;
  quality?: string;
  logo?: string;
}

interface TvDirectoryEntry {
  id: string;
  code: string;
  accent: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  isAlgeria?: boolean;
  isBein?: boolean;
  isFree: boolean;
  liveStreamId?: string;
  satellite?: string;
  frequency?: string;
  polarization?: string;
  symbolRate?: string;
  fec?: string;
  competitionsAr: string;
  competitionsEn: string;
  watchUrl: string;
  leagueIds: LeagueId[];
}

const FREE_LIVE_STREAMS: PlayableLiveChannel[] = [
  {
    id: 'free-al24-news',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://cdn.live.easybroadcast.io/abr_corp/66_al24_u4yga6h/corp/66_al24_u4yga6h_1080p/chunks.m3u8',
    title: 'AL24 News (الجزائر 24)',
    channelName: 'الجزائر · قناة عمومية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'DZ24',
    accent: 'from-sky-600 via-green-800 to-red-900',
    subtitleAr: 'بث مباشر رسمي من الجزائر · 1080p HD',
    subtitleEn: 'Official Live from Algeria · 1080p HD',
    quality: '1080p',
  },
  {
    id: 'free-bein-xtra-es',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8',
    title: 'beIN SPORTS XTRA',
    channelName: 'beIN المجانية الرسمية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'beIN',
    accent: 'from-purple-600 via-fuchsia-800 to-slate-950',
    subtitleAr: 'قناة beIN المجانية الرسمية (FAST)',
    subtitleEn: 'Official Free beIN SPORTS XTRA (ES)',
    quality: 'HD',
  },
  {
    id: 'free-ktv-sport-plus',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://kwtsplta.cdn.mangomolo.com/spl/smil:spl.stream.smil/chunklist.m3u8',
    title: 'الكويت الرياضية بلس',
    channelName: 'KTV Sport Plus HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'KTV+',
    accent: 'from-sky-500 via-teal-700 to-slate-900',
    subtitleAr: 'قناة رياضية عربية مفتوحة · مباشر',
    subtitleEn: 'Arab Free-to-Air Sports',
    quality: 'HD',
  },
  {
    id: 'free-oman-sports',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8',
    title: 'عُمان الرياضية',
    channelName: 'Oman Sports TV HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'OMAN',
    accent: 'from-rose-600 via-red-700 to-sky-950',
    subtitleAr: 'قناة رياضية عربية مفتوحة · مباشر',
    subtitleEn: 'Arab Free-to-Air Sports',
    quality: 'HD',
  },
  {
    id: 'free-iraqia-sport',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8',
    title: 'العراقية الرياضية',
    channelName: 'Al Iraqia Sport HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'IQ1',
    accent: 'from-green-600 via-sky-800 to-zinc-950',
    subtitleAr: 'قناة رياضية عربية مفتوحة · مباشر',
    subtitleEn: 'Arab Free-to-Air Sports',
    quality: 'HD',
  },
  {
    id: 'free-bahrain-sports-1',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8',
    title: 'البحرين الرياضية 1',
    channelName: 'Bahrain Sports 1 HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'BH1',
    accent: 'from-red-600 via-rose-800 to-slate-950',
    subtitleAr: 'قناة رياضية عربية مفتوحة · مباشر',
    subtitleEn: 'Arab Free-to-Air Sports',
    quality: 'HD',
  },
  {
    id: 'free-bahrain-sports-2',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8',
    title: 'البحرين الرياضية 2',
    channelName: 'Bahrain Sports 2 HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'BH2',
    accent: 'from-orange-500 via-red-700 to-slate-950',
    subtitleAr: 'قناة رياضية عربية مفتوحة · مباشر',
    subtitleEn: 'Arab Free-to-Air Sports',
    quality: 'HD',
  },
  {
    id: 'free-watania-1',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://sw1.tanitweb.net/TunisiaTV/_definst_/watania1/chunklist.m3u8',
    title: 'الوطنية التونسية 1',
    channelName: 'El Watania 1 HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'TN1',
    accent: 'from-red-600 via-rose-700 to-zinc-950',
    subtitleAr: 'تونس · قناة عمومية مفتوحة',
    subtitleEn: 'Tunisia Public TV · Free',
    quality: 'HD',
  },
  {
    id: 'free-watania-2',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://sw1.tanitweb.net/TunisiaTV/_definst_/watania2/playlist.m3u8?DVR',
    title: 'الوطنية التونسية 2',
    channelName: 'El Watania 2 HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'TN2',
    accent: 'from-rose-700 via-red-900 to-black',
    subtitleAr: 'تونس · قناة عمومية مفتوحة',
    subtitleEn: 'Tunisia Public TV · Free',
    quality: 'HD',
  },
  {
    id: 'free-sharjah-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://live.kwikmotion.com/smc1live/smc1tv.smil/playlist.m3u8',
    title: 'قناة الشارقة TV',
    channelName: 'Sharjah TV HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'SHJ',
    accent: 'from-cyan-600 via-teal-800 to-slate-950',
    subtitleAr: 'الإمارات · قناة مفتوحة مجانية',
    subtitleEn: 'UAE Free-to-Air TV',
    quality: 'HD',
  },
  {
    id: 'free-ktv-1',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://kwtktv1ta.cdn.mangomolo.com/ktv1/smil:ktv1.stream.smil/chunklist.m3u8',
    title: 'الكويت 1 (KTV 1)',
    channelName: 'Kuwait TV 1 HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'arab',
    badgeCode: 'KTV1',
    accent: 'from-sky-600 via-green-900 to-black',
    subtitleAr: 'الكويت · قناة عمومية مفتوحة',
    subtitleEn: 'Kuwait Public TV · Free',
    quality: 'HD',
  },
  {
    id: 'free-rmtv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/master.m3u8',
    title: 'Real Madrid TV HD',
    channelName: 'ريال مدريد · رسمية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'RMTV',
    accent: 'from-sky-400 via-yellow-600 to-slate-900',
    subtitleAr: 'قناة ريال مدريد الرسمية المجانية',
    subtitleEn: 'Official Free Real Madrid Channel',
    quality: '1080p',
  },
  {
    id: 'free-inter-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://d3k8wzt41aflvx.cloudfront.net/INTERTV/Live.m3u8',
    title: 'Inter TV HD',
    channelName: 'إنتر ميلان · رسمية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'INT',
    accent: 'from-blue-600 via-indigo-800 to-black',
    subtitleAr: 'قناة إنتر ميلان الإيطالي الرسمية',
    subtitleEn: 'Official Inter Milan Channel',
    quality: '1080p',
  },
  {
    id: 'free-cbs-golazo',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://dai.google.com/linear/hls/event/7f3Wv6f7QEKfQna22jHqLQ/master.m3u8',
    title: 'CBS Sports Golazo',
    channelName: 'كرة قدم 24/7 · مباشر',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'GOL',
    accent: 'from-sky-500 via-sky-700 to-slate-950',
    subtitleAr: 'شبكة كرة قدم عالمية مجانية 24/7',
    subtitleEn: '24/7 Free Global Football Network',
    quality: 'HD',
  },
  {
    id: 'free-fifa-plus',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://95cedebd.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/Vml6aW9fRklGQVBsdXNFbmdsaXNoX0hMUw/playlist.m3u8',
    title: 'FIFA+ Live HD',
    channelName: 'FIFA+ الرسمية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'F+',
    accent: 'from-sky-500 via-blue-700 to-indigo-900',
    subtitleAr: 'بث مباشر مجاني رسمي · FIFA',
    subtitleEn: 'Official Free Live · FIFA',
    quality: '1080p',
  },
  {
    id: 'free-fifa-plus-fr',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://37b4c228.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/playlist.m3u8',
    title: 'FIFA+ Français',
    channelName: 'FIFA+ FR Official',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'F+FR',
    accent: 'from-indigo-500 via-blue-700 to-slate-950',
    subtitleAr: 'بث مباشر مجاني · بالفرنسية',
    subtitleEn: 'Official Free Live · French',
    quality: 'HD',
  },
  {
    id: 'free-fifa-plus-es',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://d63fabad.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWVzX0ZJRkFQbHVzU3BhbmlzaF9ITFM/playlist.m3u8',
    title: 'FIFA+ Español',
    channelName: 'FIFA+ ES Official',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'F+ES',
    accent: 'from-rose-500 via-sky-600 to-slate-900',
    subtitleAr: 'بث مباشر مجاني · بالإسبانية',
    subtitleEn: 'Official Free Live · Spanish',
    quality: 'HD',
  },
  {
    id: 'free-fifa-plus-it',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://5d95f7d7.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWl0X0ZJRkFQbHVzSXRhbGlhbl9ITFM/playlist.m3u8',
    title: 'FIFA+ Italia',
    channelName: 'FIFA+ IT Official',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'F+IT',
    accent: 'from-sky-500 via-sky-700 to-rose-900',
    subtitleAr: 'بث مباشر مجاني · بالإيطالية',
    subtitleEn: 'Official Free Live · Italian',
    quality: 'HD',
  },
  {
    id: 'free-fifa-plus-women',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://cffda8ff.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/U2Ftc3VuZy1nYl9GSUZBUGx1c3dvbWVuX0hMUw/playlist.m3u8',
    title: 'FIFA+ Women',
    channelName: 'كرة قدم نسائية · FIFA',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'football',
    badgeCode: 'F+W',
    accent: 'from-fuchsia-600 via-purple-800 to-slate-950',
    subtitleAr: 'مباريات الكرة النسائية مجاناً',
    subtitleEn: 'Official Free Women Football',
    quality: 'HD',
  },
  {
    id: 'free-redbull-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
    title: 'Red Bull TV HD',
    channelName: 'Red Bull Sports Live',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'RB',
    accent: 'from-blue-700 via-indigo-900 to-rose-900',
    subtitleAr: 'رياضات عالمية مباشرة · مجاني',
    subtitleEn: 'Global Action Sports · Free',
    quality: '1080p',
  },
  {
    id: 'free-rally-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://rally-tv-live.akamaized.net/hls/live/2117704/RallyTV-Pri/master.m3u8',
    title: 'Rally TV HD',
    channelName: 'سباقات الرالي · مباشر',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'WRC',
    accent: 'from-orange-500 via-sky-700 to-zinc-950',
    subtitleAr: 'بث مباشر لسباقات الرالي العالمية',
    subtitleEn: 'Live World Rally Channel',
    quality: '1080p',
  },
  {
    id: 'free-tennis-channel',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://cdn-ue1-prod.tsv2.amagi.tv/linear/amg01444-tennischannelth-tennischannelnl-samsungnl/playlist.m3u8',
    title: 'Tennis Channel HD',
    channelName: 'التنس العالمي · مباشر',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'TEN',
    accent: 'from-lime-500 via-sky-700 to-slate-900',
    subtitleAr: 'منافسات وملخصات التنس مباشرة',
    subtitleEn: 'Live Tennis Coverage · Free',
    quality: '1080p',
  },
  {
    id: 'free-fuel-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://amg01074-fueltv-fueltvemeaen-rakuten-b6j62.amagi.tv/hls/amagi_hls_data_rakutenAA-fueltvemeaen/CDN/master.m3u8',
    title: 'FUEL TV HD',
    channelName: 'رياضات الأكشن والحركة',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'FUEL',
    accent: 'from-zinc-700 via-neutral-900 to-rose-900',
    subtitleAr: 'بث مجاني على مدار الساعة',
    subtitleEn: '24/7 Free Action Sports',
    quality: '1080p',
  },
  {
    id: 'free-espn-ocho',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://d3b6q2ou5kp8ke.cloudfront.net/ESPNTheOcho.m3u8',
    title: 'ESPN The Ocho',
    channelName: 'رياضات متنوعة · ESPN',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'ESPN',
    accent: 'from-red-600 via-rose-800 to-zinc-950',
    subtitleAr: 'قناة مجانية رسمية لرياضات ممتعة 24/7',
    subtitleEn: 'Free 24/7 Niche Sports',
    quality: 'HD',
  },
  {
    id: 'free-glory-kb',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl:
      'https://6f972d29.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWV1X0dsb3J5S2lja2JveGluZ19ITFM/playlist.m3u8',
    title: 'Glory Kickboxing',
    channelName: 'كيك بوكسينغ · مباشر',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'GLR',
    accent: 'from-red-700 via-zinc-900 to-black',
    subtitleAr: 'نزالات كيك بوكسينغ عالمية مجاناً',
    subtitleEn: 'Free Kickboxing Channel',
    quality: 'HD',
  },
  {
    id: 'free-mma-tv',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://streams2.sofast.tv/vglive-sk-462904/playlist.m3u8',
    title: 'MMA-TV HD',
    channelName: 'فنون قتالية مختلطة',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'MMA',
    accent: 'from-rose-700 via-slate-900 to-black',
    subtitleAr: 'رياضات قتالية مباشرة مجاناً',
    subtitleEn: 'Free Combat Sports Network',
    quality: '1080p',
  },
  {
    id: 'free-unbeaten',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://d1t5afz6qed3xk.cloudfront.net/Unbeaten.m3u8',
    title: 'Unbeaten Sports',
    channelName: 'تحليل وتقارير رياضية',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'sports',
    badgeCode: 'UNB',
    accent: 'from-sky-600 via-orange-800 to-slate-950',
    subtitleAr: 'وثائقيات وتقارير رياضية 24/7',
    subtitleEn: '24/7 Sports Stories & Live',
    quality: '1080p',
  },
  {
    id: 'free-aljazeera-ar',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://live-hls-web-aja.getaj.net/AJA/index.m3u8',
    title: 'الجزيرة الإخبارية',
    channelName: 'Al Jazeera Arabic HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'news',
    badgeCode: 'AJA',
    accent: 'from-sky-500 via-orange-700 to-slate-950',
    subtitleAr: 'بث مباشر مفتوح · عربي',
    subtitleEn: 'Free Live Arabic News',
    quality: 'HD',
  },
  {
    id: 'free-aljazeera-mubasher',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://live-hls-web-ajm.getaj.net/AJM/index.m3u8',
    title: 'الجزيرة مباشر',
    channelName: 'Al Jazeera Mubasher',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'news',
    badgeCode: 'AJM',
    accent: 'from-sky-500 via-blue-800 to-slate-950',
    subtitleAr: 'تغطية مباشرة للأحداث الكبرى',
    subtitleEn: 'Live Events Arabic Feed',
    quality: 'HD',
  },
  {
    id: 'free-skynews-ar',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://stream.skynewsarabia.com/hls/sna.m3u8',
    title: 'سكاي نيوز عربية',
    channelName: 'Sky News Arabia HD',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'news',
    badgeCode: 'SNA',
    accent: 'from-red-600 via-rose-800 to-slate-950',
    subtitleAr: 'أخبار عربية وعالمية مباشرة',
    subtitleEn: 'Free Live Arabic News',
    quality: 'HD',
  },
  {
    id: 'free-france24-ar',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://static.france24.com/live/F24_AR_LO_HLS/live_web.m3u8',
    title: 'فرانس 24 عربية',
    channelName: 'France 24 Arabic',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'news',
    badgeCode: 'F24',
    accent: 'from-blue-500 via-sky-700 to-slate-900',
    subtitleAr: 'بث مباشر مجاني · بالعربية',
    subtitleEn: 'Free Live · Arabic',
    quality: 'LIVE',
  },
  {
    id: 'free-dw-ar',
    youtubeId: '',
    videoKind: 'mp4',
    videoUrl: 'https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/index.m3u8',
    title: 'DW عربية',
    channelName: 'Deutsche Welle Arabic',
    thumbnailUrl: '',
    isOfficial: true,
    sourceKind: 'free_hls',
    group: 'news',
    badgeCode: 'DW',
    accent: 'from-cyan-500 via-blue-700 to-slate-950',
    subtitleAr: 'بث مباشر مجاني · ألمانيا',
    subtitleEn: 'Free Live · Arabic',
    quality: 'HD',
  },
];

const TV_DIRECTORY: TvDirectoryEntry[] = [
  // ——— كل القنوات الجزائرية (20 قناة — العمومية + الخاصة) ———
  {
    id: 'al24-news-dir', code: 'AL24', accent: 'from-sky-600 via-green-700 to-red-800',
    nameAr: 'AL24 News (الجزائر 24)', nameEn: 'AL24 News International',
    countryAr: 'بث مباشر 1080p هنا', countryEn: '1080p Live in Player',
    isAlgeria: true, isFree: true, liveStreamId: 'free-al24-news',
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار الجزائر وأفريقيا والعالم وتغطيات رياضية', competitionsEn: 'Algeria & international news',
    watchUrl: 'https://www.youtube.com/@AL24newschannel', leagueIds: ['algeria.nt'],
  },
  {
    id: 'entv', code: 'TV1', accent: 'from-sky-600 to-green-800',
    nameAr: 'الجزائرية الأولى (Programme National)', nameEn: 'Algeria TV1 (EPTV)',
    countryAr: 'الجزائر · عمومية', countryEn: 'Algeria · Public',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'المنتخب الجزائري، كأس أفريقيا، كأس الجزائر', competitionsEn: 'Fennecs, AFCON & Algerian Cup',
    watchUrl: 'https://www.entv.dz', leagueIds: ['algeria.nt', 'caf.nations'],
  },
  {
    id: 'canal-algerie', code: 'TV2', accent: 'from-teal-600 to-sky-800',
    nameAr: 'كنال ألجيري (Canal Algérie)', nameEn: 'Algeria TV2 (Canal Algérie)',
    countryAr: 'الجزائر · عمومية', countryEn: 'Algeria · Public FR',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'برامج رياضية ومتابعة المنتخب الوطني', competitionsEn: 'Fennecs & Ligue 1 magazines',
    watchUrl: 'https://www.youtube.com/@CanalAlg%C3%A9rie-k2q', leagueIds: ['algeria.nt', 'dz.1'],
  },
  {
    id: 'tv3-algerie', code: 'TV3', accent: 'from-green-600 to-sky-900',
    nameAr: 'الجزائرية الثالثة (الإخبارية A3)', nameEn: 'Algeria TV3 (A3 News)',
    countryAr: 'الجزائر · إخبارية', countryEn: 'Algeria · News',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'أخبار وطنية ودولية ورياضية 24/7', competitionsEn: '24/7 national & sports news',
    watchUrl: 'https://www.entv.dz', leagueIds: ['algeria.nt'],
  },
  {
    id: 'tv4-tamazight', code: 'TV4', accent: 'from-sky-500 to-sky-700',
    nameAr: 'الجزائرية الرابعة (الأمازيغية)', nameEn: 'Algeria TV4 (Tamazight)',
    countryAr: 'الجزائر · عمومية', countryEn: 'Algeria · Public',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'برامج ثقافية ورياضية بالأمازيغية', competitionsEn: 'Amazigh culture & sports',
    watchUrl: 'https://www.entv.dz', leagueIds: ['dz.1'],
  },
  {
    id: 'tv5-coran', code: 'TV5', accent: 'from-sky-700 to-slate-900',
    nameAr: 'الجزائرية الخامسة (القرآن الكريم)', nameEn: 'Algeria TV5 (Coran TV)',
    countryAr: 'الجزائر · عمومية', countryEn: 'Algeria · Public',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'تلاوات وبرامج دينية وتربوية', competitionsEn: 'Religious & educational TV',
    watchUrl: 'https://www.entv.dz', leagueIds: [],
  },
  {
    id: 'tv6', code: 'TV6', accent: 'from-sky-500 to-teal-700',
    nameAr: 'الجزائرية السادسة (الشبابية)', nameEn: 'Algeria TV6 (Youth Sports)',
    countryAr: 'الجزائر · رياضية', countryEn: 'Algeria · Sports',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'الرابطة المحترفة الأولى والثانية والرياضات الوطنية', competitionsEn: 'Ligue 1 & 2 Algeria',
    watchUrl: 'https://www.youtube.com/@ChaineEPTV', leagueIds: ['dz.1', 'dz.2'],
  },
  {
    id: 'tv7-maarifa', code: 'TV7', accent: 'from-sky-600 to-sky-800',
    nameAr: 'الجزائرية السابعة (المعرفة)', nameEn: 'Algeria TV7 (El Maarifa)',
    countryAr: 'الجزائر · تعليمية', countryEn: 'Algeria · Education',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'قناة تعليمية وأكاديمية مفتوحة', competitionsEn: 'Educational channel',
    watchUrl: 'https://www.entv.dz', leagueIds: [],
  },
  {
    id: 'tv8-dhakira', code: 'TV8', accent: 'from-sky-600 to-stone-800',
    nameAr: 'الجزائرية الثامنة (الذاكرة)', nameEn: 'Algeria TV8 (El Dhakira)',
    countryAr: 'الجزائر · وثائقية', countryEn: 'Algeria · History',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'وثائقيات وتاريخ الجزائر', competitionsEn: 'Algerian history documentaries',
    watchUrl: 'https://www.entv.dz', leagueIds: [],
  },
  {
    id: 'tv9-parlement', code: 'TV9', accent: 'from-slate-600 to-sky-900',
    nameAr: 'الجزائرية التاسعة (البرلمانية)', nameEn: 'Algeria TV9 (Parlementaire)',
    countryAr: 'الجزائر · عمومية', countryEn: 'Algeria · Public',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '11680', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'تغطية الجلسات البرلمانية والنقاشات', competitionsEn: 'Parliamentary sessions',
    watchUrl: 'https://www.entv.dz', leagueIds: [],
  },
  {
    id: 'el-heddaf', code: 'HDV', accent: 'from-sky-500 to-sky-700',
    nameAr: 'الهداف TV', nameEn: 'El Heddaf TV',
    countryAr: 'الجزائر · رياضية', countryEn: 'Algeria · Sports',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار وتحليلات الكرة الجزائرية والخضر', competitionsEn: 'Algerian football news & analysis',
    watchUrl: 'https://www.youtube.com/@ElheddafTVCompte', leagueIds: ['algeria.nt', 'dz.1', 'dz.2'],
  },
  {
    id: 'echorouk-tv', code: 'CHQ', accent: 'from-red-600 to-rose-800',
    nameAr: 'الشروق TV', nameEn: 'Echorouk TV HD',
    countryAr: 'الجزائر · خاصة', countryEn: 'Algeria · Private',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'برامج اجتماعية ورياضية وترفيهية', competitionsEn: 'General & sports shows',
    watchUrl: 'https://www.youtube.com/@EchoroukTVOfficiel', leagueIds: ['dz.1'],
  },
  {
    id: 'echorouk-news', code: 'CHN', accent: 'from-rose-700 to-zinc-900',
    nameAr: 'الشروق نيوز', nameEn: 'Echorouk News HD',
    countryAr: 'الجزائر · إخبارية', countryEn: 'Algeria · News',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار الجزائر العاجلة وتغطيات رياضية', competitionsEn: 'Breaking news & sports',
    watchUrl: 'https://www.youtube.com/@Echourouk_news', leagueIds: ['algeria.nt'],
  },
  {
    id: 'ennahar-tv', code: 'NHR', accent: 'from-blue-600 to-slate-900',
    nameAr: 'النهار TV', nameEn: 'Ennahar TV HD',
    countryAr: 'الجزائر · إخبارية', countryEn: 'Algeria · News',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار الجزائر 24/7 وبرامج رياضية', competitionsEn: '24/7 Algerian news',
    watchUrl: 'https://www.youtube.com/@Ennahartvonline', leagueIds: ['algeria.nt'],
  },
  {
    id: 'el-bilad-tv', code: 'BLD', accent: 'from-orange-500 to-red-800',
    nameAr: 'البلاد TV', nameEn: 'El Bilad TV',
    countryAr: 'الجزائر · خاصة', countryEn: 'Algeria · Private',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار وبرامج حوارية ورياضية', competitionsEn: 'News, talk & sports',
    watchUrl: 'https://www.youtube.com/@Elbiladtv1', leagueIds: [],
  },
  {
    id: 'el-hayat-tv', code: 'HYT', accent: 'from-cyan-600 to-blue-800',
    nameAr: 'الحياة TV', nameEn: 'El Hayat TV',
    countryAr: 'الجزائر · خاصة', countryEn: 'Algeria · Private',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'برامج إخبارية واجتماعية ورياضية', competitionsEn: 'News & sports shows',
    watchUrl: 'https://www.youtube.com/@elhayatchannel', leagueIds: [],
  },
  {
    id: 'samira-tv', code: 'SMR', accent: 'from-pink-600 to-rose-800',
    nameAr: 'سميرة TV', nameEn: 'Samira TV',
    countryAr: 'الجزائر · عائلية', countryEn: 'Algeria · Family',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'قناة عائلية للطبخ والمنوعات', competitionsEn: 'Family & lifestyle',
    watchUrl: 'https://www.youtube.com/@SamiraTvPrincipale', leagueIds: [],
  },
  {
    id: 'bahia-tv', code: 'BHY', accent: 'from-teal-500 to-cyan-800',
    nameAr: 'بهية TV', nameEn: 'Bahia TV',
    countryAr: 'الجزائر · خاصة', countryEn: 'Algeria · Private',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'برامج الغرب الجزائري والمنوعات', competitionsEn: 'Oran & variety programs',
    watchUrl: 'https://www.youtube.com/@bahiatv5229', leagueIds: [],
  },
  {
    id: 'elwatania-tv', code: 'WTN', accent: 'from-sky-600 to-teal-900',
    nameAr: 'الوطنية TV الجزائرية', nameEn: 'Elwatania TV',
    countryAr: 'الجزائر · خاصة', countryEn: 'Algeria · Private',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'أخبار وثقافة وترفيه', competitionsEn: 'News & culture',
    watchUrl: 'https://www.youtube.com/results?search_query=Elwatania+TV+Algerie', leagueIds: [],
  },
  {
    id: 'amou-yazid-tv', code: 'AYZ', accent: 'from-yellow-500 to-orange-600',
    nameAr: 'عمو يزيد TV', nameEn: 'Amou Yazid TV',
    countryAr: 'الجزائر · أطفال', countryEn: 'Algeria · Kids',
    isAlgeria: true, isFree: true,
    satellite: 'Nilesat 7°W', frequency: '10922', polarization: 'V', symbolRate: '27500', fec: '7/8',
    competitionsAr: 'برامج ترفيهية وتربوية للأطفال', competitionsEn: 'Kids TV Algeria',
    watchUrl: 'https://www.youtube.com/results?search_query=Amou+Yazid+TV', leagueIds: [],
  },

  // ——— شبكة beIN SPORTS (المجانية المباشرة + الترددات الرسمية) ———
  {
    id: 'bein-xtra-free', code: 'XTRA', accent: 'from-fuchsia-600 to-purple-800',
    nameAr: 'beIN SPORTS XTRA (مجانية)', nameEn: 'beIN SPORTS XTRA (Free)',
    countryAr: 'بث مباشر مجاني رسمي هنا', countryEn: 'Official Free Live',
    isBein: true, isFree: true, liveStreamId: 'free-bein-xtra-es',
    competitionsAr: 'مباريات وبرامج رياضية مجانية رسمية من شبكة beIN', competitionsEn: 'Official free FAST channel from beIN',
    watchUrl: 'https://www.beinsportsxtra.com/', leagueIds: ['fra.1', 'caf.champions'],
  },
  {
    id: 'bein-news-fta', code: 'bNEW', accent: 'from-purple-500 to-indigo-700',
    nameAr: 'beIN SPORTS News HD (مفتوحة)', nameEn: 'beIN SPORTS News HD (FTA)',
    countryAr: 'قطر · مفتوحة على القمر', countryEn: 'Qatar · FTA Satellite',
    isBein: true, isFree: true,
    satellite: 'Eutelsat 8WB', frequency: '12604', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'نشرة الأخبار الرياضية 24/7 (سهيل سات 2: 10810 V)', competitionsEn: '24/7 sports news FTA',
    watchUrl: 'https://www.youtube.com/@beINSPORTS', leagueIds: ['uefa.champions', 'eng.1', 'esp.1'],
  },
  {
    id: 'bein-1-4', code: 'b1-4', accent: 'from-purple-600 to-indigo-800',
    nameAr: 'beIN SPORTS 1–4 HD', nameEn: 'beIN SPORTS 1–4 HD',
    countryAr: 'مشفرة · تتطلب اشتراك TOD/beIN', countryEn: 'Encrypted · Official Paid',
    isBein: true, isFree: false,
    satellite: 'Eutelsat 8WB', frequency: '11013', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'أبطال أوروبا، الإنجليزي، الإسباني، الفرنسي (سهيل سات 10810 H)', competitionsEn: 'UCL, EPL, LaLiga, Ligue 1',
    watchUrl: 'https://www.tod.tv/', leagueIds: ['uefa.champions', 'eng.1', 'esp.1', 'fra.1'],
  },
  {
    id: 'bein-5-9', code: 'b5-9', accent: 'from-indigo-700 to-purple-900',
    nameAr: 'beIN SPORTS 5–9 HD', nameEn: 'beIN SPORTS 5–9 HD',
    countryAr: 'مشفرة · تتطلب اشتراك TOD/beIN', countryEn: 'Encrypted · Official Paid',
    isBein: true, isFree: false,
    satellite: 'Eutelsat 8WB', frequency: '11054', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'الدوري الأوروبي، الألماني، أبطال أفريقيا (سهيل سات 10850 H)', competitionsEn: 'UEL, Bundesliga, CAF CL',
    watchUrl: 'https://www.tod.tv/', leagueIds: ['uefa.europa', 'ger.1', 'caf.champions', 'caf.confed'],
  },
  {
    id: 'bein-tod', code: 'TOD', accent: 'from-purple-700 to-fuchsia-900',
    nameAr: 'beIN SPORTS MAX / TOD', nameEn: 'beIN MAX / TOD App',
    countryAr: 'مشفرة · المنصة الرسمية', countryEn: 'Official Paid App',
    isBein: true, isFree: false,
    satellite: 'Eutelsat 8WB', frequency: '12604', polarization: 'H', symbolRate: '27500', fec: '2/3 DVB-S2',
    competitionsAr: 'كأس أفريقيا، كأس العالم وجميع باقات beIN', competitionsEn: 'AFCON, World Cup & TOD streaming',
    watchUrl: 'https://www.bein.com/ar/', leagueIds: ['caf.nations', 'fifa.world'],
  },
];

interface LiveChannelsViewProps {
  lang: AppLang;
  matches: MatchItem[];
  onOpenMatch: (match: MatchItem) => void;
  onSelectEntity?: (entity: EntityDetailPayload) => void;
}

export function LiveChannelsView({
  lang,
  matches,
  onOpenMatch,
  onSelectEntity,
}: LiveChannelsViewProps) {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<MainFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [liveStreams, setLiveStreams] = useState<PlayableLiveChannel[]>([]);
  const [adminStreams, setAdminStreams] = useState<PlayableLiveChannel[]>([]);
  const [loadingStreams, setLoadingStreams] = useState(true);

  const [worldRegion, setWorldRegion] = useState<WorldRegionId>('sports');
  const [worldChannels, setWorldChannels] = useState<WorldChannel[]>([]);
  const [loadingWorld, setLoadingWorld] = useState(true);

  const [selectedStream, setSelectedStream] = useState<PlayableLiveChannel | null>(
    FREE_LIVE_STREAMS[0]
  );
  const [playerAutoplay, setPlayerAutoplay] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  // Load live YouTube streams
  useEffect(() => {
    let cancelled = false;
    setLoadingStreams(true);
    loadLiveStreamsWithFallback()
      .then((list) => {
        if (cancelled) return;
        const mapped: PlayableLiveChannel[] = list.map((item) => ({
          ...item,
          sourceKind: 'youtube_live',
          group: 'football',
          badgeCode: 'YT',
          accent: 'from-rose-600 via-red-700 to-slate-900',
          subtitleAr: item.channelName,
          subtitleEn: item.channelName,
        }));
        setLiveStreams(mapped);
      })
      .catch(() => {
        if (!cancelled) setLiveStreams([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStreams(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  // Subscribe to admin-published live streams
  useEffect(() => {
    const q = query(
      collection(db, 'highlights'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: PlayableLiveChannel[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const comp = String(data.competition || '');
          const dur = String(data.duration || '');
          if (!/مباشر|live|direct|بث/i.test(`${comp} ${dur}`)) return;
          const videoUrl = String(data.videoUrl || '');
          const youtubeId = String(data.youtubeId || '');
          if (!videoUrl && !youtubeId) return;
          items.push({
            id: `adm-${docSnap.id}`,
            youtubeId,
            videoKind:
              data.videoKind === 'mp4' || data.videoKind === 'dailymotion'
                ? data.videoKind
                : 'youtube',
            videoUrl,
            title: String(data.title || 'Live Match'),
            channelName: String(data.teams || comp || 'ALGERIA SPORTS'),
            thumbnailUrl: '',
            isOfficial: true,
            sourceKind: 'admin',
            group: 'football',
            badgeCode: 'LIVE',
            accent: 'from-sky-500 via-green-700 to-slate-950',
            subtitleAr: 'بث مباشر أضيف من الإدارة',
            subtitleEn: 'Live feed added by admin',
          });
        });
        setAdminStreams(items);
      },
      () => {}
    );
    return () => unsub();
  }, []);

  // Immediately load global legal iptv-org live HLS channels so users can watch hundreds directly in-app
  useEffect(() => {
    let cancelled = false;
    setLoadingWorld(true);
    loadWorldChannels(worldRegion)
      .then((items) => {
        if (!cancelled) setWorldChannels(items);
      })
      .finally(() => {
        if (!cancelled) setLoadingWorld(false);
      });
    return () => {
      cancelled = true;
    };
  }, [worldRegion, refreshTick]);

  const allBuiltInPlayable = useMemo(() => {
    return [...adminStreams, ...FREE_LIVE_STREAMS, ...liveStreams];
  }, [adminStreams, liveStreams]);

  const activePlayerProps = useMemo(() => {
    if (!selectedStream) return null;
    return getVideoPlayerProps(selectedStream, { autoplay: playerAutoplay });
  }, [selectedStream, playerAutoplay]);

  const selectPlayable = (ch: PlayableLiveChannel) => {
    setSelectedStream(ch);
    setPlayerAutoplay(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const playDirectoryChannel = (entry: TvDirectoryEntry) => {
    if (!entry.liveStreamId) return;
    const found = FREE_LIVE_STREAMS.find((s) => s.id === entry.liveStreamId);
    if (found) selectPlayable(found);
  };

  const copyFreq = async (entry: TvDirectoryEntry) => {
    if (!entry.frequency) return;
    const text = `${entry.nameAr} | ${entry.satellite || ''} ${entry.frequency} ${entry.polarization || ''} ${entry.symbolRate || ''} ${entry.fec || ''}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const liveMatchesNow = useMemo(
    () => matches.filter((m) => m.status === 'live').slice(0, 6),
    [matches]
  );

  const trimmedSearch = searchText.trim();
  const isSearching = trimmedSearch.length > 0;

  const visibleDirectory = useMemo(() => {
    return TV_DIRECTORY.filter((entry) => {
      if (isSearching) {
        const aliases = [
          entry.isAlgeria ? 'الجزائر جزائريه algeria algerie dz entv' : '',
          entry.isBein ? 'بين بي ان بي إن سبورت سبور bein sports' : '',
        ].join(' ');
        const hay = `${entry.nameAr} ${entry.nameEn} ${entry.competitionsAr} ${entry.frequency || ''} ${aliases}`;
        return matchesSearchQuery(hay, trimmedSearch);
      }
      if (filter === 'algeria' && !entry.isAlgeria) return false;
      if (filter === 'bein' && !entry.isBein) return false;
      if (filter === 'arab' || filter === 'football' || filter === 'sports' || filter === 'news' || filter === 'world') {
        return false;
      }
      return true;
    });
  }, [filter, isSearching, trimmedSearch]);

  const visibleStreams = useMemo(() => {
    return allBuiltInPlayable.filter((ch) => {
      if (isSearching) {
        const hay = `${ch.title} ${ch.channelName} ${ch.subtitleAr} ${ch.subtitleEn} ${ch.group}`;
        return matchesSearchQuery(hay, trimmedSearch);
      }
      if (filter === 'algeria') {
        return ch.id === 'free-al24-news' || /جزائر|alger|al24|dz/i.test(`${ch.title} ${ch.channelName}`);
      }
      if (filter === 'bein') {
        return /bein/i.test(`${ch.title} ${ch.channelName}`);
      }
      if (filter === 'arab' && ch.group !== 'arab') return false;
      if (filter === 'football' && ch.group !== 'football') return false;
      if (filter === 'sports' && ch.group !== 'sports') return false;
      if (filter === 'news' && ch.group !== 'news') return false;
      if (filter === 'world') return false;
      return true;
    });
  }, [allBuiltInPlayable, filter, isSearching, trimmedSearch]);

  const filteredWorld = useMemo(() => {
    if (!isSearching) return worldChannels;
    return worldChannels.filter((w) =>
      matchesSearchQuery(`${w.name} ${w.group}`, trimmedSearch)
    );
  }, [worldChannels, isSearching, trimmedSearch]);

  const currentIdx = selectedStream
    ? visibleStreams.findIndex((s) => s.id === selectedStream.id)
    : -1;

  const stepChannel = (delta: number) => {
    if (visibleStreams.length === 0) return;
    const nextIdx =
      currentIdx >= 0
        ? (currentIdx + delta + visibleStreams.length) % visibleStreams.length
        : 0;
    selectPlayable(visibleStreams[nextIdx]);
  };

  const categories: Array<{ id: MainFilter; label: string }> = [
    { id: 'all', label: isAr ? 'الكل (بث مباشر)' : 'All Live' },
    { id: 'world', label: isAr ? `قنوات العالم (${worldChannels.length || '...'})` : `World TV (${worldChannels.length || '...'})` },
    { id: 'sports', label: isAr ? 'رياضات عالمية' : 'Sports' },
    { id: 'football', label: isAr ? 'كرة قدم' : 'Football' },
    { id: 'arab', label: isAr ? 'عربية مباشرة' : 'Arab Live' },
    { id: 'news', label: isAr ? 'أخبار' : 'News' },
    { id: 'algeria', label: isAr ? 'الجزائرية (20)' : 'Algeria (20)' },
    { id: 'bein', label: isAr ? 'beIN (5)' : 'beIN (5)' },
  ];

  const algeriaCount = TV_DIRECTORY.filter((c) => c.isAlgeria).length;
  const beinCount = TV_DIRECTORY.filter((c) => c.isBein).length;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* Studio Masthead Header */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200/85 dark:border-white/[0.1] bg-[#070D19]">
        <img
          src={studioBanner}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#070D19]/95 via-[#070D19]/82 to-[#070D19]/55" />
        <div className="relative p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#38BDF8] text-xs font-extrabold">
              <Radio className="w-4 h-4 animate-pulse" />
              <span>
                {isAr
                  ? 'مركز البث المباشر والقنوات المجانية'
                  : 'Live Broadcast & Global Channels Center'}
              </span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold">
              {isAr
                ? 'كل القنوات الجزائرية، beIN وقنوات العالم في شاشة واحدة'
                : 'Algerian, beIN & World Channels — All On One Screen'}
            </h1>
            <p className="text-xs text-white/75 max-w-2xl leading-relaxed">
              {isAr
                ? `تشغيل مباشر داخل مشغّل التطبيق: ${FREE_LIVE_STREAMS.length}+ قناة مجانية + ${worldChannels.length > 0 ? `${worldChannels.length} ` : ''}قناة عالمية رياضية وعربية مفتوحة (${WORLD_REGIONS.length} منطقة ودولة).`
                : `Plays directly inside the app player: ${FREE_LIVE_STREAMS.length}+ free channels + ${worldChannels.length > 0 ? `${worldChannels.length} ` : ''}open global sports & news feeds across ${WORLD_REGIONS.length} regions.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRefreshTick((v) => v + 1)}
              className="min-h-[42px] px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingStreams || loadingWorld ? 'animate-spin' : ''}`}
              />
              <span>{isAr ? 'تحديث البث' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip + Live Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => {
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilter(cat.id)}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] text-white dark:bg-[#38BDF8] dark:text-[#070D19]'
                    : 'bg-white dark:bg-[#0F172A] text-[#3D4A5C] dark:text-[#CBD5E1] border border-slate-200/80 dark:border-white/[0.08] hover:border-[#1D4ED8]/40 dark:hover:border-[#38BDF8]/40'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            inputMode="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={
              isAr ? 'ابحث عن قناة أو تردد...' : 'Search channel or frequency...'
            }
            aria-label={isAr ? 'ابحث عن قناة أو تردد' : 'Search channel or frequency'}
            className={`w-full min-h-[42px] ps-9 ${
              isSearching ? 'pe-9' : 'pe-3'
            } rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200/85 dark:border-white/[0.1] text-xs text-[#0A1628] dark:text-white placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] dark:focus:ring-[#38BDF8]`}
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setSearchText('')}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="w-6 h-6 rounded-full hover:bg-slate-200/80 dark:hover:bg-white/10 text-[#64748B] flex items-center justify-center absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Cinema 16:9 Player + Side Quick Switcher */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4">
        <div className="rounded-2xl bg-[#070D19] border border-slate-200/85 dark:border-white/[0.1] overflow-hidden shadow-xl">
          <div className="relative aspect-video bg-black">
            {selectedStream && activePlayerProps ? (
              <SmartVideoPlayer
                key={`${selectedStream.id}-${playerAutoplay ? '1' : '0'}`}
                kind={activePlayerProps.kind}
                src={activePlayerProps.src}
                isHls={activePlayerProps.isHls}
                title={selectedStream.title}
                autoplay={playerAutoplay}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/70 gap-2 p-6 text-center">
                <Tv className="w-10 h-10 text-[#38BDF8]" />
                <p className="text-sm font-bold">
                  {isAr ? 'اختر قناة لبدء البث المباشر' : 'Select a channel to watch live'}
                </p>
              </div>
            )}
          </div>

          {selectedStream && (
            <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#0A1628] text-white border-t border-white/[0.08]">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-extrabold">
                  <span className="inline-flex items-center gap-1 text-[#E11D48]">
                    <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-pulse" />
                    {isAr ? 'مباشر' : 'LIVE'}
                  </span>
                  {selectedStream.quality && (
                    <span className="font-mono text-[#38BDF8]">{selectedStream.quality}</span>
                  )}
                  <span className="text-white/50 truncate">{selectedStream.channelName}</span>
                </div>
                <h2 className="font-display text-sm sm:text-base font-extrabold truncate mt-0.5">
                  {selectedStream.title}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => stepChannel(-1)}
                  aria-label="Previous channel"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => stepChannel(1)}
                  aria-label="Next channel"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Live Matches Now Side Panel */}
        <aside className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/[0.08] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-pulse" />
              <span>{isAr ? 'مباريات جارية الآن' : 'Live Matches Now'}</span>
            </h3>
            <span className="font-mono text-xs text-[#526277] dark:text-[#94A3B8]">
              {liveMatchesNow.length}
            </span>
          </div>

          {liveMatchesNow.length === 0 ? (
            <p className="text-xs text-[#526277] dark:text-[#94A3B8] py-4">
              {isAr
                ? 'لا توجد مباريات جارية الآن — شاهد القنوات الرياضية المباشرة بالأسفل.'
                : 'No matches live right now — watch live sports channels below.'}
            </p>
          ) : (
            <div className="space-y-2 overflow-y-auto max-h-[340px]">
              {liveMatchesNow.map((m) => {
                const chLabel = getBroadcastChannel(m, lang);
                return (
                  <div
                    key={m.id}
                    onClick={() => onOpenMatch(m)}
                    className="p-3 rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] hover:bg-black/[0.05] dark:hover:bg-[#162238] cursor-pointer space-y-1.5 transition-colors"
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-bold">
                      <span className="text-[#526277] dark:text-[#94A3B8] truncate">
                        {chLabel || (isAr ? m.leagueNameAr : m.leagueName)}
                      </span>
                      <span className="font-mono text-[#E11D48] shrink-0">
                        {m.minuteDisplay}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0A1628] dark:text-white">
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
                        className="truncate hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] cursor-pointer flex-1 text-start"
                      >
                        {isAr ? m.home.nameAr : m.home.name}
                      </button>
                      <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#38BDF8] shrink-0">
                        {m.home.score ?? 0}-{m.away.score ?? 0}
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
                        className="truncate hover:text-[#1D4ED8] dark:hover:text-[#38BDF8] cursor-pointer flex-1 text-end"
                      >
                        {isAr ? m.away.nameAr : m.away.name}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Legal Transparency Note */}
          <div className="mt-auto rounded-xl bg-[#1D4ED8]/8 dark:bg-[#38BDF8]/8 border border-[#1D4ED8]/20 dark:border-[#38BDF8]/20 p-3 flex items-start gap-2 text-[11px] text-[#3D4A5C] dark:text-[#CBD5E1] leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-[#1D4ED8] dark:text-[#38BDF8] shrink-0 mt-0.5" />
            <span>
              {isAr
                ? 'نعرض فقط البث المباشر المجاني والقانوني (مثل AL24 و beIN XTRA و FIFA+ والقنوات العالمية المفتوحة). قنوات beIN المشفرة (1–9) تظهر بتردداتها الرسمية وروابط TOD.'
                : 'Only official free legal live streams play inside the app. Encrypted pay-TV channels (beIN 1–9) show verified satellite frequencies and official TOD links.'}
            </span>
          </div>
        </aside>
      </div>

      {/* SECTION 0: Playable Global Live TV Channels (Direct In-App Player — auto-loaded!) */}
      {(filter === 'all' || filter === 'world' || filter === 'sports' || isSearching) && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0A1026] dark:text-white inline-flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8]" />
              <span>
                {isAr
                  ? `قنوات العالم المباشرة داخل التطبيق (${filteredWorld.length})`
                  : `Global Live Channels Inside App (${filteredWorld.length})`}
              </span>
            </h2>
            <span className="text-[11px] font-bold text-[#10B981]">
              {isAr ? 'اضغط أي قناة للتشغيل المباشر بالأعلى' : 'Tap any channel to play above'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {WORLD_REGIONS.map((reg) => {
              const active = worldRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setWorldRegion(reg.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B82F6] text-white'
                      : 'bg-white dark:bg-[#0B1024] text-[#3D4A5C] dark:text-[#C7D2FE] border border-slate-200/80 dark:border-indigo-300/15 hover:border-indigo-400/50'
                  }`}
                >
                  {isAr ? reg.labelAr : reg.labelEn}
                </button>
              );
            })}
          </div>

          {loadingWorld ? (
            <div className="rounded-2xl bg-white dark:bg-[#0B1024] border border-slate-200/80 dark:border-indigo-300/15 p-10 flex items-center justify-center gap-2.5 text-sm font-bold text-[#4F5D80] dark:text-[#98A2CC]">
              <Loader2 className="w-5 h-5 animate-spin text-[#6366F1] dark:text-[#818CF8]" />
              <span>{isAr ? 'جاري تحميل قنوات العالم المباشرة...' : 'Loading global live channels...'}</span>
            </div>
          ) : filteredWorld.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#0B1024] border border-slate-200/80 dark:border-indigo-300/15 p-8 text-center text-sm text-[#4F5D80] dark:text-[#98A2CC]">
              {isAr
                ? 'لا توجد قنوات متوفرة حالياً لهذا التصنيف أو البحث.'
                : 'No streams matched this region or search.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredWorld.map((w) => {
                const isSelected = selectedStream?.id === w.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      selectPlayable({
                        id: w.id,
                        youtubeId: '',
                        videoKind: 'mp4',
                        videoUrl: w.url,
                        title: w.name,
                        channelName: w.group || worldRegion.toUpperCase(),
                        thumbnailUrl: w.logo,
                        isOfficial: true,
                        sourceKind: 'world_hls',
                        group: 'world',
                        badgeCode: worldRegion.toUpperCase().slice(0, 3),
                        accent: 'from-indigo-700 to-slate-900',
                        subtitleAr: w.group || 'بث مباشر داخل التطبيق',
                        subtitleEn: w.group || 'In-App Live Feed',
                        quality: 'LIVE',
                        logo: w.logo,
                      })
                    }
                    className={`rounded-2xl border p-3.5 text-start flex items-center gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#4F46E5]/14 dark:bg-[#6366F1]/22 border-[#6366F1] dark:border-[#818CF8]'
                        : 'bg-white dark:bg-[#0B1024] border-slate-200/80 dark:border-indigo-300/15 hover:border-indigo-400/55'
                    }`}
                  >
                    {w.logo ? (
                      <img
                        src={w.logo}
                        alt={w.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                        className="w-10 h-10 rounded-xl object-contain bg-[#F3F5F9] dark:bg-[#070A1A] p-1 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-[#4F46E5]/15 dark:bg-[#6366F1]/20 text-[#4F46E5] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                        <Globe2 className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[#0A1026] dark:text-white truncate">
                        {w.name}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#10B981] truncate mt-0.5">
                        {isAr ? 'مباشر بالتطبيق' : 'In-App Live'} · {w.group || worldRegion.toUpperCase()}
                      </p>
                    </div>
                    <Play
                      className={`w-4 h-4 shrink-0 ${
                        isSelected
                          ? 'text-[#6366F1] dark:text-[#A5B4FC] fill-current'
                          : 'text-[#64748B]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 1: Algerian (20) & beIN (5) Channels Directory */}
      {visibleDirectory.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
              <Satellite className="w-4 h-4 text-[#1D4ED8] dark:text-[#38BDF8]" />
              <span>
                {filter === 'algeria'
                  ? isAr
                    ? `كل القنوات الجزائرية (${visibleDirectory.length})`
                    : `All Algerian Channels (${visibleDirectory.length})`
                  : filter === 'bein'
                  ? isAr
                    ? `باقة beIN SPORTS (${visibleDirectory.length})`
                    : `beIN SPORTS Channels (${visibleDirectory.length})`
                  : isAr
                  ? `القنوات الجزائرية و beIN (${visibleDirectory.length})`
                  : `Algerian & beIN Channels (${visibleDirectory.length})`}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleDirectory.map((entry) => (
              <div
                key={entry.id}
                className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/[0.08] p-3.5 flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${entry.accent} text-white font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0`}
                  >
                    {entry.code}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-extrabold text-[#0A1628] dark:text-white leading-snug">
                      {isAr ? entry.nameAr : entry.nameEn}
                    </h3>
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        entry.liveStreamId
                          ? 'text-[#1D4ED8] dark:text-[#38BDF8]'
                          : entry.isFree
                          ? 'text-[#526277] dark:text-[#94A3B8]'
                          : 'text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {isAr ? entry.countryAr : entry.countryEn}
                    </p>
                  </div>
                </div>

                {entry.frequency && (
                  <div className="rounded-xl bg-[#F3F5F9] dark:bg-[#070D19] px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0 font-mono text-[#0A1628] dark:text-white truncate">
                      <span className="font-bold">{entry.frequency} {entry.polarization}</span>{' '}
                      <span className="text-[#526277] dark:text-[#94A3B8]">
                        {entry.symbolRate} · {entry.satellite}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyFreq(entry)}
                      className="min-h-[30px] px-2 rounded-lg bg-white dark:bg-[#162238] text-[#0A1628] dark:text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3 h-3 text-[#1D4ED8] dark:text-[#38BDF8]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === entry.id ? (isAr ? 'نُسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
                    </button>
                  </div>
                )}

                <div className="mt-auto flex items-center gap-2">
                  {entry.liveStreamId && (
                    <button
                      type="button"
                      onClick={() => playDirectoryChannel(entry)}
                      className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#38BDF8] dark:hover:bg-[#7DD3FC] text-white dark:text-[#070D19] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isAr ? 'تشغيل مباشر' : 'Watch Live'}</span>
                    </button>
                  )}
                  <a
                    href={entry.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${
                      entry.liveStreamId ? 'px-3' : 'flex-1'
                    } min-h-[38px] rounded-xl bg-[#F3F5F9] dark:bg-[#162238] hover:bg-black/[0.06] dark:hover:bg-[#242E3D] text-[#0A1628] dark:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>
                      {entry.isFree
                        ? isAr ? 'الموقع / يوتيوب' : 'Official'
                        : isAr ? 'TOD الرسمية' : 'Official TOD'}
                    </span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty search state when nothing matches across all channel sections */}
      {isSearching &&
        visibleDirectory.length === 0 &&
        visibleStreams.length === 0 &&
        filteredWorld.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200/80 dark:border-white/[0.08] p-10 text-center space-y-3">
            <p className="font-display text-base font-bold text-[#0A1628] dark:text-white">
              {isAr ? 'لا توجد قنوات مطابقة للبحث' : 'No matching channels found'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setFilter('all');
              }}
              className="min-h-[40px] px-4 rounded-xl bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#070D19] text-xs font-extrabold cursor-pointer"
            >
              {isAr ? 'عرض كل القنوات' : 'Show all channels'}
            </button>
          </div>
        )}

      {/* World Live Channels rendered directly above via SECTION 0 */}

      {/* SECTION 3: Playable Direct Free Live Streams Grid */}
      {visibleStreams.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[#0A1628] dark:text-white inline-flex items-center gap-2">
              <Tv className="w-4 h-4 text-[#1D4ED8] dark:text-[#38BDF8]" />
              <span>
                {isAr
                  ? `قنوات البث المباشر الفوري (${visibleStreams.length})`
                  : `Direct Free Live Channels (${visibleStreams.length})`}
              </span>
            </h2>
            {filter !== 'world' && (
              <button
                type="button"
                onClick={() => setFilter('world')}
                className="text-xs font-extrabold text-[#1D4ED8] dark:text-[#38BDF8] inline-flex items-center gap-1 cursor-pointer hover:underline"
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصفح مئات قنوات العالم' : 'Browse World TV'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {visibleStreams.map((ch) => {
              const active = selectedStream?.id === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectPlayable(ch)}
                  className={`rounded-2xl border p-3.5 text-start flex items-center gap-3 cursor-pointer transition-all ${
                    active
                      ? 'bg-[#1D4ED8]/12 dark:bg-[#38BDF8]/12 border-[#1D4ED8] dark:border-[#38BDF8]'
                      : 'bg-white dark:bg-[#0F172A] border-slate-200/80 dark:border-white/[0.08] hover:border-[#1D4ED8]/45 dark:hover:border-[#38BDF8]/45'
                  }`}
                >
                  <div
                    className={`w-11 h-11 rounded-xl bg-gradient-to-br ${ch.accent} text-white font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0`}
                  >
                    {ch.badgeCode}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[#0A1628] dark:text-white truncate">
                      {ch.title}
                    </p>
                    <p className="text-[11px] text-[#526277] dark:text-[#94A3B8] truncate mt-0.5">
                      {isAr ? ch.subtitleAr : ch.subtitleEn}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {ch.quality && (
                      <span className="font-mono text-[10px] font-bold text-[#1D4ED8] dark:text-[#38BDF8]">
                        {ch.quality}
                      </span>
                    )}
                    <Play
                      className={`w-3.5 h-3.5 ${
                        active ? 'text-[#1D4ED8] dark:text-[#38BDF8] fill-current' : 'text-[#64748B]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
