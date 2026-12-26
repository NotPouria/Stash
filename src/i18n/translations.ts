import type { PositionId, PrimaryAttribute, RankBracketKey } from '../types/builds';
import type { TierRank, TierSortMode } from '../utils/tierList';

export type Language = 'en' | 'ru' | 'fa';

export interface Translations {
  // Header & Navigation
  backToHeroes: string;
  settingsAria: string;
  switchLangAria: string;
  langToggleChip: string;
  online: string;
  offline: string;
  offlineMode: string;
  patchPrefix: string;
  sample: string;
  syncing: string;
  iconsProgress: (pct: number) => string;
  offlineReady: string;
  cachedSuffix: (syncLabel: string) => string;
  refresh: string;
  refreshAria: string;
  tabHome: string;
  tabHeroes: string;
  tabTierList: string;
  tabMatches: string;
  favoriteAddAria: string;
  favoriteRemoveAria: string;
  toastFavAdded: (name: string) => string;
  toastFavRemoved: (name: string) => string;
  toastSynced: string;
  toastOfflineCache: string;

  // Loading & Errors
  couldNotLoadBuilds: string;
  retry: string;

  // Search & Filters
  searchPlaceholder: string;
  searchAria: string;
  clearSearch: string;
  filterAll: string;
  noHeroesFound: (query: string) => string;
  noHeroesHint: string;
  resetSearchFilter: string;
  noStats: string;

  // Tier List
  tierRankAria: string;
  tierRolesAria: string;
  tierAll: string;
  tierSortLabels: Record<TierSortMode, string>;
  tierSortAria: (label: string) => string;
  tierPickSuffix: string;
  tierTapHeroHint: string;
  tierHeaderLabel: (tier: TierRank) => string;
  tierNoData: (roleShort: string) => string;
  tierNoDataHint: string;
  tierMetaSubtitles: Record<TierRank, string>;
  bracketShortLabels: Record<RankBracketKey, string>;
  bracketFullLabels: Record<RankBracketKey, string>;
  tierBadgeTitle: (tier: TierRank, rank: number, bracketLabel: string) => string;
  topMetaSpotlight: string;
  heroCountPill: (count: number) => string;
  hotInPatch: (patch: string) => string;
  seeTierList: string;
  colHero: string;
  colTier: string;
  colWinRate: string;
  colPick: string;
  viewListAria: string;
  viewGridAria: string;
  tierViewGridAria: string;
  tierViewListAria: string;
  matrixHint: string;

  // Personalized Home
  homeConnectTitle: string;
  homeConnectDesc: string;
  homeConnectPlaceholder: string;
  homeConnectBtn: string;
  homeSwitchAccount: string;
  homeDisconnectAccount: string;
  homeRecentRecord: (wins: number, losses: number) => string;
  homeLast20Wr: string;
  homeFavoritesTitle: string;
  homeAddHeroBtn: string;
  homeEditFavorites: string;
  homeDoneEditing: string;
  homeFavoritesEmptyTitle: string;
  homeFavoritesEmptyDesc: string;
  homePickFavoritesBtn: string;
  homeMostPlayedTitle: string;
  homeMostPlayedHint: string;
  homePinHeroBtn: string;
  homePinnedBadge: string;
  homeMyStatsBadge: (games: number, wrPct: string) => string;
  homeSearchHeroModalTitle: string;
  homeSearchHeroPlaceholder: string;
  homeLatestMatchLabel: string;
  homeViewAllMatches: string;
  homeSearchPlaceholder: string;
  homeSearchAria: string;
  homeSearchHeroesSection: string;
  homeSearchOpenMatch: (id: number) => string;
  homeSearchOpenPlayer: (id: number) => string;
  homeSearchFindPlayer: (query: string) => string;
  homeMatchHistoryBtn: string;
  matchHistoryTitle: string;
  backToHome: string;

  // Matches Account-First & Poster Styles
  matchesSetupTitle: string;
  matchesSetupDesc: string;
  matchesSetupPlaceholder: string;
  matchesSetupBtn: string;
  matchesSearchToggleBtn: string;
  matchesLookupTitle: string;
  matchesBackToMineBtn: string;
  matchesSetAsMineBtn: string;
  matchesViewingOtherLabel: string;
  matchesAutoUpdating: string;
  posterStyleBroadcast: string;
  posterStyleStory: string;
  posterSelectPlayerLabel: string;
  posterStoryHint: string;
  posterThemeLabel: string;

  // Matches Recent Form & Quick Filters
  matchesFormTitle: string;
  matchesStreakWin: (count: number) => string;
  matchesStreakLoss: (count: number) => string;
  matchesAvgKdaLabel: string;
  matchesAvgGpmLabel: string;
  matchesAvgDurLabel: string;
  matchesFilterAll: string;
  matchesFilterWins: string;
  matchesFilterLosses: string;
  matchesFilterModeAll: string;
  matchesFilterModeRanked: string;
  matchesFilterModeTurbo: string;
  matchesFilterModeNormal: string;
  matchesFilterNoResults: string;
  matchesFilterResetBtn: string;
  matchesShowingFiltered: (shown: number, total: number) => string;
  matchesLoadingHeroHistory: (heroName: string) => string;

  // Positions & Attributes
  positions: Record<PositionId, { label: string; shortLabel: string; tag: string }>;
  attributes: Record<PrimaryAttribute, { label: string; short: string }>;
  posLowData: string;
  positionsAria: string;

  // Hero Detail
  gamesLabel: string;
  winRateLabel: string;
  roleShareLabel: string;
  roleShareShort: string;
  notCommonlyPlayed: (shortLabel: string, label: string) => string;
  lowVolumeWarning: (shortLabel: string) => string;
  insufficientDataTitle: (shortLabel: string, label: string) => string;
  primarilyPlayedAs: (heroName: string, shortLabel: string, label: string) => string;
  switchToRole: (shortLabel: string, label: string) => string;
  heroSectionsAria: string;
  heroTabItems: string;
  heroTabSkills: string;
  heroTabNeutrals: string;
  heroTabMatchups: string;
  noNeutralsForRole: string;
  noCountersForHero: string;

  // Build Paths
  buildPathsTitle: string;
  buildPathsSubtitle: (count: number) => string;
  buildPathsAria: string;
  wrShort: string;
  gamesShort: string;
  buildTags: Record<string, string>;

  // Item Progression
  itemsTitle: string;
  itemsHintWithTips: string;
  itemsHintStatsOnly: string;
  phaseStarting: string;
  phaseEarly: string;
  phaseCore: string;
  phaseLate: string;
  phaseSituational: string;
  phaseRailShort: {
    starting: string;
    early: string;
    core: string;
    late: string;
    situational: string;
  };
  maxOrderLabel: string;
  fullSkillTreeBtn: string;
  startingTotalGold: (formattedGold: string) => string;
  laneOpen: string;
  guideOrderLtr: string;
  bootsOrderLtr: string;
  timingOrderLtr: string;
  lateUpgrades: string;
  situationalCounters: string;
  avgMinute: (min: number) => string;
  pickShort: string;
  closeItemNote: string;
  guideNoteBy: (author: string) => string;
  liveItemRoleStats: (pickPct: string, winPct: string) => string;
  noExtraItemNote: string;
  hasGuideNote: string;
  winLetter: string;
  pickLetter: string;

  // Neutral Items
  neutralItemsTitle: string;
  neutralItemsSubtitle: string;

  // Skill Build
  skillBuildTitle: string;
  tapSkillForTip: string;
  skillLegendHint: string;
  hasAbilityNote: string;
  closeAbilityTip: string;
  noAbilityTipForBuild: string;
  levelLabel: (lvl: number) => string;
  levelTalentName: (lvl: number) => string;
  attributeBonusName: string;

  // Talent Tree
  talentTreeTitle: string;
  leftVsRight: string;

  // Counters
  countersTitle: string;
  countersSubtitle: string;
  counteredByTab: string;
  strongAgainstTab: string;
  bestWithTab: string;
  counteredByDesc: (heroName: string) => string;
  strongAgainstDesc: (heroName: string) => string;
  bestWithDesc: (heroName: string) => string;
  matchupDirectionAria: string;
  heroPersonalStats: (games: number, wrPct: string) => string;
  heroPersonalStatsHint: string;

  // Offline Counter-Picker & Pull-to-Refresh
  counterPickerTitle: string;
  counterPickerShortDesc: string;
  counterPickerSubtitle: string;
  counterPickerBtn: string;
  counterPickerSearchPlaceholder: string;
  counterPickerAllySearchPlaceholder: string;
  counterPickerEmptyTitle: string;
  counterPickerEmptyDesc: string;
  counterPickerSelectedLabel: (count: number, max: number) => string;
  counterPickerEnemiesTab: (count: number, max: number) => string;
  counterPickerAlliesTab: (count: number, max: number) => string;
  counterPickerClearAll: string;
  counterPickerAllRoles: string;
  counterPickerResultsCount: (count: number) => string;
  counterPickerNoResults: string;
  counterPickerPickUpTo3: string;
  counterPickerMaxSelected: (max: number) => string;
  counterPickerMyPoolToggle: string;
  counterPickerMyPoolNoResults: string;
  counterPickerVsPrefix: string;
  counterPickerWithPrefix: string;
  counterPickerEnemySummaryLabel: string;
  counterPickerAllySummaryLabel: string;
  pullToRefreshHint: string;
  releaseToRefreshHint: string;

  // Matches & Poster
  matchSearchPlaceholder: string;
  matchSearchAria: string;
  matchSearchBtn: string;
  detectedMatchId: (id: number) => string;
  detectedFriendId: (id: number) => string;
  tryAsMatchId: string;
  tryAsFriendId: string;
  pinMyIdBtn: string;
  unpinMyIdBtn: string;
  pinnedIdToast: string;
  unpinnedIdToast: string;
  exportCsvBtn: string;
  csvExportedToast: (count: number) => string;
  csvCopiedToast: string;
  exportFailedToast: string;
  playerResultsTitle: (count: number) => string;
  noPlayersFound: (query: string) => string;
  recentMatchesTitle: (count: number) => string;
  tapMatchForPoster: string;
  matchWinLabel: string;
  matchLossLabel: string;
  noPublicMatchesTitle: string;
  noPublicMatchesHint: string;
  exposePublicDataSteps: string;
  cachedMatchesTitle: string;
  availableOfflineLabel: string;
  matchesEmptyTitle: string;
  matchesEmptyDesc: string;
  loadingMatchPoster: string;
  loadingPlayerHistory: string;
  searchingPlayers: string;
  matchNotFound: (id: number) => string;
  openDotaRequestFailed: string;
  matchOfflineUnavailable: string;
  backToMatches: string;
  fitPosterBtn: string;
  zoomPosterBtn: string;
  downloadPngBtn: string;
  exportingPngBtn: string;
  sharePosterBtn: string;
  posterDownloadedToast: (filename: string) => string;
  posterSavedGalleryToast: string;
  posterSharedToast: string;
  posterFitHint: string;
  posterZoomHint: string;

  // Interactive Post-Match Screen
  postMatchTabOverview: string;
  postMatchTabGraphs: string;
  postMatchTabMapDraft: string;
  postMatchTabBuilds: string;
  postMatchPosterBtn: string;
  postMatchRadiantVictory: string;
  postMatchDireVictory: string;
  postMatchFirstBlood: string;
  postMatchScoreboardItems: string;
  postMatchScoreboardCombat: string;
  postMatchScoreboardFarm: string;
  postMatchScoreboardSupport: string;
  postMatchTapPlayerHint: string;
  postMatchMvpBadge: string;
  postMatchMostHeroDmg: string;
  postMatchMostTowerDmg: string;
  postMatchHighestNw: string;
  postMatchYouBadge: string;
  postMatchAbandonedBadge: string;
  postMatchViewHeroBuild: string;
  postMatchViewPlayerHistory: string;
  postMatchStoryCardBtn: string;
  postMatchBenchmarksTitle: string;
  postMatchBenchTopPct: (topPct: number) => string;
  postMatchItemTimingsTitle: string;
  postMatchSkillOrderTitle: string;
  postMatchNoSkillOrder: string;
  postMatchTapItemHint: string;
  postMatchBoughtAt: (min: number) => string;
  postMatchGraphGoldAdv: string;
  postMatchGraphXpAdv: string;
  postMatchGraphNetWorth: string;
  postMatchGraphScrubHint: string;
  postMatchPeakRadiant: string;
  postMatchPeakDire: string;
  postMatchUnparsedTitle: string;
  postMatchUnparsedDesc: string;
  postMatchRequestParseBtn: string;
  postMatchRequestingParseBtn: string;
  postMatchParseRequestedMsg: string;
  postMatchParseFailedMsg: string;
  postMatchTeamComparisonTitle: string;
  postMatchPlayerRankingTitle: string;
  postMatchStructuresTitle: string;
  postMatchLaneTop: string;
  postMatchLaneMid: string;
  postMatchLaneBot: string;
  postMatchDraftPicksTitle: string;
  postMatchDraftBansTitle: string;
  postMatchDraftEmpty: string;
  postMatchTimelineTitle: string;
  postMatchTimelineAll: string;
  postMatchTimelineObjectives: string;
  postMatchTimelineTeamfights: string;
  postMatchTeamfightDeaths: (count: number) => string;
  postMatchBuildsCompareHint: string;
  postMatchSupportUnparsedHint: string;
  postMatchAllPlayers: string;
  postMatchRadiant: string;
  postMatchDire: string;
  postMatchNetWorth: string;
  postMatchHeroDmg: string;
  postMatchTowerDmg: string;
  postMatchHealing: string;
  postMatchLastHits: string;
  postMatchKills: string;
  postMatchWards: string;
  postMatchDewards: string;
  postMatchStacks: string;
  postMatchStuns: string;
  postMatchBuybacks: string;
  postMatchApm: string;
  postMatchKp: string;
  postMatchLaneEff: string;
  postMatchPosterStudioTitle: string;
  postMatchBackToMatch: string;

  // Settings Modal
  settingsTitle: string;
  closeSettings: string;
  themeTitle: string;
  themeHint: string;
  themeDefaultBadge: string;
  appIconTitle: string;
  appIconHintNative: string;
  appIconHintWeb: string;
  appIconChangedNativeToast: string;
  appIconChangedWebToast: string;
  updateBannerApkTitle: (version: string, sizeLabel: string) => string;
  updateBannerWebTitle: string;
  updateBannerDismissAria: string;
  languageTitle: string;
  languageHint: string;
  langEnglish: string;
  langRussian: string;
  langPersian: string;
  offlineIconsTitle: string;
  offlineIconsReady: string;
  offlineIconsDownloading: (pct: number) => string;
  offlineIconsIdle: string;
  offlineIconsCachingBtn: (pct: number) => string;
  offlineIconsDownloadBtn: string;
  offlineIconsConnectBtn: string;
  datasetTitle: string;
  datasetPatch: string;
  datasetSource: string;
  datasetSourceStratz: string;
  datasetSourceMock: string;
  datasetHeroes: string;
  datasetLastSync: string;
  refreshingBuildsBtn: string;
  refreshBuildsNowBtn: string;
  installTip: string;
  appUpdatesTitle: string;
  appCurrentVersion: string;
  checkForUpdatesBtn: string;
  checkingUpdatesBtn: string;
  appUpToDateMsg: (versionLabel: string) => string;
  appUpdateAvailableMsg: (version: string, sizeLabel: string) => string;
  downloadUpdateApkBtn: (version: string) => string;
  apkInPlaceNote: string;
  webUpdateReadyMsg: string;
  reloadToUpdateBtn: string;
  updateOfflineMsg: string;
  updateErrorMsg: string;
}

const EN: Translations = {
  backToHeroes: 'Back to hero list',
  settingsAria: 'Settings and backup',
  switchLangAria: 'Change language',
  langToggleChip: 'EN',
  online: 'Online',
  offline: 'Offline',
  offlineMode: 'Offline Mode',
  patchPrefix: 'Patch',
  sample: 'Sample',
  syncing: 'Syncing...',
  iconsProgress: (pct) => `Icons ${pct}%`,
  offlineReady: 'Offline Ready',
  cachedSuffix: (syncLabel) => `${syncLabel} (Cached)`,
  refresh: 'Refresh',
  refreshAria: 'Refresh build data',
  tabHome: 'Home',
  tabHeroes: 'Heroes',
  tabTierList: 'Tier List',
  tabMatches: 'Matches',
  favoriteAddAria: 'Add to favorite heroes',
  favoriteRemoveAria: 'Remove from favorite heroes',
  toastFavAdded: (name) => `${name} added to Favorites`,
  toastFavRemoved: (name) => `${name} removed from Favorites`,
  toastSynced: 'Builds synced',
  toastOfflineCache: 'Offline — showing cached builds',

  couldNotLoadBuilds: 'Could not load hero builds',
  retry: 'Retry',

  searchPlaceholder: 'Search hero or AM, PA, QoP, Bara, Naix...',
  searchAria: 'Search heroes by name or abbreviation',
  clearSearch: 'Clear search',
  filterAll: 'All',
  noHeroesFound: (query) => `No heroes found${query ? ` for "${query}"` : ''}.`,
  noHeroesHint: 'Try a nickname like AM, QoP, Bara, Naix, or switch attribute filter.',
  resetSearchFilter: 'Reset search & filter',
  noStats: 'No stats',

  tierRankAria: 'Rank bracket',
  tierRolesAria: 'Tier list roles',
  tierAll: 'All',
  tierSortLabels: {
    meta: 'Meta Tier',
    winRate: 'Win Rate',
    pickRate: 'Pick Rate',
  },
  tierSortAria: (label) => `Sort by ${label}`,
  tierPickSuffix: 'pick',
  tierTapHeroHint: 'Tap hero for build',
  tierHeaderLabel: (tier) => `Tier ${tier}`,
  tierNoData: (roleShort) => `No tier data available for ${roleShort}`,
  tierNoDataHint: 'Try switching to another role or refreshing build data.',
  tierMetaSubtitles: {
    S: 'Meta Kings',
    A: 'Strong Picks',
    B: 'Solid & Reliable',
    C: 'Situational',
    D: 'Out of Meta',
  },
  bracketShortLabels: {
    low: 'Herald–Archon',
    mid: 'Legend–Ancient',
    high: 'Divine–Immortal',
  },
  bracketFullLabels: {
    low: 'Herald – Archon',
    mid: 'Legend – Ancient',
    high: 'Divine – Immortal',
  },
  tierBadgeTitle: (tier, rank, bracketLabel) =>
    `Tier ${tier} (#${rank}) in ${bracketLabel}`,
  topMetaSpotlight: 'Top Meta Picks',
  heroCountPill: (count) => `${count} heroes`,
  hotInPatch: (patch) => `Meta Movers · ${patch}`,
  seeTierList: 'Tier List',
  colHero: 'Hero',
  colTier: 'Tier',
  colWinRate: 'Win Rate',
  colPick: 'Pick',
  viewListAria: 'List view',
  viewGridAria: 'Compact grid view',
  tierViewGridAria: 'Tier list view',
  tierViewListAria: 'Categorized list view',
  matrixHint: 'Tap ability for tip · tap level for detail',

  homeConnectTitle: 'Connect Your Dota 2 Profile',
  homeConnectDesc:
    'Enter your Friend ID or in-game name once to sync your rank, recent win rate, and most-played heroes automatically.',
  homeConnectPlaceholder: 'Friend ID or Dota 2 name...',
  homeConnectBtn: 'Connect',
  homeSwitchAccount: 'Change',
  homeDisconnectAccount: 'Unlink',
  homeRecentRecord: (w, l) => `${w}W – ${l}L`,
  homeLast20Wr: 'Last 20',
  homeFavoritesTitle: 'Favorite Heroes',
  homeAddHeroBtn: 'Add Hero',
  homeEditFavorites: 'Edit',
  homeDoneEditing: 'Done',
  homeFavoritesEmptyTitle: 'Build Your Personal Hero Pool',
  homeFavoritesEmptyDesc:
    'Pin the heroes you play most for 1-tap access to their live builds, win rates, and tier rankings right when you open Stash.',
  homePickFavoritesBtn: 'Pick Favorite Heroes',
  homeMostPlayedTitle: 'Your Most Played',
  homeMostPlayedHint: 'Tap + to pin to your pool',
  homePinHeroBtn: 'Pin',
  homePinnedBadge: 'Pinned',
  homeMyStatsBadge: (games, wrPct) => `${games}g · ${wrPct}`,
  homeSearchHeroModalTitle: 'Manage Favorite Heroes',
  homeSearchHeroPlaceholder: 'Search hero or AM, PA, QoP, Bara...',
  homeLatestMatchLabel: 'Latest Match',
  homeViewAllMatches: 'All Matches',
  homeSearchPlaceholder: 'Search hero, player, Friend ID, or Match ID...',
  homeSearchAria: 'Search heroes, Dota 2 players, Friend IDs, or Match IDs',
  homeSearchHeroesSection: 'Heroes',
  homeSearchOpenMatch: (id) => `Open Match #${id}`,
  homeSearchOpenPlayer: (id) => `View Player #${id} Matches`,
  homeSearchFindPlayer: (query) => `Search Dota 2 player "${query}"`,
  homeMatchHistoryBtn: 'Match History',
  matchHistoryTitle: 'Match History',
  backToHome: 'Back to Home',

  matchesSetupTitle: 'Link Your Dota 2 Account',
  matchesSetupDesc:
    'Enter your Friend ID or in-game name once — from then on, opening Matches automatically refreshes your latest games.',
  matchesSetupPlaceholder: 'Your Friend ID or Dota 2 name...',
  matchesSetupBtn: 'Save & Load',
  matchesSearchToggleBtn: 'Search',
  matchesLookupTitle: 'Look Up Match ID or Another Player',
  matchesBackToMineBtn: 'Back to My Matches',
  matchesSetAsMineBtn: 'Set as Mine',
  matchesViewingOtherLabel: 'Viewing another player',
  matchesAutoUpdating: 'Syncing...',
  posterStyleBroadcast: 'Broadcast 16:9',
  posterStyleStory: 'Story 9:16',
  posterSelectPlayerLabel: 'Spotlight Player',
  posterStoryHint: 'Vertical 9:16 Instagram Story card — tap any player above to spotlight them.',
  posterThemeLabel: 'Poster Theme',

  matchesFormTitle: 'Recent Form',
  matchesStreakWin: (count) => `${count}W Streak`,
  matchesStreakLoss: (count) => `${count}L Streak`,
  matchesAvgKdaLabel: 'Avg KDA',
  matchesAvgGpmLabel: 'Avg GPM',
  matchesAvgDurLabel: 'Avg Time',
  matchesFilterAll: 'All',
  matchesFilterWins: 'Wins',
  matchesFilterLosses: 'Losses',
  matchesFilterModeAll: 'All Modes',
  matchesFilterModeRanked: 'Ranked',
  matchesFilterModeTurbo: 'Turbo',
  matchesFilterModeNormal: 'Normal',
  matchesFilterNoResults: 'No recent matches fit these filters.',
  matchesFilterResetBtn: 'Reset Filters',
  matchesShowingFiltered: (shown, total) => `Showing ${shown} of ${total}`,
  matchesLoadingHeroHistory: (heroName) => `Loading your ${heroName} matches...`,

  positions: {
    1: { label: 'Carry', shortLabel: 'Pos 1', tag: 'P1' },
    2: { label: 'Mid', shortLabel: 'Pos 2', tag: 'P2' },
    3: { label: 'Offlane', shortLabel: 'Pos 3', tag: 'P3' },
    4: { label: 'Soft Sup', shortLabel: 'Pos 4', tag: 'P4' },
    5: { label: 'Hard Sup', shortLabel: 'Pos 5', tag: 'P5' },
  },
  attributes: {
    str: { label: 'Strength', short: 'STR' },
    agi: { label: 'Agility', short: 'AGI' },
    int: { label: 'Intelligence', short: 'INT' },
    all: { label: 'Universal', short: 'UNI' },
  },
  posLowData: 'Low',
  positionsAria: 'Hero positions',

  gamesLabel: 'games',
  winRateLabel: 'Win Rate',
  roleShareLabel: 'Role Share',
  roleShareShort: 'Role',
  notCommonlyPlayed: (shortLabel, label) =>
    `Not commonly played in ${shortLabel} (${label}).`,
  lowVolumeWarning: (shortLabel) =>
    `Low match volume for ${shortLabel}. Stats may be noisy.`,
  insufficientDataTitle: (shortLabel, label) =>
    `Insufficient data for ${shortLabel} (${label})`,
  primarilyPlayedAs: (heroName, shortLabel, label) =>
    `${heroName} is primarily played as ${shortLabel} (${label}).`,
  switchToRole: (shortLabel, label) => `Switch to ${shortLabel} · ${label}`,
  heroSectionsAria: 'Hero build sections',
  heroTabItems: 'Items',
  heroTabSkills: 'Skills',
  heroTabNeutrals: 'Neutrals',
  heroTabMatchups: 'Matchups',
  noNeutralsForRole: 'No neutral item data available for this role yet.',
  noCountersForHero: 'No matchup data available for this hero yet.',

  buildPathsTitle: 'Build Paths',
  buildPathsSubtitle: (count) => `${count} builds · guides + live stats`,
  buildPathsAria: 'Build paths',
  wrShort: 'WR',
  gamesShort: 'games',
  buildTags: {
    Guide: 'Guide',
    Stats: 'Stats',
    Popular: 'Popular',
    Spell: 'Spell',
    Physical: 'Physical',
    Farm: 'Farm',
    Tank: 'Tank',
    Utility: 'Utility',
  },

  itemsTitle: 'Item Progression',
  itemsHintWithTips: 'Tap any item for tip & stats',
  itemsHintStatsOnly: 'Tap any item for stats',
  phaseStarting: 'Starting Items',
  phaseEarly: 'Early Game',
  phaseCore: 'Mid Game / Core',
  phaseLate: 'Late Game',
  phaseSituational: 'Situational',
  phaseRailShort: {
    starting: 'START',
    early: 'EARLY',
    core: 'CORE',
    late: 'LATE',
    situational: 'SIT.',
  },
  maxOrderLabel: 'Max Order',
  fullSkillTreeBtn: 'Lv 1–18',
  startingTotalGold: (gold) => `${gold}g total`,
  laneOpen: 'Lane open',
  guideOrderLtr: 'Guide order · left → right',
  bootsOrderLtr: 'Boots & laning · left → right',
  timingOrderLtr: 'Ordered by timing · left → right',
  lateUpgrades: 'Upgrades & luxury',
  situationalCounters: 'Matchup & counters',
  avgMinute: (min) => `Avg ~${min}m`,
  pickShort: 'Pick',
  closeItemNote: 'Close item note',
  guideNoteBy: (author) => `Guide note · ${author}`,
  liveItemRoleStats: (pickPct, winPct) =>
    `Live stats on this role: picked in ${pickPct} of games with ${winPct} win rate.`,
  noExtraItemNote: 'No extra guide note for this item.',
  hasGuideNote: 'Has guide note',
  winLetter: 'W',
  pickLetter: 'P',

  neutralItemsTitle: 'Neutral Items',
  neutralItemsSubtitle: 'Top picks by tier',

  skillBuildTitle: 'Skill Build (Lv 1–18)',
  tapSkillForTip: 'Tap skill for tip',
  skillLegendHint: 'T = Talent · + = Stats',
  hasAbilityNote: 'Has ability note',
  closeAbilityTip: 'Close ability tip',
  noAbilityTipForBuild: 'No guide note for this ability on the selected build.',
  levelLabel: (lvl) => `Level ${lvl}`,
  levelTalentName: (lvl) => `Level ${lvl} Talent`,
  attributeBonusName: 'Attribute Bonus',

  talentTreeTitle: 'Talent Tree',
  leftVsRight: 'Left vs Right',

  countersTitle: 'Matchups & Counters',
  countersSubtitle: 'STRATZ advantage',
  counteredByTab: 'Countered By',
  strongAgainstTab: 'Strong Against',
  bestWithTab: 'Best Allies',
  counteredByDesc: (heroName) =>
    `Heroes that counter ${heroName} hardest (shows ${heroName}'s win rate vs them):`,
  strongAgainstDesc: (heroName) =>
    `Heroes ${heroName} performs strongest against:`,
  bestWithDesc: (heroName) =>
    `Allies that pair best with ${heroName}:`,
  matchupDirectionAria: 'Matchup direction',
  heroPersonalStats: (games, wrPct) => `You · ${games}g · ${wrPct}`,
  heroPersonalStatsHint: 'Tap to view your matches on this hero',

  counterPickerTitle: 'Counter Picker',
  counterPickerShortDesc: 'Pick enemies & allies for instant offline draft picks',
  counterPickerSubtitle: '100% offline draft helper',
  counterPickerBtn: 'Counters',
  counterPickerSearchPlaceholder: 'Add enemy hero (AM, PA, Bara...)',
  counterPickerAllySearchPlaceholder: 'Add ally hero (CM, Axe, Mars...)',
  counterPickerEmptyTitle: 'Build Your Draft Matchup',
  counterPickerEmptyDesc:
    'Pick up to 5 enemies to counter and up to 4 allies to combo with — works completely offline.',
  counterPickerSelectedLabel: (count, max) => `Enemy Draft (${count}/${max})`,
  counterPickerEnemiesTab: (count, max) => `Enemies (${count}/${max})`,
  counterPickerAlliesTab: (count, max) => `Allies (${count}/${max})`,
  counterPickerClearAll: 'Clear all',
  counterPickerAllRoles: 'All',
  counterPickerResultsCount: (count) => `Top ${count} Draft Picks`,
  counterPickerNoResults: 'No strong picks found for this role. Try switching to All roles.',
  counterPickerPickUpTo3: '3 heroes selected — tap one to swap',
  counterPickerMaxSelected: (max) => `All ${max} slots filled — tap one to remove`,
  counterPickerMyPoolToggle: 'My Heroes',
  counterPickerMyPoolNoResults: 'None of your played heroes match this draft and role. Turn off "My Heroes" or try All roles.',
  counterPickerVsPrefix: 'vs',
  counterPickerWithPrefix: 'w/',
  counterPickerEnemySummaryLabel: 'Enemies',
  counterPickerAllySummaryLabel: 'Allies',
  pullToRefreshHint: 'Pull to refresh',
  releaseToRefreshHint: 'Release to refresh',

  matchSearchPlaceholder: 'Friend ID, player name, or Match ID...',
  matchSearchAria: 'Search Dota 2 Friend ID, player name, or Match ID',
  matchSearchBtn: 'Look Up',
  detectedMatchId: (id) => `Detected Match #${id}`,
  detectedFriendId: (id) => `Detected Friend ID #${id}`,
  tryAsMatchId: 'Open as Match ID',
  tryAsFriendId: 'Search as Friend ID',
  pinMyIdBtn: 'Pin My ID',
  unpinMyIdBtn: 'Unpin',
  pinnedIdToast: 'Friend ID pinned for 1-tap access',
  unpinnedIdToast: 'Pinned Friend ID removed',
  exportCsvBtn: 'Export CSV',
  csvExportedToast: (count) => `Exported ${count} matches to CSV`,
  csvCopiedToast: 'Match history CSV copied to clipboard',
  exportFailedToast: 'Export failed — please try again',
  playerResultsTitle: (count) => `Matching Players (${count})`,
  noPlayersFound: (query) => `No Dota 2 players found for "${query}".`,
  recentMatchesTitle: (count) => `Recent Matches (${count})`,
  tapMatchForPoster: 'Tap match for details',
  matchWinLabel: 'WIN',
  matchLossLabel: 'LOSS',
  noPublicMatchesTitle: 'No Public Matches Found',
  noPublicMatchesHint:
    'This profile has no recent public matches visible on OpenDota. To share your match history, enable public match data inside Dota 2:',
  exposePublicDataSteps: 'Dota 2 → Settings → Social → Expose Public Match Data',
  cachedMatchesTitle: 'Saved Match Posters',
  availableOfflineLabel: 'Opens offline',
  matchesEmptyTitle: 'Esports Match Summary Posters',
  matchesEmptyDesc:
    'Enter your Dota 2 Friend ID, in-game name, or a Match ID to browse match history via OpenDota and generate a crisp 16:9 broadcast summary PNG.',
  loadingMatchPoster: 'Loading match telemetry from OpenDota...',
  loadingPlayerHistory: 'Loading player match history...',
  searchingPlayers: 'Searching OpenDota players...',
  matchNotFound: (id) => `Match #${id} was not found on OpenDota.`,
  openDotaRequestFailed: 'Could not reach OpenDota right now. Please try again in a moment.',
  matchOfflineUnavailable: 'You are offline and this match is not cached on your device yet.',
  backToMatches: 'Matches',
  fitPosterBtn: 'Fit',
  zoomPosterBtn: 'Zoom',
  downloadPngBtn: 'Download',
  exportingPngBtn: 'Rendering...',
  sharePosterBtn: 'Share',
  posterDownloadedToast: (filename) => `Saved ${filename}`,
  posterSavedGalleryToast: 'Saved poster to Gallery (Pictures/Stash)',
  posterSharedToast: 'Match poster shared',
  posterFitHint: 'Tap Zoom to inspect items & minimap up close, or Download for 2× HD PNG.',
  posterZoomHint: 'Swipe horizontally to inspect the full 16:9 broadcast poster.',

  postMatchTabOverview: 'Overview',
  postMatchTabGraphs: 'Graphs',
  postMatchTabMapDraft: 'Map & Draft',
  postMatchTabBuilds: 'Builds',
  postMatchPosterBtn: 'Summary PNG',
  postMatchRadiantVictory: 'Radiant Victory',
  postMatchDireVictory: 'Dire Victory',
  postMatchFirstBlood: 'First Blood',
  postMatchScoreboardItems: 'Items',
  postMatchScoreboardCombat: 'Combat',
  postMatchScoreboardFarm: 'Farm',
  postMatchScoreboardSupport: 'Support',
  postMatchTapPlayerHint: 'Tap any player for full stats, benchmarks & skill build',
  postMatchMvpBadge: 'MVP',
  postMatchMostHeroDmg: 'Top Hero Dmg',
  postMatchMostTowerDmg: 'Top Tower Dmg',
  postMatchHighestNw: 'Richest',
  postMatchYouBadge: 'YOU',
  postMatchAbandonedBadge: 'Abandoned',
  postMatchViewHeroBuild: 'Hero Build',
  postMatchViewPlayerHistory: 'Matches',
  postMatchStoryCardBtn: 'Story 9:16',
  postMatchBenchmarksTitle: 'Hero Benchmarks',
  postMatchBenchTopPct: (topPct) => `Top ${topPct}%`,
  postMatchItemTimingsTitle: 'Item Purchase Timeline',
  postMatchSkillOrderTitle: 'Skill Build Taken (Lv 1–18)',
  postMatchNoSkillOrder: 'Skill upgrade order was not recorded for this player.',
  postMatchTapItemHint: 'Tap any item icon to see its name & timing',
  postMatchBoughtAt: (min) => `Bought @ ${min}m`,
  postMatchGraphGoldAdv: 'Gold Adv',
  postMatchGraphXpAdv: 'XP Adv',
  postMatchGraphNetWorth: 'Net Worth',
  postMatchGraphScrubHint: 'Tap or drag across the graph to inspect any minute',
  postMatchPeakRadiant: 'Peak Radiant',
  postMatchPeakDire: 'Peak Dire',
  postMatchUnparsedTitle: 'Minute-by-Minute Replay Not Parsed Yet',
  postMatchUnparsedDesc:
    'OpenDota has not parsed this replay yet, so Gold/XP graphs, wards, and item timings are unavailable. Request a free parse and refresh in ~1 minute.',
  postMatchRequestParseBtn: 'Request Replay Analysis',
  postMatchRequestingParseBtn: 'Requesting...',
  postMatchParseRequestedMsg:
    'Analysis requested! OpenDota usually finishes in 1–2 minutes — tap Refresh above.',
  postMatchParseFailedMsg: 'Could not request analysis right now. Try again shortly.',
  postMatchTeamComparisonTitle: 'Team Comparison',
  postMatchPlayerRankingTitle: 'Player Breakdown',
  postMatchStructuresTitle: 'Buildings & Map State',
  postMatchLaneTop: 'Top',
  postMatchLaneMid: 'Mid',
  postMatchLaneBot: 'Bot',
  postMatchDraftPicksTitle: 'Draft Pick Order',
  postMatchDraftBansTitle: 'Banned Heroes',
  postMatchDraftEmpty: 'Draft pick/ban order was not recorded for this match mode.',
  postMatchTimelineTitle: 'Match Events & Teamfights',
  postMatchTimelineAll: 'All',
  postMatchTimelineObjectives: 'Objectives',
  postMatchTimelineTeamfights: 'Teamfights',
  postMatchTeamfightDeaths: (count) => `${count} deaths`,
  postMatchBuildsCompareHint: 'Tap any hero to open their recommended Stash build',
  postMatchSupportUnparsedHint: 'Wards, stacks & stuns require a parsed replay',
  postMatchAllPlayers: 'All 10',
  postMatchRadiant: 'Radiant',
  postMatchDire: 'Dire',
  postMatchNetWorth: 'Net Worth',
  postMatchHeroDmg: 'Hero Dmg',
  postMatchTowerDmg: 'Tower Dmg',
  postMatchHealing: 'Healing',
  postMatchLastHits: 'Last Hits',
  postMatchKills: 'Kills',
  postMatchWards: 'Obs / Sen',
  postMatchDewards: 'Dewards',
  postMatchStacks: 'Stacks',
  postMatchStuns: 'Stuns',
  postMatchBuybacks: 'Buybacks',
  postMatchApm: 'APM',
  postMatchKp: 'KP',
  postMatchLaneEff: 'Lane Eff',
  postMatchPosterStudioTitle: 'Match Poster PNG',
  postMatchBackToMatch: 'Back to Match',

  settingsTitle: 'Stash Settings',
  closeSettings: 'Close settings',
  themeTitle: 'Appearance Theme',
  themeHint: 'Choose your favorite look — saved offline on this device.',
  themeDefaultBadge: 'Default',
  appIconTitle: 'App Icon',
  appIconHintNative: 'Launcher icon switches in a few seconds — your data stays safe.',
  appIconHintWeb: 'Updates the Stash icon in the header and browser tab.',
  appIconChangedNativeToast: 'App icon updated — home screen refreshes shortly',
  appIconChangedWebToast: 'App icon updated',
  updateBannerApkTitle: (ver, size) =>
    `Stash v${ver} is ready${size ? ` (${size})` : ''}`,
  updateBannerWebTitle: 'A newer version of Stash is ready',
  updateBannerDismissAria: 'Dismiss update notice',
  languageTitle: 'Language / Язык / زبان',
  languageHint:
    'Switch the app interface between English, Russian, and Persian anytime — works offline.',
  langEnglish: 'English',
  langRussian: 'Русский',
  langPersian: 'فارسی',
  offlineIconsTitle: 'Offline Icons Pack',
  offlineIconsReady:
    'All hero, item, and ability icons are saved on this device for instant offline viewing.',
  offlineIconsDownloading: (pct) =>
    `Downloading hero, item & ability icons in the background (${pct}%)...`,
  offlineIconsIdle:
    'Downloads all hero, item, and ability icons once so every page works offline.',
  offlineIconsCachingBtn: (pct) => `Caching Icons (${pct}%)...`,
  offlineIconsDownloadBtn: 'Download All Icons Now',
  offlineIconsConnectBtn: 'Connect to Internet to Download',
  datasetTitle: 'Build Dataset',
  datasetPatch: 'Patch',
  datasetSource: 'Source',
  datasetSourceStratz: 'STRATZ Daily',
  datasetSourceMock: 'Sample Data',
  datasetHeroes: 'Heroes',
  datasetLastSync: 'Last Sync',
  refreshingBuildsBtn: 'Refreshing builds...',
  refreshBuildsNowBtn: 'Refresh Builds Now',
  installTip:
    'Install Stash from your Android browser menu for instant offline access and full-screen AMOLED viewing beside your keyboard.',
  appUpdatesTitle: 'App Updates',
  appCurrentVersion: 'Installed Version',
  checkForUpdatesBtn: 'Check for Updates',
  checkingUpdatesBtn: 'Checking for updates...',
  appUpToDateMsg: (ver) => `You're up to date (${ver}).`,
  appUpdateAvailableMsg: (ver, size) =>
    `New version v${ver} is available${size ? ` (${size})` : ''}!`,
  downloadUpdateApkBtn: (ver) => `Download Update (v${ver})`,
  apkInPlaceNote:
    'Installs directly over your current app — your theme, language, and account stay safe.',
  webUpdateReadyMsg: 'A newer version of Stash is ready.',
  reloadToUpdateBtn: 'Reload & Update Now',
  updateOfflineMsg: 'Connect to the internet to check for updates.',
  updateErrorMsg: 'Could not check for updates right now. Please try again.',
};

const FA: Translations = {
  backToHeroes: 'بازگشت به لیست هیروها',
  settingsAria: 'تنظیمات و پشتیبان‌گیری',
  switchLangAria: 'تغییر زبان برنامه',
  langToggleChip: 'فا',
  online: 'آنلاین',
  offline: 'آفلاین',
  offlineMode: 'حالت آفلاین',
  patchPrefix: 'پچ',
  sample: 'نمونه',
  syncing: 'بروزرسانی...',
  iconsProgress: (pct) => `آیکون‌ها ${pct}%`,
  offlineReady: 'آماده آفلاین',
  cachedSuffix: (syncLabel) => `${syncLabel} (ذخیره‌شده)`,
  refresh: 'بروزرسانی',
  refreshAria: 'بروزرسانی بیلدها',
  tabHome: 'خانه',
  tabHeroes: 'هیروها',
  tabTierList: 'تیر لیست',
  tabMatches: 'مسابقه‌ها',
  favoriteAddAria: 'افزودن به هیروهای محبوب',
  favoriteRemoveAria: 'حذف از هیروهای محبوب',
  toastFavAdded: (name) => `${name} به هیروهای محبوب اضافه شد`,
  toastFavRemoved: (name) => `${name} از هیروهای محبوب حذف شد`,
  toastSynced: 'بیلدها بروزرسانی شدند',
  toastOfflineCache: 'آفلاین — نمایش بیلدهای ذخیره‌شده',

  couldNotLoadBuilds: 'بارگذاری بیلدها ممکن نشد',
  retry: 'تلاش مجدد',

  searchPlaceholder: 'جستجوی هیرو... مثلاً AM، ریکی، PA، بارا',
  searchAria: 'جستجوی هیرو با نام انگلیسی، مخفف یا فارسی',
  clearSearch: 'پاک کردن جستجو',
  filterAll: 'همه',
  noHeroesFound: (query) =>
    `هیرویی${query ? ` برای «${query}»` : ''} پیدا نشد.`,
  noHeroesHint: 'نام فارسی یا مخففی مثل AM، ریکی، QoP، بارا را امتحان کنید یا فیلتر را عوض کنید.',
  resetSearchFilter: 'پاک کردن جستجو و فیلتر',
  noStats: 'بدون آمار',

  tierRankAria: 'بازه رنک',
  tierRolesAria: 'پوزیشن‌های تیر لیست',
  tierAll: 'همه',
  tierSortLabels: {
    meta: 'رتبه متا',
    winRate: 'نرخ برد',
    pickRate: 'میزان پیک',
  },
  tierSortAria: (label) => `مرتب‌سازی بر اساس ${label}`,
  tierPickSuffix: 'پیک',
  tierTapHeroHint: 'برای بیلد لمس کنید',
  tierHeaderLabel: (tier) => `تایر ${tier}`,
  tierNoData: (roleShort) => `آماری برای ${roleShort} ثبت نشده`,
  tierNoDataHint: 'نقش دیگری انتخاب کنید یا بیلدها را بروزرسانی کنید.',
  tierMetaSubtitles: {
    S: 'قوی‌ترین متا',
    A: 'انتخاب عالی',
    B: 'مطمئن و پایدار',
    C: 'موقعیتی',
    D: 'ضعیف در متا',
  },
  bracketShortLabels: {
    low: 'Herald–Archon',
    mid: 'Legend–Ancient',
    high: 'Divine–Immortal',
  },
  bracketFullLabels: {
    low: 'رنک پایین (Herald – Archon)',
    mid: 'رنک متوسط (Legend – Ancient)',
    high: 'رنک بالا (Divine – Immortal)',
  },
  tierBadgeTitle: (tier, rank, bracketLabel) =>
    `تایر ${tier} (رتبه #${rank}) در ${bracketLabel}`,
  topMetaSpotlight: 'برترین‌های متا',
  heroCountPill: (count) => `${count} هیرو`,
  hotInPatch: (patch) => `داغ‌ترین‌های پچ ${patch}`,
  seeTierList: 'تیر لیست',
  colHero: 'هیرو',
  colTier: 'تایر',
  colWinRate: 'نرخ برد',
  colPick: 'پیک',
  viewListAria: 'نمایش لیستی',
  viewGridAria: 'نمایش شبکه‌ای فشرده',
  tierViewGridAria: 'نمای تیر لیست',
  tierViewListAria: 'نمای لیستی دسته‌بندی‌شده',
  matrixHint: 'برای نکته روی آیکون اسکیل لمس کنید',

  homeConnectTitle: 'اتصال پروفایل دوتا ۲ شما',
  homeConnectDesc:
    'یک بار آیدی فرند یا نام داخل بازی را وارد کنید تا رنک، نرخ برد اخیر و هیروهای پرکاربردتان همیشه خودکار نمایش داده شود.',
  homeConnectPlaceholder: 'آیدی فرند یا نام بازیکن...',
  homeConnectBtn: 'اتصال',
  homeSwitchAccount: 'تغییر اکانت',
  homeDisconnectAccount: 'قطع اتصال',
  homeRecentRecord: (w, l) => `${w} برد – ${l} باخت`,
  homeLast20Wr: '۲۰ بازی اخیر',
  homeFavoritesTitle: 'هیروهای محبوب من',
  homeAddHeroBtn: 'افزودن هیرو',
  homeEditFavorites: 'ویرایش',
  homeDoneEditing: 'انجام شد',
  homeFavoritesEmptyTitle: 'لیست هیروهای محبوب خودت را بساز',
  homeFavoritesEmptyDesc:
    'هیروهایی که بیشتر بازی می‌کنی اینجا اضافه کن تا هر وقت Stash را باز می‌کنی با یک لمس مستقیم وارد بیلدشان شوی.',
  homePickFavoritesBtn: 'انتخاب هیروهای محبوب',
  homeMostPlayedTitle: 'پربازی‌ترین هیروهای شما',
  homeMostPlayedHint: 'برای افزودن به محبوب‌ها + بزنید',
  homePinHeroBtn: 'افزودن',
  homePinnedBadge: 'محبوب',
  homeMyStatsBadge: (games, wrPct) => `${games} بازی · ${wrPct}`,
  homeSearchHeroModalTitle: 'مدیریت هیروهای محبوب',
  homeSearchHeroPlaceholder: 'جستجوی هیرو... مثلاً AM، ریکی، PA',
  homeLatestMatchLabel: 'آخرین مسابقه',
  homeViewAllMatches: 'همه مسابقه‌ها',
  homeSearchPlaceholder: 'جستجوی هیرو، بازیکن، آیدی فرند یا شماره مچ...',
  homeSearchAria: 'جستجوی هیرو، بازیکن دوتا ۲، آیدی فرند یا شماره مچ',
  homeSearchHeroesSection: 'هیروها',
  homeSearchOpenMatch: (id) => `باز کردن جزئیات مچ #${id}`,
  homeSearchOpenPlayer: (id) => `مشاهده بازی‌های بازیکن #${id}`,
  homeSearchFindPlayer: (query) => `جستجوی بازیکن «${query}» در OpenDota`,
  homeMatchHistoryBtn: 'تاریخچه بازی‌ها',
  matchHistoryTitle: 'تاریخچه بازی‌ها',
  backToHome: 'بازگشت به خانه',

  matchesSetupTitle: 'اتصال اکانت دوتا ۲',
  matchesSetupDesc:
    'فقط یک بار آیدی فرند یا نام خود را وارد کنید؛ از این به بعد هر وقت وارد تب مسابقه‌ها شوید، آخرین بازی‌هایتان خودکار بروزرسانی می‌شود.',
  matchesSetupPlaceholder: 'آیدی فرند یا نام شما در دوتا ۲...',
  matchesSetupBtn: 'ذخیره و نمایش',
  matchesSearchToggleBtn: 'جستجو',
  matchesLookupTitle: 'جستجوی شماره مچ یا بازیکن دیگر',
  matchesBackToMineBtn: 'بازگشت به بازی‌های خودم',
  matchesSetAsMineBtn: 'تنظیم به عنوان اکانت من',
  matchesViewingOtherLabel: 'در حال مشاهده بازیکن دیگر',
  matchesAutoUpdating: 'بروزرسانی...',
  posterStyleBroadcast: 'پخش زنده ۱۶:۹',
  posterStyleStory: 'استوری ۹:۱۶',
  posterSelectPlayerLabel: 'بازیکن محور استوری',
  posterStoryHint: 'کارت عمودی ۹:۱۶ مخصوص استوری اینستاگرام — می‌توانید هر بازیکنی را از بالا انتخاب کنید.',
  posterThemeLabel: 'تم پوستر',

  matchesFormTitle: 'فرم اخیر',
  matchesStreakWin: (count) => `${count} برد پیاپی`,
  matchesStreakLoss: (count) => `${count} باخت پیاپی`,
  matchesAvgKdaLabel: 'میانگین KDA',
  matchesAvgGpmLabel: 'میانگین GPM',
  matchesAvgDurLabel: 'میانگین زمان',
  matchesFilterAll: 'همه',
  matchesFilterWins: 'بردها',
  matchesFilterLosses: 'باخت‌ها',
  matchesFilterModeAll: 'همه مودها',
  matchesFilterModeRanked: 'رنکد',
  matchesFilterModeTurbo: 'توربو',
  matchesFilterModeNormal: 'عادی',
  matchesFilterNoResults: 'مسابقه‌ای با این فیلترها پیدا نشد.',
  matchesFilterResetBtn: 'پاک کردن فیلترها',
  matchesShowingFiltered: (shown, total) => `نمایش ${shown} از ${total}`,
  matchesLoadingHeroHistory: (heroName) => `در حال دریافت بازی‌های ${heroName}...`,

  positions: {
    1: { label: 'کری', shortLabel: 'Pos 1', tag: 'P1' },
    2: { label: 'مید', shortLabel: 'Pos 2', tag: 'P2' },
    3: { label: 'آفلین', shortLabel: 'Pos 3', tag: 'P3' },
    4: { label: 'ساپ ۴', shortLabel: 'Pos 4', tag: 'P4' },
    5: { label: 'ساپ ۵', shortLabel: 'Pos 5', tag: 'P5' },
  },
  attributes: {
    str: { label: 'Strength (قدرت)', short: 'STR' },
    agi: { label: 'Agility (چابکی)', short: 'AGI' },
    int: { label: 'Intelligence (هوش)', short: 'INT' },
    all: { label: 'Universal (همه‌کاره)', short: 'UNI' },
  },
  posLowData: 'کم',
  positionsAria: 'پوزیشن‌های هیرو',

  gamesLabel: 'بازی',
  winRateLabel: 'نرخ برد',
  roleShareLabel: 'سهم نقش',
  roleShareShort: 'سهم',
  notCommonlyPlayed: (shortLabel, label) =>
    `این هیرو معمولاً در ${shortLabel} (${label}) بازی نمی‌شود.`,
  lowVolumeWarning: (shortLabel) =>
    `تعداد بازی‌های ${shortLabel} کم است و ممکن است آمار دقیق نباشد.`,
  insufficientDataTitle: (shortLabel, label) =>
    `آمار کافی برای ${shortLabel} (${label}) وجود ندارد`,
  primarilyPlayedAs: (heroName, shortLabel, label) =>
    `${heroName} معمولاً در نقش ${shortLabel} (${label}) بازی می‌شود.`,
  switchToRole: (shortLabel, label) => `رفتن به ${shortLabel} · ${label}`,
  heroSectionsAria: 'بخش‌های بیلد هیرو',
  heroTabItems: 'آیتم‌ها',
  heroTabSkills: 'لول و تلنت',
  heroTabNeutrals: 'نئوترال',
  heroTabMatchups: 'کانتر و نت',
  noNeutralsForRole: 'آماری برای آیتم‌های خنثی این نقش ثبت نشده است.',
  noCountersForHero: 'آماری برای مچ‌آپ‌های این هیرو ثبت نشده است.',

  buildPathsTitle: 'مسیرهای بیلد',
  buildPathsSubtitle: (count) => `${count} بیلد · راهنما + آمار زنده`,
  buildPathsAria: 'مسیرهای بیلد',
  wrShort: 'برد',
  gamesShort: 'بازی',
  buildTags: {
    Guide: 'راهنما',
    Stats: 'آمار',
    Popular: 'محبوب',
    Spell: 'اسپل',
    Physical: 'فیزیکال',
    Farm: 'فارم',
    Tank: 'تانک',
    Utility: 'ساپورت',
  },

  itemsTitle: 'روند خرید آیتم‌ها',
  itemsHintWithTips: 'برای نکته و آمار هر آیتم لمس کنید',
  itemsHintStatsOnly: 'برای آمار هر آیتم لمس کنید',
  phaseStarting: 'آیتم‌های شروع بازی',
  phaseEarly: 'اوایل بازی (Early Game)',
  phaseCore: 'آیتم‌های اصلی (Core)',
  phaseLate: 'اواخر بازی (Late Game)',
  phaseSituational: 'موقعیتی (Situational)',
  phaseRailShort: {
    starting: 'شروع',
    early: 'اوایل',
    core: 'اصلی',
    late: 'اواخر',
    situational: 'موقعیتی',
  },
  maxOrderLabel: 'اولویت لول',
  fullSkillTreeBtn: 'لول ۱ تا ۱۸',
  startingTotalGold: (gold) => `مجموع ${gold} طلا`,
  laneOpen: 'شروع لین',
  guideOrderLtr: 'ترتیب راهنما · چپ به راست',
  bootsOrderLtr: 'کفش و لین · چپ به راست',
  timingOrderLtr: 'به ترتیب زمان خرید · چپ به راست',
  lateUpgrades: 'ارتقا و آیتم‌های نهایی',
  situationalCounters: 'بر اساس حریف و شرایط بازی',
  avgMinute: (min) => `میانگین دقیقه ${min}`,
  pickShort: 'پیک',
  closeItemNote: 'بستن نکته آیتم',
  guideNoteBy: (author) => `نکته راهنما · ${author}`,
  liveItemRoleStats: (pickPct, winPct) =>
    `آمار زنده این نقش: در ${pickPct} بازی‌ها خریده شده با نرخ برد ${winPct}.`,
  noExtraItemNote: 'نکته اضافه‌ای برای این آیتم ثبت نشده است.',
  hasGuideNote: 'دارای نکته راهنما',
  winLetter: 'W',
  pickLetter: 'P',

  neutralItemsTitle: 'آیتم‌های خنثی (Neutral)',
  neutralItemsSubtitle: 'برترین انتخاب هر تایر',

  skillBuildTitle: 'ترتیب لول‌آپ (۱ تا ۱۸)',
  tapSkillForTip: 'برای نکته اسکیل لمس کنید',
  skillLegendHint: 'T = تلنت · + = استت',
  hasAbilityNote: 'دارای نکته اسکیل',
  closeAbilityTip: 'بستن نکته اسکیل',
  noAbilityTipForBuild: 'برای این اسکیل در بیلد انتخاب‌شده نکته‌ای ثبت نشده است.',
  levelLabel: (lvl) => `لول ${lvl}`,
  levelTalentName: (lvl) => `تلنت لول ${lvl}`,
  attributeBonusName: 'امتیاز استت (+Stats)',

  talentTreeTitle: 'درخت تلنت',
  leftVsRight: 'چپ در برابر راست',

  countersTitle: 'کانترها و مچ‌آپ‌ها',
  countersSubtitle: 'برتری آماری STRATZ',
  counteredByTab: 'ضعیف در برابر',
  strongAgainstTab: 'قوی در برابر',
  bestWithTab: 'هم‌تیمی‌های خوب',
  counteredByDesc: (heroName) =>
    `هیروهایی که ${heroName} را بیشتر کانتر می‌کنند (نرخ برد ${heroName} برابر آن‌ها):`,
  strongAgainstDesc: (heroName) =>
    `هیروهایی که ${heroName} مقابل آن‌ها عملکرد بسیار خوبی دارد:`,
  bestWithDesc: (heroName) =>
    `بهترین هم‌تیمی‌هایی که با ${heroName} هماهنگی بالایی دارند:`,
  matchupDirectionAria: 'جهت مچ‌آپ',
  heroPersonalStats: (games, wrPct) => `شما · ${games} بازی · ${wrPct}`,
  heroPersonalStatsHint: 'برای دیدن بازی‌هایتان با این هیرو لمس کنید',

  counterPickerTitle: 'دستیار کانتر پیک',
  counterPickerShortDesc: 'انتخاب حریف و هم‌تیمی برای پیشنهاد فوری و آفلاین',
  counterPickerSubtitle: 'کاملاً آفلاین برای انتخاب هیرو',
  counterPickerBtn: 'کانتر پیک',
  counterPickerSearchPlaceholder: 'نام هیروی حریف (مثلاً PA، بارا، AM...)',
  counterPickerAllySearchPlaceholder: 'نام هیروی هم‌تیمی (مثلاً CM، اکس...)',
  counterPickerEmptyTitle: 'ترکیب بازی را بچین',
  counterPickerEmptyDesc:
    'تا ۵ هیروی حریف برای کانتر و تا ۴ هم‌تیمی برای هم‌افزایی انتخاب کن تا بهترین گزینه‌ها فوراً نمایش داده شوند — کاملاً آفلاین.',
  counterPickerSelectedLabel: (count, max) => `ترکیب حریف (${count} از ${max})`,
  counterPickerEnemiesTab: (count, max) => `حریف‌ها (${count}/${max})`,
  counterPickerAlliesTab: (count, max) => `هم‌تیمی‌ها (${count}/${max})`,
  counterPickerClearAll: 'پاک کردن همه',
  counterPickerAllRoles: 'همه',
  counterPickerResultsCount: (count) => `${count} پیشنهاد برتر درفت`,
  counterPickerNoResults: 'برای این نقش گزینه قوی پیدا نشد. روی «همه» بزنید.',
  counterPickerPickUpTo3: '۳ هیرو انتخاب شده — یکی را برای تعویض حذف کنید',
  counterPickerMaxSelected: (max) => `هر ${max} جایگاه پر شده — برای حذف لمس کنید`,
  counterPickerMyPoolToggle: 'فقط هیروهای خودم',
  counterPickerMyPoolNoResults: 'هیچ‌کدام از هیروهای بازی‌شده شما برای این ترکیب و نقش پیدا نشد. فیلتر را بردارید یا نقش «همه» را بزنید.',
  counterPickerVsPrefix: 'مقابل',
  counterPickerWithPrefix: 'با',
  counterPickerEnemySummaryLabel: 'حریف‌ها',
  counterPickerAllySummaryLabel: 'هم‌تیمی‌ها',
  pullToRefreshHint: 'برای بروزرسانی به پایین بکشید',
  releaseToRefreshHint: 'رها کنید تا بروزرسانی شود',

  matchSearchPlaceholder: 'آیدی فرند، نام بازیکن یا شماره مچ...',
  matchSearchAria: 'جستجوی آیدی فرند، نام بازیکن یا شماره مچ دوتا ۲',
  matchSearchBtn: 'جستجو',
  detectedMatchId: (id) => `تشخیص داده شد: شماره مچ #${id}`,
  detectedFriendId: (id) => `تشخیص داده شد: آیدی فرند #${id}`,
  tryAsMatchId: 'باز کردن به‌عنوان شماره مچ',
  tryAsFriendId: 'جستجو به‌عنوان آیدی فرند',
  pinMyIdBtn: 'سنجاق آیدی من',
  unpinMyIdBtn: 'حذف سنجاق',
  pinnedIdToast: 'آیدی شما برای دسترسی سریع ذخیره شد',
  unpinnedIdToast: 'آیدی سنجاق‌شده حذف شد',
  exportCsvBtn: 'خروجی CSV',
  csvExportedToast: (count) => `فایل CSV برای ${count} مسابقه ذخیره شد`,
  csvCopiedToast: 'اطلاعات CSV در کلیپ‌بورد کپی شد',
  exportFailedToast: 'خطا در خروجی گرفتن — لطفاً دوباره تلاش کنید',
  playerResultsTitle: (count) => `بازیکنان پیداشده (${count})`,
  noPlayersFound: (query) => `بازیکنی با نام «${query}» پیدا نشد.`,
  recentMatchesTitle: (count) => `مسابقه‌های اخیر (${count})`,
  tapMatchForPoster: 'برای جزئیات مچ لمس کنید',
  matchWinLabel: 'برد',
  matchLossLabel: 'باخت',
  noPublicMatchesTitle: 'مسابقه عمومی پیدا نشد',
  noPublicMatchesHint:
    'برای این پروفایل مسابقه‌ای در OpenDota ثبت نشده است. برای نمایش تاریخچه بازی‌ها، باید این گزینه را داخل دوتا ۲ روشن کنید:',
  exposePublicDataSteps: 'Dota 2 → Settings → Social → Expose Public Match Data',
  cachedMatchesTitle: 'پوسترهای ذخیره‌شده روی گوشی',
  availableOfflineLabel: 'قابل مشاهده آفلاین',
  matchesEmptyTitle: 'پوستر خلاصه مسابقه‌های دوتا ۲',
  matchesEmptyDesc:
    'آیدی فرند (Friend ID)، نام داخل بازی یا شماره مچ خود را وارد کنید تا تاریخچه بازی‌ها و پوستر حرفه‌ای ۱۶:۹ هر مسابقه را با کیفیت بالا دانلود و اشتراک‌گذاری کنید.',
  loadingMatchPoster: 'در حال دریافت اطلاعات مسابقه از OpenDota...',
  loadingPlayerHistory: 'در حال دریافت تاریخچه بازی‌های بازیکن...',
  searchingPlayers: 'در حال جستجوی بازیکنان در OpenDota...',
  matchNotFound: (id) => `مسابقه‌ای با شماره #${id} در OpenDota پیدا نشد.`,
  openDotaRequestFailed: 'دریافت اطلاعات از OpenDota ممکن نشد. لحظه‌ای دیگر دوباره امتحان کنید.',
  matchOfflineUnavailable: 'آفلاین هستید و این مسابقه قبلاً روی گوشی ذخیره نشده است.',
  backToMatches: 'مسابقه‌ها',
  fitPosterBtn: 'تمام‌صفحه',
  zoomPosterBtn: 'بزرگنمایی',
  downloadPngBtn: 'دانلود عکس',
  exportingPngBtn: 'در حال ساخت...',
  sharePosterBtn: 'اشتراک',
  posterDownloadedToast: (filename) => `تصویر ${filename} ذخیره شد`,
  posterSavedGalleryToast: 'پوستر در گالری ذخیره شد (Pictures/Stash)',
  posterSharedToast: 'پوستر مسابقه به اشتراک گذاشته شد',
  posterFitHint: 'برای دیدن جزئیات آیتم‌ها و مپ، «بزرگنمایی» را بزنید یا نسخه HD دانلود کنید.',
  posterZoomHint: 'برای مشاهده کل پوستر ۱۶:۹ صفحه را به چپ و راست بکشید.',

  postMatchTabOverview: 'اسکوربورد',
  postMatchTabGraphs: 'نمودارها',
  postMatchTabMapDraft: 'نقشه و درفت',
  postMatchTabBuilds: 'بیلدها',
  postMatchPosterBtn: 'پوستر PNG',
  postMatchRadiantVictory: 'برد Radiant',
  postMatchDireVictory: 'برد Dire',
  postMatchFirstBlood: 'اولین کیل',
  postMatchScoreboardItems: 'آیتم‌ها',
  postMatchScoreboardCombat: 'نبرد و دمیج',
  postMatchScoreboardFarm: 'فارم و طلا',
  postMatchScoreboardSupport: 'ساپورت و وارد',
  postMatchTapPlayerHint: 'روی هر بازیکن بزنید تا جزئیات کامل، آمار و لول‌آپش باز شود',
  postMatchMvpBadge: 'MVP',
  postMatchMostHeroDmg: 'بیشترین دمیج',
  postMatchMostTowerDmg: 'بیشترین تاور دمیج',
  postMatchHighestNw: 'بیشترین طلا',
  postMatchYouBadge: 'شما',
  postMatchAbandonedBadge: 'خروج از بازی',
  postMatchViewHeroBuild: 'بیلد هیرو',
  postMatchViewPlayerHistory: 'بازی‌ها',
  postMatchStoryCardBtn: 'استوری ۹:۱۶',
  postMatchBenchmarksTitle: 'مقایسه عملکرد با میانگین این هیرو',
  postMatchBenchTopPct: (topPct) => `جزو ${topPct}% برتر`,
  postMatchItemTimingsTitle: 'زمان‌بندی خرید آیتم‌ها',
  postMatchSkillOrderTitle: 'ترتیب لول‌آپ در این بازی (۱ تا ۱۸)',
  postMatchNoSkillOrder: 'ترتیب لول‌آپ برای این بازیکن ثبت نشده است.',
  postMatchTapItemHint: 'برای دیدن نام و زمان خرید هر آیتم روی آن لمس کنید',
  postMatchBoughtAt: (min) => `خرید در دقیقه ${min}`,
  postMatchGraphGoldAdv: 'اختلاف طلا',
  postMatchGraphXpAdv: 'اختلاف XP',
  postMatchGraphNetWorth: 'طلای بازیکنان',
  postMatchGraphScrubHint: 'انگشت خود را روی نمودار بکشید یا لمس کنید تا هر دقیقه را ببینید',
  postMatchPeakRadiant: 'اوج Radiant',
  postMatchPeakDire: 'اوج Dire',
  postMatchUnparsedTitle: 'آنالیز دقیق دقیقه به دقیقه هنوز انجام نشده',
  postMatchUnparsedDesc:
    'سایت OpenDota هنوز ریپلی این مسابقه را پردازش نکرده، به همین دلیل نمودار طلا/XP، تعداد واردها و زمان خرید آیتم‌ها فعلاً ثبت نشده است. می‌توانید درخواست آنالیز رایگان بفرستید و ۱ دقیقه بعد بروزرسانی بزنید.',
  postMatchRequestParseBtn: 'درخواست آنالیز دقیق بازی',
  postMatchRequestingParseBtn: 'در حال ارسال درخواست...',
  postMatchParseRequestedMsg:
    'درخواست آنالیز ثبت شد! معمولاً ۱ تا ۲ دقیقه طول می‌کشد؛ سپس دکمه بروزرسانی بالا را بزنید.',
  postMatchParseFailedMsg: 'ارسال درخواست الان ممکن نشد. کمی بعد دوباره امتحان کنید.',
  postMatchTeamComparisonTitle: 'مقایسه تیمی',
  postMatchPlayerRankingTitle: 'مقایسه ۱۰ بازیکن',
  postMatchStructuresTitle: 'وضعیت تاورها و مپ',
  postMatchLaneTop: 'بالا (Top)',
  postMatchLaneMid: 'وسط (Mid)',
  postMatchLaneBot: 'پایین (Bot)',
  postMatchDraftPicksTitle: 'ترتیب پیک هیروها',
  postMatchDraftBansTitle: 'هیروهای بن‌شده',
  postMatchDraftEmpty: 'ترتیب پیک و بن برای این مود بازی ثبت نشده است.',
  postMatchTimelineTitle: 'اتفاقات مهم و تیم‌فایت‌ها',
  postMatchTimelineAll: 'همه',
  postMatchTimelineObjectives: 'رویدادها',
  postMatchTimelineTeamfights: 'تیم‌فایت‌ها',
  postMatchTeamfightDeaths: (count) => `${count} کشته`,
  postMatchBuildsCompareHint: 'با لمس هر هیرو مستقیم وارد بیلد پیشنهادی Stash آن می‌شوید',
  postMatchSupportUnparsedHint: 'آمار وارد، استک و استان فقط در بازی‌های آنالیزشده موجود است',
  postMatchAllPlayers: 'همه ۱۰ نفر',
  postMatchRadiant: 'Radiant',
  postMatchDire: 'Dire',
  postMatchNetWorth: 'ثروت (Net Worth)',
  postMatchHeroDmg: 'دمیج هیرو',
  postMatchTowerDmg: 'دمیج تاور',
  postMatchHealing: 'هیلینگ',
  postMatchLastHits: 'لست هیت',
  postMatchKills: 'کیل',
  postMatchWards: 'وارد (Obs/Sen)',
  postMatchDewards: 'دیوارد',
  postMatchStacks: 'استک کمپ',
  postMatchStuns: 'استان (ثانیه)',
  postMatchBuybacks: 'بای‌بک',
  postMatchApm: 'APM',
  postMatchKp: 'مشارکت کیل',
  postMatchLaneEff: 'بازده لین',
  postMatchPosterStudioTitle: 'پوستر خلاصه PNG',
  postMatchBackToMatch: 'بازگشت به مسابقه',

  settingsTitle: 'تنظیمات Stash',
  closeSettings: 'بستن تنظیمات',
  themeTitle: 'تم ظاهری برنامه',
  themeHint: 'هر زمان می‌توانید تم را عوض کنید — به‌صورت آفلاین روی گوشی ذخیره می‌شود.',
  themeDefaultBadge: 'پیش‌فرض',
  appIconTitle: 'آیکون برنامه',
  appIconHintNative: 'آیکون صفحه اصلی گوشی ظرف چند ثانیه عوض می‌شود و اطلاعاتتان حفظ می‌ماند.',
  appIconHintWeb: 'آیکون Stash را در بالای برنامه و تب مرورگر عوض می‌کند.',
  appIconChangedNativeToast: 'آیکون برنامه تغییر کرد — به‌زودی روی صفحه گوشی اعمال می‌شود',
  appIconChangedWebToast: 'آیکون برنامه تغییر کرد',
  updateBannerApkTitle: (ver, size) =>
    `نسخه جدید Stash v${ver} آماده است${size ? ` (${size})` : ''}`,
  updateBannerWebTitle: 'نسخه جدید Stash آماده است',
  updateBannerDismissAria: 'بستن اعلان بروزرسانی',
  languageTitle: 'زبان برنامه / Language / Язык',
  languageHint:
    'هر زمان می‌توانید زبان برنامه را بین انگلیسی، روسی و فارسی عوض کنید — کاملاً آفلاین.',
  langEnglish: 'English',
  langRussian: 'Русский',
  langPersian: 'فارسی',
  offlineIconsTitle: 'بسته آیکون‌های آفلاین',
  offlineIconsReady:
    'همه آیکون‌های هیروها، آیتم‌ها و اسکیل‌ها برای استفاده سریع و آفلاین روی گوشی ذخیره شده‌اند.',
  offlineIconsDownloading: (pct) =>
    `در حال ذخیره آیکون‌های هیروها، آیتم‌ها و اسکیل‌ها (${pct}%)...`,
  offlineIconsIdle:
    'یک بار همه آیکون‌ها را ذخیره می‌کند تا تمام صفحات کاملاً آفلاین باز شوند.',
  offlineIconsCachingBtn: (pct) => `در حال ذخیره آیکون‌ها (${pct}%)...`,
  offlineIconsDownloadBtn: 'دانلود همه آیکون‌ها',
  offlineIconsConnectBtn: 'برای دانلود به اینترنت وصل شوید',
  datasetTitle: 'اطلاعات بیلدها',
  datasetPatch: 'پچ فعلی',
  datasetSource: 'منبع آمار',
  datasetSourceStratz: 'آپدیت روزانه STRATZ',
  datasetSourceMock: 'داده نمونه',
  datasetHeroes: 'تعداد هیروها',
  datasetLastSync: 'آخرین بروزرسانی',
  refreshingBuildsBtn: 'در حال بروزرسانی بیلدها...',
  refreshBuildsNowBtn: 'بروزرسانی بیلدها',
  installTip:
    'از منوی مرورگر گوشی گزینه Install یا Add to Home screen را بزنید تا Stash تمام‌صفحه و آفلاین کنار کیبورد آماده باشد.',
  appUpdatesTitle: 'بروزرسانی برنامه',
  appCurrentVersion: 'نسخه فعلی',
  checkForUpdatesBtn: 'بررسی بروزرسانی',
  checkingUpdatesBtn: 'در حال بررسی...',
  appUpToDateMsg: (ver) => `برنامه شما به‌روز است (${ver}).`,
  appUpdateAvailableMsg: (ver, size) =>
    `نسخه جدید v${ver} منتشر شده است${size ? ` (${size})` : ''}!`,
  downloadUpdateApkBtn: (ver) => `دانلود نسخه جدید (v${ver})`,
  apkInPlaceNote:
    'مستقیم روی نسخه فعلی نصب می‌شود و تم، زبان و اکانت شما حفظ می‌مانند.',
  webUpdateReadyMsg: 'نسخه جدید Stash آماده است.',
  reloadToUpdateBtn: 'بارگذاری نسخه جدید',
  updateOfflineMsg: 'برای بررسی بروزرسانی به اینترنت وصل شوید.',
  updateErrorMsg: 'در حال حاضر بررسی بروزرسانی ممکن نشد. دوباره امتحان کنید.',
};

const RU: Translations = {
  backToHeroes: 'Назад к списку героев',
  settingsAria: 'Настройки',
  switchLangAria: 'Выбрать язык',
  langToggleChip: 'RU',
  online: 'Онлайн',
  offline: 'Офлайн',
  offlineMode: 'Офлайн-режим',
  patchPrefix: 'Патч',
  sample: 'Тест',
  syncing: 'Обновление...',
  iconsProgress: (pct) => `Иконки ${pct}%`,
  offlineReady: 'Готово офлайн',
  cachedSuffix: (syncLabel) => `${syncLabel} (Кэш)`,
  refresh: 'Обновить',
  refreshAria: 'Обновить сборки',
  tabHome: 'Главная',
  tabHeroes: 'Герои',
  tabTierList: 'Тир-лист',
  tabMatches: 'Матчи',
  favoriteAddAria: 'Добавить в избранное',
  favoriteRemoveAria: 'Убрать из избранного',
  toastFavAdded: (name) => `${name} добавлен в избранное`,
  toastFavRemoved: (name) => `${name} убран из избранного`,
  toastSynced: 'Сборки обновлены',
  toastOfflineCache: 'Офлайн — показаны сохранённые сборки',

  couldNotLoadBuilds: 'Не удалось загрузить сборки героев',
  retry: 'Повторить',

  searchPlaceholder: 'Поиск героя: AM, PA, Пудж, СФ, Бара...',
  searchAria: 'Поиск героя по имени, сокращению или на русском',
  clearSearch: 'Очистить поиск',
  filterAll: 'Все',
  noHeroesFound: (query) => `Герои${query ? ` по запросу «${query}»` : ''} не найдены.`,
  noHeroesHint: 'Попробуйте никнейм (AM, Пудж, СФ, Бара) или смените фильтр атрибута.',
  resetSearchFilter: 'Сбросить поиск и фильтр',
  noStats: 'Нет данных',

  tierRankAria: 'Диапазон рейтинга',
  tierRolesAria: 'Позиции тир-листа',
  tierAll: 'Все',
  tierSortLabels: {
    meta: 'Мета',
    winRate: 'Винрейт',
    pickRate: 'Пикрейт',
  },
  tierSortAria: (label) => `Сортировать: ${label}`,
  tierPickSuffix: 'пик',
  tierTapHeroHint: 'Нажмите на героя для сборки',
  tierHeaderLabel: (tier) => `Тир ${tier}`,
  tierNoData: (roleShort) => `Нет данных тир-листа для ${roleShort}`,
  tierNoDataHint: 'Переключите позицию или обновите данные сборок.',
  tierMetaSubtitles: {
    S: 'Короли меты',
    A: 'Сильные пики',
    B: 'Надёжный выбор',
    C: 'Ситуативные',
    D: 'Вне меты',
  },
  bracketShortLabels: {
    low: 'Herald–Archon',
    mid: 'Legend–Ancient',
    high: 'Divine–Immortal',
  },
  bracketFullLabels: {
    low: 'Рекрут – Герой (Herald–Archon)',
    mid: 'Легенда – Властелин (Legend–Ancient)',
    high: 'Божество – Титан (Divine–Immortal)',
  },
  tierBadgeTitle: (tier, rank, bracketLabel) =>
    `Тир ${tier} (#${rank}) в ${bracketLabel}`,
  topMetaSpotlight: 'Топ меты',
  heroCountPill: (count) => `${count} героев`,
  hotInPatch: (patch) => `Топ патча ${patch}`,
  seeTierList: 'Тир-лист',
  colHero: 'Герой',
  colTier: 'Тир',
  colWinRate: 'Винрейт',
  colPick: 'Пик',
  viewListAria: 'Список',
  viewGridAria: 'Компактная сетка',
  tierViewGridAria: 'Сетка тиров',
  tierViewListAria: 'Список по тирам',
  matrixHint: 'Нажмите на скилл для совета · на уровень для деталей',

  homeConnectTitle: 'Подключите профиль Dota 2',
  homeConnectDesc:
    'Введите Friend ID или ник один раз, чтобы автоматически видеть свой ранг, винрейт и любимых героев.',
  homeConnectPlaceholder: 'Friend ID или ник в Dota 2...',
  homeConnectBtn: 'Подключить',
  homeSwitchAccount: 'Сменить',
  homeDisconnectAccount: 'Отвязать',
  homeRecentRecord: (w, l) => `${w}В – ${l}П`,
  homeLast20Wr: '20 игр',
  homeFavoritesTitle: 'Избранные герои',
  homeAddHeroBtn: 'Добавить',
  homeEditFavorites: 'Изменить',
  homeDoneEditing: 'Готово',
  homeFavoritesEmptyTitle: 'Соберите свой пул героев',
  homeFavoritesEmptyDesc:
    'Закрепите любимых героев для мгновенного доступа к их сборкам и тирам.',
  homePickFavoritesBtn: 'Выбрать героев',
  homeMostPlayedTitle: 'Ваши частые герои',
  homeMostPlayedHint: 'Нажмите + чтобы закрепить',
  homePinHeroBtn: 'Закрепить',
  homePinnedBadge: 'В пуле',
  homeMyStatsBadge: (games, wrPct) => `${games} игр · ${wrPct}`,
  homeSearchHeroModalTitle: 'Избранные герои',
  homeSearchHeroPlaceholder: 'Поиск героя: AM, PA, Пудж, СФ...',
  homeLatestMatchLabel: 'Последний матч',
  homeViewAllMatches: 'Все матчи',
  homeSearchPlaceholder: 'Герой, игрок, Friend ID или ID матча...',
  homeSearchAria: 'Поиск героев, игроков Dota 2, Friend ID или ID матча',
  homeSearchHeroesSection: 'Герои',
  homeSearchOpenMatch: (id) => `Открыть матч #${id}`,
  homeSearchOpenPlayer: (id) => `Матчи игрока #${id}`,
  homeSearchFindPlayer: (query) => `Найти игрока «${query}» в OpenDota`,
  homeMatchHistoryBtn: 'История матчей',
  matchHistoryTitle: 'История матчей',
  backToHome: 'На главную',

  matchesSetupTitle: 'Привяжите аккаунт Dota 2',
  matchesSetupDesc:
    'Введите Friend ID или ник один раз — история ваших последних матчей будет обновляться автоматически.',
  matchesSetupPlaceholder: 'Ваш Friend ID или ник в Dota 2...',
  matchesSetupBtn: 'Сохранить',
  matchesSearchToggleBtn: 'Поиск',
  matchesLookupTitle: 'Поиск ID матча или другого игрока',
  matchesBackToMineBtn: 'К моим матчам',
  matchesSetAsMineBtn: 'Сделать моим',
  matchesViewingOtherLabel: 'Просмотр другого игрока',
  matchesAutoUpdating: 'Обновление...',
  posterStyleBroadcast: 'Эфир 16:9',
  posterStyleStory: 'Сторис 9:16',
  posterSelectPlayerLabel: 'Игрок на постере',
  posterStoryHint: 'Вертикальный постер 9:16 — выберите любого игрока выше.',
  posterThemeLabel: 'Тема постера',

  matchesFormTitle: 'Форма',
  matchesStreakWin: (count) => `Серия ${count} побед`,
  matchesStreakLoss: (count) => `Серия ${count} поражений`,
  matchesAvgKdaLabel: 'Ср. KDA',
  matchesAvgGpmLabel: 'Ср. GPM',
  matchesAvgDurLabel: 'Ср. время',
  matchesFilterAll: 'Все',
  matchesFilterWins: 'Победы',
  matchesFilterLosses: 'Поражения',
  matchesFilterModeAll: 'Все режимы',
  matchesFilterModeRanked: 'Рейтинг',
  matchesFilterModeTurbo: 'Турбо',
  matchesFilterModeNormal: 'Обычный',
  matchesFilterNoResults: 'Нет матчей под выбранные фильтры.',
  matchesFilterResetBtn: 'Сбросить фильтры',
  matchesShowingFiltered: (shown, total) => `Показано ${shown} из ${total}`,
  matchesLoadingHeroHistory: (heroName) => `Загрузка матчей на ${heroName}...`,

  positions: {
    1: { label: 'Керри', shortLabel: 'Поз 1', tag: 'P1' },
    2: { label: 'Мид', shortLabel: 'Поз 2', tag: 'P2' },
    3: { label: 'Оффлейн', shortLabel: 'Поз 3', tag: 'P3' },
    4: { label: 'Сап 4', shortLabel: 'Поз 4', tag: 'P4' },
    5: { label: 'Сап 5', shortLabel: 'Поз 5', tag: 'P5' },
  },
  attributes: {
    str: { label: 'Сила (STR)', short: 'STR' },
    agi: { label: 'Ловкость (AGI)', short: 'AGI' },
    int: { label: 'Интеллект (INT)', short: 'INT' },
    all: { label: 'Универсал (UNI)', short: 'UNI' },
  },
  posLowData: 'Мало',
  positionsAria: 'Позиции героя',

  gamesLabel: 'игр',
  winRateLabel: 'Винрейт',
  roleShareLabel: 'Доля роли',
  roleShareShort: 'Роль',
  notCommonlyPlayed: (shortLabel, label) =>
    `Редко играется на ${shortLabel} (${label}).`,
  lowVolumeWarning: (shortLabel) =>
    `Мало матчей на ${shortLabel}. Статистика может быть неточной.`,
  insufficientDataTitle: (shortLabel, label) =>
    `Недостаточно данных для ${shortLabel} (${label})`,
  primarilyPlayedAs: (heroName, shortLabel, label) =>
    `${heroName} обычно играется на ${shortLabel} (${label}).`,
  switchToRole: (shortLabel, label) => `Перейти к ${shortLabel} · ${label}`,
  heroSectionsAria: 'Разделы сборки героя',
  heroTabItems: 'Предметы',
  heroTabSkills: 'Скиллы',
  heroTabNeutrals: 'Нейтралки',
  heroTabMatchups: 'Матчапы',
  noNeutralsForRole: 'Нет данных по нейтральным предметам для этой роли.',
  noCountersForHero: 'Нет данных по матчапам для этого героя.',

  buildPathsTitle: 'Варианты сборок',
  buildPathsSubtitle: (count) => `${count} сборок · гайды + статистика`,
  buildPathsAria: 'Варианты сборок',
  wrShort: 'WR',
  gamesShort: 'игр',
  buildTags: {
    Guide: 'Гайд',
    Stats: 'Статы',
    Popular: 'Топ',
    Spell: 'Магия',
    Physical: 'Физ',
    Farm: 'Фарм',
    Tank: 'Танк',
    Utility: 'Саппорт',
  },

  itemsTitle: 'Порядок покупки предметов',
  itemsHintWithTips: 'Нажмите на предмет для совета и статистики',
  itemsHintStatsOnly: 'Нажмите на предмет для статистики',
  phaseStarting: 'Стартовый закуп',
  phaseEarly: 'Ранняя игра',
  phaseCore: 'Основные предметы',
  phaseLate: 'Поздняя игра',
  phaseSituational: 'Ситуативные',
  phaseRailShort: {
    starting: 'СТАРТ',
    early: 'РАННИЕ',
    core: 'КОР',
    late: 'ЛЕЙТ',
    situational: 'СИТ.',
  },
  maxOrderLabel: 'Прокачка',
  fullSkillTreeBtn: 'Ур. 1–18',
  startingTotalGold: (gold) => `Всего ${gold}g`,
  laneOpen: 'Старт линии',
  guideOrderLtr: 'Порядок гайда · слева → направо',
  bootsOrderLtr: 'Сапоги и линия · слева → направо',
  timingOrderLtr: 'По таймингу · слева → направо',
  lateUpgrades: 'Апгрейды и лейт',
  situationalCounters: 'Против вражеского пика',
  avgMinute: (min) => `Ср. ~${min} мин`,
  pickShort: 'Пик',
  closeItemNote: 'Закрыть заметку',
  guideNoteBy: (author) => `Совет гайда · ${author}`,
  liveItemRoleStats: (pickPct, winPct) =>
    `Статистика на роли: покупают в ${pickPct} игр, винрейт ${winPct}.`,
  noExtraItemNote: 'Дополнительного совета для этого предмета нет.',
  hasGuideNote: 'Есть совет гайда',
  winLetter: 'W',
  pickLetter: 'P',

  neutralItemsTitle: 'Нейтральные предметы',
  neutralItemsSubtitle: 'Лучший выбор по разрядам',

  skillBuildTitle: 'Прокачка скиллов (1–18)',
  tapSkillForTip: 'Нажмите на скилл для совета',
  skillLegendHint: 'T = Талант · + = Атрибуты',
  hasAbilityNote: 'Есть совет по скиллу',
  closeAbilityTip: 'Закрыть совет',
  noAbilityTipForBuild: 'Для этой способности нет заметки в выбранной сборке.',
  levelLabel: (lvl) => `Уровень ${lvl}`,
  levelTalentName: (lvl) => `Талант ${lvl} уровня`,
  attributeBonusName: 'Бонус к атрибутам (+Stats)',

  talentTreeTitle: 'Древо талантов',
  leftVsRight: 'Левый vs Правый',

  countersTitle: 'Контрпики и матчапы',
  countersSubtitle: 'Преимущество STRATZ',
  counteredByTab: 'Контрится',
  strongAgainstTab: 'Силён против',
  bestWithTab: 'Союзники',
  counteredByDesc: (heroName) =>
    `Герои, которые сильнее всего контрят ${heroName} (винрейт ${heroName} против них):`,
  strongAgainstDesc: (heroName) =>
    `Герои, против которых ${heroName} чувствует себя лучше всего:`,
  bestWithDesc: (heroName) =>
    `Союзники с лучшей синергией с ${heroName}:`,
  matchupDirectionAria: 'Направление матчапа',
  heroPersonalStats: (games, wrPct) => `Вы · ${games} игр · ${wrPct}`,
  heroPersonalStatsHint: 'Нажмите, чтобы открыть ваши матчи на этом герое',

  counterPickerTitle: 'Контрпикер',
  counterPickerShortDesc: 'Выберите врагов и союзников для мгновенных пиков офлайн',
  counterPickerSubtitle: '100% офлайн помощник драфта',
  counterPickerBtn: 'Контрпик',
  counterPickerSearchPlaceholder: 'Добавить врага (AM, PA, Пудж...)',
  counterPickerAllySearchPlaceholder: 'Добавить союзника (CM, Акс, Марс...)',
  counterPickerEmptyTitle: 'Соберите драфт матча',
  counterPickerEmptyDesc:
    'Выберите до 5 героев врага и до 4 союзников, чтобы увидеть лучшие пики под вашу роль — работает офлайн.',
  counterPickerSelectedLabel: (count, max) => `Пик врага (${count}/${max})`,
  counterPickerEnemiesTab: (count, max) => `Враги (${count}/${max})`,
  counterPickerAlliesTab: (count, max) => `Союзники (${count}/${max})`,
  counterPickerClearAll: 'Очистить',
  counterPickerAllRoles: 'Все',
  counterPickerResultsCount: (count) => `Топ ${count} пиков`,
  counterPickerNoResults: 'Подходящих пиков для этой роли не найдено. Выберите «Все».',
  counterPickerPickUpTo3: 'Выбрано 3 героя — нажмите на героя для замены',
  counterPickerMaxSelected: (max) => `Все ${max} слотов заняты — нажмите для удаления`,
  counterPickerMyPoolToggle: 'Мои герои',
  counterPickerMyPoolNoResults: 'Никто из вашего пула не подошёл под этот драфт и роль. Отключите «Мои герои» или выберите «Все».',
  counterPickerVsPrefix: 'vs',
  counterPickerWithPrefix: 'с',
  counterPickerEnemySummaryLabel: 'Враги',
  counterPickerAllySummaryLabel: 'Союзники',
  pullToRefreshHint: 'Потяните вниз для обновления',
  releaseToRefreshHint: 'Отпустите для обновления',

  matchSearchPlaceholder: 'Friend ID, ник игрока или ID матча...',
  matchSearchAria: 'Поиск Friend ID, ника игрока или ID матча Dota 2',
  matchSearchBtn: 'Найти',
  detectedMatchId: (id) => `Определён матч #${id}`,
  detectedFriendId: (id) => `Определён Friend ID #${id}`,
  tryAsMatchId: 'Открыть как ID матча',
  tryAsFriendId: 'Искать как Friend ID',
  pinMyIdBtn: 'Закрепить ID',
  unpinMyIdBtn: 'Открепить',
  pinnedIdToast: 'Friend ID сохранён для быстрого доступа',
  unpinnedIdToast: 'Закреплённый ID удалён',
  exportCsvBtn: 'Экспорт CSV',
  csvExportedToast: (count) => `Экспортировано ${count} матчей в CSV`,
  csvCopiedToast: 'CSV истории матчей скопирован',
  exportFailedToast: 'Ошибка экспорта — попробуйте ещё раз',
  playerResultsTitle: (count) => `Найденные игроки (${count})`,
  noPlayersFound: (query) => `Игроки по запросу «${query}» не найдены.`,
  recentMatchesTitle: (count) => `Последние матчи (${count})`,
  tapMatchForPoster: 'Нажмите на матч для разбора',
  matchWinLabel: 'ПОБЕДА',
  matchLossLabel: 'ПОРАЖ.',
  noPublicMatchesTitle: 'Публичные матчи не найдены',
  noPublicMatchesHint:
    'У этого профиля нет открытых матчей в OpenDota. Включите экспорт статистики в настройках Dota 2:',
  exposePublicDataSteps: 'Dota 2 → Настройки → Сообщество → Открытая история матчей',
  cachedMatchesTitle: 'Сохранённые матчи',
  availableOfflineLabel: 'Доступно офлайн',
  matchesEmptyTitle: 'Постеры и разбор матчей',
  matchesEmptyDesc:
    'Введите Friend ID, ник в Dota 2 или ID матча, чтобы открыть статистику OpenDota и создать HD-постер 16:9 или 9:16.',
  loadingMatchPoster: 'Загрузка данных матча из OpenDota...',
  loadingPlayerHistory: 'Загрузка истории матчей игрока...',
  searchingPlayers: 'Поиск игроков в OpenDota...',
  matchNotFound: (id) => `Матч #${id} не найден в OpenDota.`,
  openDotaRequestFailed: 'Не удалось связаться с OpenDota. Попробуйте чуть позже.',
  matchOfflineUnavailable: 'Нет сети, и этот матч ещё не сохранён на устройстве.',
  backToMatches: 'Матчи',
  fitPosterBtn: 'Вписать',
  zoomPosterBtn: 'Увеличить',
  downloadPngBtn: 'Скачать',
  exportingPngBtn: 'Рендер...',
  sharePosterBtn: 'Поделиться',
  posterDownloadedToast: (filename) => `Сохранено: ${filename}`,
  posterSavedGalleryToast: 'Постер сохранён в галерею (Pictures/Stash)',
  posterSharedToast: 'Постер отправлен',
  posterFitHint: 'Нажмите «Увеличить» для деталей или «Скачать» для HD PNG.',
  posterZoomHint: 'Проведите вбок, чтобы рассмотреть постер 16:9 полностью.',

  postMatchTabOverview: 'Обзор',
  postMatchTabGraphs: 'Графики',
  postMatchTabMapDraft: 'Карта и драфт',
  postMatchTabBuilds: 'Сборки',
  postMatchPosterBtn: 'Постер PNG',
  postMatchRadiantVictory: 'Победа сил Света',
  postMatchDireVictory: 'Победа сил Тьмы',
  postMatchFirstBlood: 'Первая кровь',
  postMatchScoreboardItems: 'Предметы',
  postMatchScoreboardCombat: 'Бой',
  postMatchScoreboardFarm: 'Фарм',
  postMatchScoreboardSupport: 'Саппорт',
  postMatchTapPlayerHint: 'Нажмите на игрока для бенчмарков, таймингов и прокачки',
  postMatchMvpBadge: 'MVP',
  postMatchMostHeroDmg: 'Топ урон',
  postMatchMostTowerDmg: 'Топ по башням',
  postMatchHighestNw: 'Топ нетворс',
  postMatchYouBadge: 'ВЫ',
  postMatchAbandonedBadge: 'Покинул',
  postMatchViewHeroBuild: 'Сборка',
  postMatchViewPlayerHistory: 'Матчи',
  postMatchStoryCardBtn: 'Сторис 9:16',
  postMatchBenchmarksTitle: 'Бенчмарки героя',
  postMatchBenchTopPct: (topPct) => `Топ ${topPct}%`,
  postMatchItemTimingsTitle: 'Тайминги покупок',
  postMatchSkillOrderTitle: 'Прокачка в матче (1–18)',
  postMatchNoSkillOrder: 'Порядок прокачки для этого игрока не записан.',
  postMatchTapItemHint: 'Нажмите на предмет, чтобы увидеть название и минуту',
  postMatchBoughtAt: (min) => `Куплен на ${min} мин`,
  postMatchGraphGoldAdv: 'Золото',
  postMatchGraphXpAdv: 'Опыт (XP)',
  postMatchGraphNetWorth: 'Нетворс',
  postMatchGraphScrubHint: 'Коснитесь или проведите по графику для любой минуты',
  postMatchPeakRadiant: 'Пик Radiant',
  postMatchPeakDire: 'Пик Dire',
  postMatchUnparsedTitle: 'Реплей ещё не разобран',
  postMatchUnparsedDesc:
    'OpenDota ещё не обработал реплей, поэтому графики, варды и тайминги недоступны. Запросите бесплатный разбор и обновите через минуту.',
  postMatchRequestParseBtn: 'Запросить разбор реплея',
  postMatchRequestingParseBtn: 'Отправка...',
  postMatchParseRequestedMsg:
    'Запрос отправлен! Обычно OpenDota обрабатывает реплей за 1–2 минуты — нажмите Обновить.',
  postMatchParseFailedMsg: 'Не удалось отправить запрос. Попробуйте позже.',
  postMatchTeamComparisonTitle: 'Сравнение команд',
  postMatchPlayerRankingTitle: 'Рейтинг 10 игроков',
  postMatchStructuresTitle: 'Постройки и карта',
  postMatchLaneTop: 'Топ',
  postMatchLaneMid: 'Мид',
  postMatchLaneBot: 'Бот',
  postMatchDraftPicksTitle: 'Порядок пиков',
  postMatchDraftBansTitle: 'Баны',
  postMatchDraftEmpty: 'Порядок пиков и банов для этого режима не записан.',
  postMatchTimelineTitle: 'События и тимфайты',
  postMatchTimelineAll: 'Все',
  postMatchTimelineObjectives: 'Объекты',
  postMatchTimelineTeamfights: 'Драки',
  postMatchTeamfightDeaths: (count) => `${count} смертей`,
  postMatchBuildsCompareHint: 'Нажмите на героя, чтобы открыть его актуальную сборку в Stash',
  postMatchSupportUnparsedHint: 'Варды, стаки и станы доступны после разбора реплея',
  postMatchAllPlayers: 'Все 10',
  postMatchRadiant: 'Radiant',
  postMatchDire: 'Dire',
  postMatchNetWorth: 'Нетворс',
  postMatchHeroDmg: 'Урон героям',
  postMatchTowerDmg: 'Урон башням',
  postMatchHealing: 'Лечение',
  postMatchLastHits: 'Добивания',
  postMatchKills: 'Убийства',
  postMatchWards: 'Варды (Obs/Sen)',
  postMatchDewards: 'Деварды',
  postMatchStacks: 'Стаки',
  postMatchStuns: 'Станы (сек)',
  postMatchBuybacks: 'Байбэки',
  postMatchApm: 'APM',
  postMatchKp: 'Участие (KP)',
  postMatchLaneEff: 'Эфф. линии',
  postMatchPosterStudioTitle: 'Постер матча PNG',
  postMatchBackToMatch: 'Назад к матчу',

  settingsTitle: 'Настройки Stash',
  closeSettings: 'Закрыть настройки',
  themeTitle: 'Тема оформления',
  themeHint: 'Выберите любимую тему — сохраняется офлайн на устройстве.',
  themeDefaultBadge: 'По умолчанию',
  appIconTitle: 'Иконка приложения',
  appIconHintNative: 'Иконка на рабочем столе обновится за пару секунд — данные сохранятся.',
  appIconHintWeb: 'Меняет иконку Stash в шапке и вкладке браузера.',
  appIconChangedNativeToast: 'Иконка обновлена — рабочий стол обновится через пару секунд',
  appIconChangedWebToast: 'Иконка приложения обновлена',
  updateBannerApkTitle: (ver, size) =>
    `Доступна Stash v${ver}${size ? ` (${size})` : ''}`,
  updateBannerWebTitle: 'Доступна новая версия Stash',
  updateBannerDismissAria: 'Скрыть уведомление об обновлении',
  languageTitle: 'Язык / Language / زبان',
  languageHint:
    'Переключайте интерфейс между английским, русским и персидским в любой момент — работает офлайн.',
  langEnglish: 'English',
  langRussian: 'Русский',
  langPersian: 'فارسی',
  offlineIconsTitle: 'Офлайн-пакет иконок',
  offlineIconsReady:
    'Все иконки героев, предметов и способностей сохранены на устройстве для мгновенной работы офлайн.',
  offlineIconsDownloading: (pct) =>
    `Загрузка иконок героев, предметов и скиллов (${pct}%)...`,
  offlineIconsIdle:
    'Один раз загружает все иконки, чтобы каждая страница открывалась без интернета.',
  offlineIconsCachingBtn: (pct) => `Кэширование иконок (${pct}%)...`,
  offlineIconsDownloadBtn: 'Скачать все иконки',
  offlineIconsConnectBtn: 'Подключитесь к сети для загрузки',
  datasetTitle: 'База сборок',
  datasetPatch: 'Патч',
  datasetSource: 'Источник',
  datasetSourceStratz: 'STRATZ ежедневно',
  datasetSourceMock: 'Тестовые данные',
  datasetHeroes: 'Героев',
  datasetLastSync: 'Обновлено',
  refreshingBuildsBtn: 'Обновление сборок...',
  refreshBuildsNowBtn: 'Обновить сборки сейчас',
  installTip:
    'Установите Stash через меню браузера (Добавить на главный экран) для полноэкранной работы офлайн рядом с клавиатурой.',
  appUpdatesTitle: 'Обновления',
  appCurrentVersion: 'Текущая версия',
  checkForUpdatesBtn: 'Проверить обновления',
  checkingUpdatesBtn: 'Проверка...',
  appUpToDateMsg: (ver) => `Установлена последняя версия (${ver}).`,
  appUpdateAvailableMsg: (ver, size) =>
    `Доступна новая версия v${ver}${size ? ` (${size})` : ''}!`,
  downloadUpdateApkBtn: (ver) => `Скачать обновление (v${ver})`,
  apkInPlaceNote:
    'Устанавливается поверх текущей версии — тема, язык и аккаунт сохранятся.',
  webUpdateReadyMsg: 'Доступна новая версия Stash.',
  reloadToUpdateBtn: 'Обновить сейчас',
  updateOfflineMsg: 'Подключитесь к интернету для проверки обновлений.',
  updateErrorMsg: 'Не удалось проверить обновления. Попробуйте позже.',
};

export const TRANSLATIONS: Record<Language, Translations> = {
  en: EN,
  ru: RU,
  fa: FA,
};

export function translateBuildSummary(summary: string, lang: Language): string {
  if (!summary || lang === 'en') return summary;
  if (lang === 'ru') {
    return summary
      .replace(/^Patch\s+([^\s]+)\s+guide:\s*/i, 'Гайд патча $1: ')
      .replace(/^In-Game\s+guide:\s*/i, 'Внутриигровой гайд: ')
      .replace(/^Patch\s+([^\s]+)\s+reference guide by\s+/i, 'Гайд патча $1 от ')
      .replace(/^Live pub stats progression:\s*/i, 'Сборка по статистике пабов: ')
      .replace(/^Live pub stats progression for this role\.$/i, 'Сборка по статистике пабов для этой роли.')
      .replace(/^Alternative\s+(.+?)\s+route:\s*/i, 'Альтернативный билд ($1): ')
      .replace(/^Spell-focused build around\s+/i, 'Магический билд через ')
      .replace(/^Right-click & skirmish build around\s+/i, 'Физический билд через ')
      .replace(/^Scaling farm route around\s+/i, 'Фарм-билд в лейт через ')
      .replace(/^Frontline & team aura build around\s+/i, 'Танк и ауры через ')
      .replace(/^Team utility & save route around\s+/i, 'Саппорт и сейв через ');
  }
  return summary
    .replace(/^Patch\s+([^\s]+)\s+guide:\s*/i, 'راهنمای پچ $1: ')
    .replace(/^In-Game\s+guide:\s*/i, 'راهنمای داخل بازی: ')
    .replace(/^Patch\s+([^\s]+)\s+reference guide by\s+/i, 'راهنمای پچ $1 از ')
    .replace(/^Live pub stats progression:\s*/i, 'روند آیتم‌های آمار زنده: ')
    .replace(/^Live pub stats progression for this role\.$/i, 'روند آیتم‌های آمار زنده برای این نقش.')
    .replace(/^Alternative\s+(.+?)\s+route:\s*/i, 'مسیر جایگزین $1: ')
    .replace(/^Spell-focused build around\s+/i, 'بیلد جادویی با محوریت ')
    .replace(/^Right-click & skirmish build around\s+/i, 'بیلد فیزیکال و درگیری با محوریت ')
    .replace(/^Scaling farm route around\s+/i, 'بیلد فارم و اسکیلینگ با محوریت ')
    .replace(/^Frontline & team aura build around\s+/i, 'بیلد تانک و اورا با محوریت ')
    .replace(/^Team utility & save route around\s+/i, 'بیلد ساپورت و سیو تیم با محوریت ');
}

export function formatRelativeTimeLocalized(isoString: string, lang: Language): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) {
    return lang === 'fa' ? 'نامشخص' : lang === 'ru' ? 'Неизвестно' : 'Unknown';
  }
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) {
    return lang === 'fa' ? 'هم‌اکنون' : lang === 'ru' ? 'только что' : 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'fa'
      ? `${diffMin} دقیقه پیش`
      : lang === 'ru'
        ? `${diffMin} мин назад`
        : `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return lang === 'fa'
      ? `${diffHr} ساعت پیش`
      : lang === 'ru'
        ? `${diffHr} ч назад`
        : `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 14) {
    return lang === 'fa'
      ? `${diffDay} روز پیش`
      : lang === 'ru'
        ? `${diffDay} дн назад`
        : `${diffDay}d ago`;
  }
  const locale = lang === 'fa' ? 'fa-IR' : lang === 'ru' ? 'ru-RU' : 'en-US';
  return new Date(ts).toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatExactTimestampLocalized(isoString: string, lang: Language): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return isoString;
  const locale = lang === 'fa' ? 'fa-IR' : lang === 'ru' ? 'ru-RU' : 'en-US';
  return new Date(ts).toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
