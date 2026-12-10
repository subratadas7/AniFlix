import type { ImageSource } from 'expo-image';

export type AnimeMediaFormat = 'series' | 'movie' | 'ova' | 'ona' | 'special';
export type MediaType = AnimeMediaFormat;

export type DatabaseAnimeFormat = 'anime_series' | 'anime_movie' | 'ova' | 'ona' | 'special';

export function toDatabaseAnimeFormat(format: MediaType): DatabaseAnimeFormat {
  switch (format) {
    case 'movie':
      return 'anime_movie';
    case 'ova':
      return 'ova';
    case 'ona':
      return 'ona';
    case 'special':
      return 'special';
    case 'series':
    default:
      return 'anime_series';
  }
}

export interface EpisodeItem {
  id: string;
  number: number;
  title: string;
  duration: string;
  synopsis: string;
  airedAgo?: string;
  progress?: number;
  thumbnail: ImageSource;
}

export interface AnimeItem {
  id: string;
  title: string;
  japaneseTitle: string;
  type: MediaType;
  tagline: string;
  synopsis: string;
  year: number;
  rating: string;
  score: number;
  studio: string;
  status: 'Airing' | 'Completed' | 'Film';
  genres: string[];
  poster: ImageSource;
  backdrop: ImageSource;
  seasons?: number;
  totalEpisodes?: number;
  runtime?: string;
  audioTracks: string[];
  subtitleLanguages: string[];
  cast: string[];
  trendingRank?: number;
  isFeatured?: boolean;
  isPopular?: boolean;
  latestEpisodeLabel?: string;
  latestAiredAgo?: string;
  episodes: EpisodeItem[];
}

export interface ContinueWatchingItem {
  animeId: string;
  episodeNumber: number;
  episodeTitle: string;
  progress: number; // 0 to 1
  remainingLabel: string;
}

export interface GenreItem {
  id: string;
  name: string;
  subtitle: string;
  accent: string;
  count: number;
}

export type ProviderProtocol = 'HLS' | 'DASH' | 'MP4' | 'M3U8-Proxy';
export type ProviderStatus = 'online' | 'degraded' | 'idle';
export type ResponseSchema = 'aniflix-hls-v2' | 'consumet-rest-v1' | 'custom-json-map';

export interface StreamingProvider {
  id: string;
  name: string;
  shortCode: string;
  baseUrl: string;
  protocol: ProviderProtocol;
  responseSchema: ResponseSchema;
  region: string;
  apiKeyMasked: string;
  enabled: boolean;
  priority: number;
  latencyMs: number;
  status: ProviderStatus;
  supports4K: boolean;
  supportsSub: boolean;
  supportsDub: boolean;
  setupMode: 'quick' | 'advanced';
  isPrivate: boolean;
}

export interface QuickProviderPreset {
  id: string;
  name: string;
  shortCode: string;
  baseUrl: string;
  protocol: ProviderProtocol;
  responseSchema: ResponseSchema;
  region: string;
  description: string;
  supports4K: boolean;
  supportsSub: boolean;
  supportsDub: boolean;
}

const POSTERS = {
  eclipse: require('@/assets/posters/poster-eclipse.png') as ImageSource,
  cyber: require('@/assets/posters/poster-cyber.png') as ImageSource,
  crimson: require('@/assets/posters/poster-crimson.png') as ImageSource,
  astral: require('@/assets/posters/poster-astral.png') as ImageSource,
  valkyrie: require('@/assets/posters/poster-valkyrie.png') as ImageSource,
  abyss: require('@/assets/posters/poster-abyss.png') as ImageSource,
  shogun: require('@/assets/posters/poster-shogun.png') as ImageSource,
  chrono: require('@/assets/posters/poster-chrono.png') as ImageSource,
  phantom: require('@/assets/posters/poster-phantom.png') as ImageSource,
  aurora: require('@/assets/posters/poster-aurora.png') as ImageSource,
  movieZero: require('@/assets/posters/poster-movie-zero.png') as ImageSource,
  movieKyoto: require('@/assets/posters/poster-movie-kyoto.png') as ImageSource,
};

const BACKDROPS = {
  eclipse: require('@/assets/posters/backdrop-eclipse.png') as ImageSource,
  cyber: require('@/assets/posters/backdrop-cyber.png') as ImageSource,
  crimson: require('@/assets/posters/backdrop-crimson.png') as ImageSource,
  astral: require('@/assets/posters/backdrop-astral.png') as ImageSource,
  movieZero: require('@/assets/posters/backdrop-movie-zero.png') as ImageSource,
  movieKyoto: require('@/assets/posters/backdrop-movie-kyoto.png') as ImageSource,
};

function makeEpisodes(
  prefix: string,
  count: number,
  thumbnail: ImageSource,
  titles: string[]
): EpisodeItem[] {
  return Array.from({ length: count }, (_, idx) => {
    const number = idx + 1;
    return {
      id: `${prefix}-ep-${number}`,
      number,
      title: titles[idx] ?? `Chapter ${number}: Threshold of Violet`,
      duration: '24m',
      synopsis:
        'Tensions escalate across the fractured district as hidden alliances surface before the eclipse reaches totality.',
      airedAgo: number === count ? '2h ago' : `${(count - number + 1) * 7}d ago`,
      thumbnail,
    };
  });
}

export const ANIME_CATALOG: AnimeItem[] = [
  {
    id: 'kurotsuki-eclipse',
    title: 'Kurotsuki: Eclipse Protocol',
    japaneseTitle: '黒月・エクリプス',
    type: 'series',
    tagline: 'When the ninth moon turns violet, every oath is rewritten.',
    synopsis:
      'In a rain-slicked metropolis governed by astral syndicates, a disgraced blade-tuner inherits an forbidden obsidian core capable of severing fate itself.',
    year: 2026,
    rating: 'TV-14',
    score: 9.2,
    studio: 'Studio Vesper',
    status: 'Airing',
    genres: ['Dark Fantasy', 'Action', 'Supernatural'],
    poster: POSTERS.eclipse,
    backdrop: BACKDROPS.eclipse,
    seasons: 2,
    totalEpisodes: 24,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese', 'Spanish', 'French'],
    cast: ['Ren Takahashi', 'Yuna Kirisaki', 'Kaito Morita', 'Soraia Vance'],
    trendingRank: 1,
    isFeatured: true,
    isPopular: true,
    latestEpisodeLabel: 'S2 · EP 12',
    latestAiredAgo: '2h ago',
    episodes: makeEpisodes('kurotsuki', 12, BACKDROPS.eclipse, [
      'Ashen Meridian',
      'The Obsidian Contract',
      'Hollow Choir',
      'Rain Over District Nine',
      'Severed Sigil',
      'Glass Sanctuary',
      'Velvet Voltage',
      'Before Totality',
      'Crimson Interference',
      'Crown of Static',
      'Echoes in the Rift',
      'Eclipse Protocol',
    ]),
  },
  {
    id: 'neon-shinjuku-2099',
    title: 'Neon Shinjuku 2099',
    japaneseTitle: 'ネオン新宿 2099',
    type: 'series',
    tagline: 'Memories are currency. Ghosts never pay twice.',
    synopsis:
      'A rogue neural courier uncovers a synthetic afterlife buried inside Shinjuku’s orbital transit grid, forcing her to outrun corporate Valkyries.',
    year: 2026,
    rating: 'TV-MA',
    score: 8.9,
    studio: 'Kurogane Works',
    status: 'Airing',
    genres: ['Cyberpunk', 'Sci-Fi', 'Thriller'],
    poster: POSTERS.cyber,
    backdrop: BACKDROPS.cyber,
    seasons: 1,
    totalEpisodes: 12,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese', 'German'],
    cast: ['Akira Vance', 'Hana Sato', 'Zero-9', 'Kenji Watanabe'],
    trendingRank: 2,
    isFeatured: true,
    isPopular: true,
    latestEpisodeLabel: 'S1 · EP 09',
    latestAiredAgo: '5h ago',
    episodes: makeEpisodes('shinjuku', 9, BACKDROPS.cyber, [
      'Signal in the Fog',
      'Ghost Firmware',
      'Sublevel Mirage',
      'Chrome Serenade',
      'Blackout Protocol',
      'Overclocked Heart',
      'Proxy Sanctuary',
      'Orbital Drift',
      'Midnight Packet',
    ]),
  },
  {
    id: 'crimson-blade-chronicles',
    title: 'Crimson Blade: Ash & Ember',
    japaneseTitle: '紅蓮の刃：灰と燼',
    type: 'series',
    tagline: 'One spark can rekindle a fallen empire.',
    synopsis:
      'After the Vermilion Clan is erased in a single night, twin duelists walk opposite paths—one seeking vengeance, the other absolution.',
    year: 2025,
    rating: 'TV-14',
    score: 9.0,
    studio: 'Aether Animation',
    status: 'Completed',
    genres: ['Action', 'Shonen', 'Drama'],
    poster: POSTERS.crimson,
    backdrop: BACKDROPS.crimson,
    seasons: 3,
    totalEpisodes: 36,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese', 'Portuguese'],
    cast: ['Haruto Kurosawa', 'Mei Lin', 'Daichi Fujimoto'],
    trendingRank: 3,
    isFeatured: true,
    isPopular: true,
    latestEpisodeLabel: 'S3 · EP 12',
    latestAiredAgo: '1d ago',
    episodes: makeEpisodes('crimson', 12, BACKDROPS.crimson, [
      'Embers of Dawn',
      'Dual Edge',
      'Shattered Courtyard',
      'Iron Blossom',
      'The Seventh Forge',
      'Scarlet Tempest',
      'Ashen Oath',
      'Winter Citadel',
      'Bell of Dawn',
      'Twin Shadows',
      'Final Ignition',
      'Ash & Ember',
    ]),
  },
  {
    id: 'astral-horizon',
    title: 'Astral Horizon: Starlight Choir',
    japaneseTitle: '星界ホライズン',
    type: 'series',
    tagline: 'Beyond the violet nebula, silence sings.',
    synopsis:
      'An exploratory academy aboard a drifting cathedral-ship decodes ancient harmonic beacons that bend time and memory across star systems.',
    year: 2026,
    rating: 'TV-PG',
    score: 8.7,
    studio: 'Lumina Lab',
    status: 'Airing',
    genres: ['Sci-Fi', 'Mystery', 'Romance'],
    poster: POSTERS.astral,
    backdrop: BACKDROPS.astral,
    seasons: 1,
    totalEpisodes: 16,
    audioTracks: ['Japanese (Original)'],
    subtitleLanguages: ['English', 'Japanese', 'French'],
    cast: ['Celeste Hayashi', 'Noa Mizuki', 'Toma Aoki'],
    trendingRank: 4,
    isPopular: true,
    latestEpisodeLabel: 'S1 · EP 07',
    latestAiredAgo: '9h ago',
    episodes: makeEpisodes('astral', 7, BACKDROPS.astral, [
      'First Resonance',
      'Driftwood Orbit',
      'Violet Meridian',
      'Paper Telescope',
      'Chorus of Glass',
      'Solaris Waltz',
      'Horizon Gate',
    ]),
  },
  {
    id: 'valkyrie-requiem',
    title: 'Valkyrie Requiem',
    japaneseTitle: 'ヴァルキリー鎮魂歌',
    type: 'series',
    tagline: 'Steel wings forged from shattered constellations.',
    synopsis:
      'High above cloud-choked ruins, elite mecha pilots synchronize with relic cores that slowly rewrite their own memories with each sortie.',
    year: 2025,
    rating: 'TV-14',
    score: 8.6,
    studio: 'IronLotus',
    status: 'Completed',
    genres: ['Mecha', 'Action', 'Sci-Fi'],
    poster: POSTERS.valkyrie,
    backdrop: BACKDROPS.eclipse,
    seasons: 1,
    totalEpisodes: 12,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese'],
    cast: ['Reina Frost', 'Kojiro Tachibana'],
    trendingRank: 5,
    isPopular: true,
    latestEpisodeLabel: 'S1 · EP 12',
    latestAiredAgo: '3d ago',
    episodes: makeEpisodes('valkyrie', 12, BACKDROPS.eclipse, [
      'Launch Sequence',
      'Stratosphere Tear',
      'Wing Zero-Two',
      'Silent Hangar',
    ]),
  },
  {
    id: 'abyssal-lanterns',
    title: 'Abyssal Lanterns',
    japaneseTitle: '深淵の灯籠',
    type: 'series',
    tagline: 'Every depth keeps a promise.',
    synopsis:
      'Cartographers descending into a bioluminescent ocean trench discover sunken shrines where time flows backward.',
    year: 2025,
    rating: 'TV-14',
    score: 8.8,
    studio: 'Tidepool Pictures',
    status: 'Completed',
    genres: ['Mystery', 'Dark Fantasy'],
    poster: POSTERS.abyss,
    backdrop: BACKDROPS.astral,
    seasons: 1,
    totalEpisodes: 10,
    audioTracks: ['Japanese (Original)'],
    subtitleLanguages: ['English', 'Japanese', 'Spanish'],
    cast: ['Mio Sakurai', 'Riku Hasegawa'],
    trendingRank: 6,
    isPopular: true,
    episodes: makeEpisodes('abyss', 10, BACKDROPS.astral, [
      'Descent at Dusk',
      'Lantern Reef',
      'Tide of Memory',
    ]),
  },
  {
    id: 'shogun-of-mirrors',
    title: 'Shogun of Mirrors',
    japaneseTitle: '鏡の将軍',
    type: 'series',
    tagline: 'Reflections never lie—until they draw steel.',
    synopsis:
      'In a twilight Edo parallel, a blind swordsmith tracks cursed mirrors housing the spirits of betrayed warlords.',
    year: 2024,
    rating: 'TV-MA',
    score: 8.5,
    studio: 'Kurogane Works',
    status: 'Completed',
    genres: ['Action', 'Dark Fantasy', 'Supernatural'],
    poster: POSTERS.shogun,
    backdrop: BACKDROPS.crimson,
    seasons: 2,
    totalEpisodes: 24,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese'],
    cast: ['Jiro Kagenori', 'Ayame Endo'],
    isPopular: true,
    episodes: makeEpisodes('shogun', 8, BACKDROPS.crimson, [
      'Silver Reflection',
      'Shrine of Ink',
      'Broken Katana',
    ]),
  },
  {
    id: 'chrono-paradox-zero',
    title: 'Chrono Paradox: Hourglass',
    japaneseTitle: 'クロノ・パラドクス',
    type: 'series',
    tagline: 'Twelve seconds can unmake a century.',
    synopsis:
      'A watchmaker’s apprentice discovers a pocket chronometer that loops the final twelve seconds before catastrophic timelines collide.',
    year: 2026,
    rating: 'TV-14',
    score: 8.4,
    studio: 'Lumina Lab',
    status: 'Airing',
    genres: ['Sci-Fi', 'Mystery', 'Thriller'],
    poster: POSTERS.chrono,
    backdrop: BACKDROPS.cyber,
    seasons: 1,
    totalEpisodes: 12,
    audioTracks: ['Japanese (Original)'],
    subtitleLanguages: ['English', 'Japanese'],
    cast: ['Subaru Minami', 'Eriko Shin'],
    latestEpisodeLabel: 'S1 · EP 05',
    latestAiredAgo: '14h ago',
    episodes: makeEpisodes('chrono', 5, BACKDROPS.cyber, [
      'Tick Zero',
      'Bent Pendulum',
      'Glass Belltower',
      'Twelve Seconds',
      'Fractured Noon',
    ]),
  },
  {
    id: 'phantom-frequency',
    title: 'Phantom Frequency',
    japaneseTitle: 'ファントム周波数',
    type: 'series',
    tagline: 'Tune into 88.9 MHz after midnight.',
    synopsis:
      'A pirate radio host accidentally broadcasts across parallel Tokyos, connecting estranged siblings separated by a dimensional rift.',
    year: 2025,
    rating: 'TV-14',
    score: 8.3,
    studio: 'Studio Vesper',
    status: 'Completed',
    genres: ['Mystery', 'Cyberpunk', 'Drama'],
    poster: POSTERS.phantom,
    backdrop: BACKDROPS.cyber,
    seasons: 1,
    totalEpisodes: 12,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese'],
    cast: ['Kana Yuzuki', 'Ryo Narita'],
    episodes: makeEpisodes('phantom', 6, BACKDROPS.cyber, [
      'Carrier Wave',
      'Static Bloom',
      'Night Broadcast',
    ]),
  },
  {
    id: 'aurora-nocturne',
    title: 'Aurora Nocturne',
    japaneseTitle: 'オーロラ夜想曲',
    type: 'series',
    tagline: 'Two violins beneath a collapsing sky.',
    synopsis:
      'During an eternal polar winter, two rival conservatory prodigies compose a duet rumored to awaken dormant aurora spirits.',
    year: 2024,
    rating: 'TV-PG',
    score: 8.6,
    studio: 'Tidepool Pictures',
    status: 'Completed',
    genres: ['Romance', 'Drama'],
    poster: POSTERS.aurora,
    backdrop: BACKDROPS.astral,
    seasons: 1,
    totalEpisodes: 12,
    audioTracks: ['Japanese (Original)'],
    subtitleLanguages: ['English', 'Japanese', 'Korean'],
    cast: ['Yui Nagase', 'Haru Fujita'],
    isPopular: true,
    episodes: makeEpisodes('aurora', 6, BACKDROPS.astral, [
      'First Bowstring',
      'Frost Prelude',
      'Curtain of Violet',
    ]),
  },
  // Anime Movies
  {
    id: 'movie-solstice-zero',
    title: 'Solstice Zero: The Violet Ark',
    japaneseTitle: '劇場版 ソルスティス・ゼロ',
    type: 'movie',
    tagline: 'A theatrical odyssey across the edge of memory.',
    synopsis:
      'When the orbital Ark begins falling toward Neo-Kyoto, two estranged pilots have ninety minutes to synchronize the core and rewrite humanity’s final transmission.',
    year: 2026,
    rating: 'PG-13',
    score: 9.4,
    studio: 'Studio Vesper',
    status: 'Film',
    runtime: '2h 14m',
    genres: ['Sci-Fi', 'Action', 'Drama'],
    poster: POSTERS.movieZero,
    backdrop: BACKDROPS.movieZero,
    audioTracks: ['Japanese (Dolby Atmos)', 'English Dub (5.1)'],
    subtitleLanguages: ['English', 'Japanese', 'Spanish', 'French'],
    cast: ['Ren Takahashi', 'Soraia Vance', 'Kenji Watanabe'],
    isPopular: true,
    episodes: [
      {
        id: 'movie-solstice-zero-feature',
        number: 1,
        title: 'Full Feature Film',
        duration: '2h 14m',
        synopsis: 'The complete theatrical cut in 4K HDR master.',
        thumbnail: BACKDROPS.movieZero,
      },
    ],
  },
  {
    id: 'movie-kyoto-twilight',
    title: 'Lanterns of Kyoto Twilight',
    japaneseTitle: '京都黄昏の灯',
    type: 'movie',
    tagline: 'Some promises survive centuries.',
    synopsis:
      'An archivist restoring century-old woodblock prints steps into an autumn twilight where past and present Kyoto intersect for a single night.',
    year: 2025,
    rating: 'PG',
    score: 9.1,
    studio: 'Tidepool Pictures',
    status: 'Film',
    runtime: '1h 52m',
    genres: ['Romance', 'Supernatural', 'Drama'],
    poster: POSTERS.movieKyoto,
    backdrop: BACKDROPS.movieKyoto,
    audioTracks: ['Japanese (Original)', 'English Dub'],
    subtitleLanguages: ['English', 'Japanese'],
    cast: ['Mio Sakurai', 'Haru Fujita'],
    isPopular: true,
    episodes: [
      {
        id: 'movie-kyoto-twilight-feature',
        number: 1,
        title: 'Full Feature Film',
        duration: '1h 52m',
        synopsis: 'Theatrical release with remastered orchestral score.',
        thumbnail: BACKDROPS.movieKyoto,
      },
    ],
  },
];

export const INITIAL_CONTINUE_WATCHING: ContinueWatchingItem[] = [
  {
    animeId: 'kurotsuki-eclipse',
    episodeNumber: 11,
    episodeTitle: 'Echoes in the Rift',
    progress: 0.72,
    remainingLabel: '7m left',
  },
  {
    animeId: 'neon-shinjuku-2099',
    episodeNumber: 8,
    episodeTitle: 'Orbital Drift',
    progress: 0.44,
    remainingLabel: '13m left',
  },
  {
    animeId: 'movie-solstice-zero',
    episodeNumber: 1,
    episodeTitle: 'Feature Film',
    progress: 0.31,
    remainingLabel: '1h 32m left',
  },
  {
    animeId: 'astral-horizon',
    episodeNumber: 6,
    episodeTitle: 'Solaris Waltz',
    progress: 0.85,
    remainingLabel: '4m left',
  },
];

export const POPULAR_GENRES: GenreItem[] = [
  { id: 'action', name: 'Action', subtitle: 'High-stakes battles', accent: '#F47521', count: 42 },
  { id: 'dark-fantasy', name: 'Dark Fantasy', subtitle: 'Cursed realms & oaths', accent: '#E11D48', count: 29 },
  { id: 'cyberpunk', name: 'Cyberpunk', subtitle: 'Neon & neural grids', accent: '#0EA5E9', count: 18 },
  { id: 'sci-fi', name: 'Sci-Fi', subtitle: 'Orbital odysseys', accent: '#3B82F6', count: 31 },
  { id: 'shonen', name: 'Shonen', subtitle: 'Rivalries & grit', accent: '#F59E0B', count: 36 },
  { id: 'mystery', name: 'Mystery', subtitle: 'Fractured timelines', accent: '#10B981', count: 24 },
  { id: 'romance', name: 'Romance', subtitle: 'Starlight & drama', accent: '#EC4899', count: 21 },
  { id: 'mecha', name: 'Mecha', subtitle: 'Relic frames', accent: '#14B8A6', count: 14 },
];

export const INITIAL_PROVIDERS: StreamingProvider[] = [
  {
    id: 'prov-anicore',
    name: 'AniCore Edge CDN',
    shortCode: 'AC',
    baseUrl: 'https://edge.anicore.mock/v2/streams',
    protocol: 'HLS',
    responseSchema: 'aniflix-hls-v2',
    region: 'Tokyo · Global Anycast',
    apiKeyMasked: 'ani_live_••••94a2',
    enabled: true,
    priority: 1,
    latencyMs: 38,
    status: 'online',
    supports4K: true,
    supportsSub: true,
    supportsDub: true,
    setupMode: 'quick',
    isPrivate: true,
  },
  {
    id: 'prov-kurostream',
    name: 'KuroStream Relay',
    shortCode: 'KS',
    baseUrl: 'https://relay.kurostream.mock/hls',
    protocol: 'M3U8-Proxy',
    responseSchema: 'consumet-rest-v1',
    region: 'Singapore · APAC',
    apiKeyMasked: 'kuro_key_••••31f8',
    enabled: true,
    priority: 2,
    latencyMs: 64,
    status: 'online',
    supports4K: false,
    supportsSub: true,
    supportsDub: true,
    setupMode: 'quick',
    isPrivate: true,
  },
  {
    id: 'prov-velvetdash',
    name: 'VelvetDub DASH Node',
    shortCode: 'VD',
    baseUrl: 'https://dash.velvetdub.mock/manifest',
    protocol: 'DASH',
    responseSchema: 'custom-json-map',
    region: 'Frankfurt · EU',
    apiKeyMasked: 'vdb_tok_••••77c0',
    enabled: false,
    priority: 3,
    latencyMs: 142,
    status: 'idle',
    supports4K: true,
    supportsSub: false,
    supportsDub: true,
    setupMode: 'advanced',
    isPrivate: true,
  },
];

export const QUICK_PROVIDER_PRESETS: QuickProviderPreset[] = [
  {
    id: 'preset-sakura',
    name: 'SakuraHLS Mirror',
    shortCode: 'SH',
    baseUrl: 'https://cdn.sakurahls.mock/api/v1',
    protocol: 'HLS',
    responseSchema: 'aniflix-hls-v2',
    region: 'Osaka · Auto',
    description: 'Low-latency adaptive HLS with multi-track softsubs.',
    supports4K: true,
    supportsSub: true,
    supportsDub: false,
  },
  {
    id: 'preset-obsidian',
    name: 'Obsidian 4K Vault',
    shortCode: 'OV',
    baseUrl: 'https://vault.obsidian.mock/streams',
    protocol: 'DASH',
    responseSchema: 'consumet-rest-v1',
    region: 'US-West · Anycast',
    description: 'High-bitrate theatrical movie & remaster node.',
    supports4K: true,
    supportsSub: true,
    supportsDub: true,
  },
  {
    id: 'preset-nova',
    name: 'NovaSub FastProxy',
    shortCode: 'NP',
    baseUrl: 'https://proxy.novasub.mock/m3u8',
    protocol: 'M3U8-Proxy',
    responseSchema: 'custom-json-map',
    region: 'Global Edge',
    description: 'Lightweight fallback mirror for simulcast episodes.',
    supports4K: false,
    supportsSub: true,
    supportsDub: true,
  },
];

export function getAnimeById(id: string | undefined): AnimeItem | undefined {
  return ANIME_CATALOG.find((item) => item.id === id);
}

export function getFeaturedAnime(): AnimeItem[] {
  return ANIME_CATALOG.filter((item) => item.isFeatured);
}

export function getTrendingAnime(): AnimeItem[] {
  return ANIME_CATALOG.filter((item) => typeof item.trendingRank === 'number').sort(
    (a, b) => (a.trendingRank ?? 99) - (b.trendingRank ?? 99)
  );
}

export function getPopularAnime(): AnimeItem[] {
  return ANIME_CATALOG.filter((item) => item.isPopular && item.type === 'series');
}

export function getLatestEpisodes(): AnimeItem[] {
  return ANIME_CATALOG.filter((item) => Boolean(item.latestEpisodeLabel));
}

export function getAnimeMovies(): AnimeItem[] {
  return ANIME_CATALOG.filter((item) => item.type === 'movie');
}

export function getRecentlyAddedAnime(): AnimeItem[] {
  return [...ANIME_CATALOG]
    .filter((item) => item.type === 'series')
    .sort((a, b) => b.year - a.year || b.score - a.score)
    .slice(0, 6);
}

export function getRecommendedAnime(): AnimeItem[] {
  return [...ANIME_CATALOG]
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
}
