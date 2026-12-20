export interface OpenDotaPlayerSearchResult {
  account_id: number;
  personaname: string;
  avatarfull?: string;
  last_match_time?: string | null;
  similarity?: number;
}

export interface OpenDotaPlayerProfile {
  account_id: number;
  personaname: string;
  avatarfull?: string;
  rank_tier?: number | null;
  leaderboard_rank?: number | null;
}

export interface OpenDotaRecentMatch {
  match_id: number;
  player_slot: number;
  radiant_win: boolean;
  duration: number;
  game_mode: number;
  lobby_type: number;
  hero_id: number;
  start_time: number;
  kills: number;
  deaths: number;
  assists: number;
  gold_per_min?: number;
  xp_per_min?: number;
  average_rank?: number | null;
  party_size?: number | null;
  leaver_status?: number;
}

export interface OpenDotaPickBan {
  is_pick: boolean;
  hero_id: number;
  team: 0 | 1;
  order: number;
}

export interface OpenDotaPermanentBuff {
  permanent_buff: number;
  stack_count?: number;
}

export interface OpenDotaMatchPlayer {
  account_id?: number | null;
  player_slot: number;
  hero_id: number;
  personaname?: string | null;
  name?: string | null;
  level: number;
  kills: number;
  deaths: number;
  assists: number;
  last_hits: number;
  denies: number;
  net_worth?: number | null;
  total_gold?: number | null;
  gold_per_min?: number | null;
  xp_per_min?: number | null;
  hero_damage?: number | null;
  tower_damage?: number | null;
  hero_healing?: number | null;
  item_0?: number | null;
  item_1?: number | null;
  item_2?: number | null;
  item_3?: number | null;
  item_4?: number | null;
  item_5?: number | null;
  backpack_0?: number | null;
  backpack_1?: number | null;
  backpack_2?: number | null;
  item_neutral?: number | null;
  item_neutral2?: number | null;
  aghanims_scepter?: number | null;
  aghanims_shard?: number | null;
  rank_tier?: number | null;
  permanent_buffs?: OpenDotaPermanentBuff[] | null;
}

export interface OpenDotaMatchDetail {
  match_id: number;
  radiant_win: boolean;
  duration: number;
  start_time: number;
  radiant_score: number;
  dire_score: number;
  patch?: number | null;
  game_mode: number;
  lobby_type: number;
  tower_status_radiant: number;
  tower_status_dire: number;
  barracks_status_radiant: number;
  barracks_status_dire: number;
  picks_bans?: OpenDotaPickBan[] | null;
  players: OpenDotaMatchPlayer[];
  average_rank?: number | null;
  radiant_gold_adv?: number[] | null;
  /** True only for the built-in local showcase demo match */
  isDemo?: boolean;
}

export interface PinnedPlayer {
  accountId: number;
  name: string;
  avatarUrl?: string;
  rankTier?: number | null;
  pinnedAt: string;
}

export interface OpenDotaPlayerHeroStat {
  hero_id: number;
  games: number;
  win: number;
  last_played: number;
}

export type MatchPosterStyle = 'broadcast' | 'story';

export interface CachedMatchEntry {
  matchId: number;
  radiantWin: boolean;
  radiantScore: number;
  direScore: number;
  duration: number;
  startTime: number;
  averageRank?: number | null;
  cachedAt: string;
  isDemo?: boolean;
}

export interface OpenDotaHeroMeta {
  id: number;
  name: string;
  shortName: string;
  iconUrl: string;
}

export interface OpenDotaConstants {
  itemIds: Record<string, string>;
  patches: Record<string, string>;
  heroes: Record<string, OpenDotaHeroMeta>;
  fetchedAt: number;
}
