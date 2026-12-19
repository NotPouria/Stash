export type PrimaryAttribute = 'str' | 'agi' | 'int' | 'all';

export type PositionId = 1 | 2 | 3 | 4 | 5;

export type RankBracketKey = 'low' | 'mid' | 'high';

export interface RankPositionStat {
  matchCount: number;
  winRate: number;
  pickRate: number;
}

export type SkillSlotKey = 'Q' | 'W' | 'E' | 'R' | 'T' | '+';

export interface AbilityMeta {
  id: number;
  key: 'Q' | 'W' | 'E' | 'R';
  name: string;
  slug: string;
  iconUrl: string;
}

export interface ItemEntry {
  id: number;
  name: string;
  shortName: string;
  cost: number;
  iconUrl: string;
  qty?: number;
  avgMinute?: number;
  pickRate?: number;
  winRate?: number;
  tip?: string;
}

export interface ItemPhases {
  starting: ItemEntry[];
  early: ItemEntry[];
  core: ItemEntry[];
  late: ItemEntry[];
  situational?: ItemEntry[];
}

export interface SkillLevelStep {
  level: number; // 1..18
  slot: SkillSlotKey;
  abilityName: string;
}

export interface TalentOption {
  id: number;
  name: string;
  pickRate: number;
  winRate: number;
  recommended: boolean;
}

export interface TalentTier {
  level: 10 | 15 | 20 | 25;
  left: TalentOption;
  right: TalentOption;
}

export type BuildSource = 'torte' | 'immortal' | 'stratz';

export type AbilityTipsMap = Partial<Record<'Q' | 'W' | 'E' | 'R', string>>;

export interface NeutralItemEntry {
  id: number;
  name: string;
  shortName: string;
  tier: 1 | 2 | 3 | 4 | 5;
  iconUrl: string;
  pickRate: number;
  winRate: number;
}

export interface NeutralTierGroup {
  tier: 1 | 2 | 3 | 4 | 5;
  timing?: string;
  items: NeutralItemEntry[];
}

export interface HeroMatchupEntry {
  heroId: number;
  name: string;
  shortName: string;
  iconUrl: string;
  winRate: number;
  advantage: number;
  matchCount: number;
}

export interface HeroCounters {
  worstAgainst: HeroMatchupEntry[];
  bestAgainst: HeroMatchupEntry[];
}

export interface BuildPath {
  id: string;
  name: string;
  tag: string;
  source?: BuildSource;
  preserveOrder?: boolean;
  guidePatch?: string;
  summary: string;
  winRate?: number;
  pickRate?: number;
  matchCount?: number;
  items: ItemPhases;
  skillOrder?: SkillLevelStep[];
  talents?: TalentTier[];
  abilityTips?: AbilityTipsMap;
}

export interface PositionBuild {
  position: PositionId;
  label: string;
  shortLabel: string;
  sufficientData: boolean;
  matchCount: number;
  pickRate: number;
  winRate: number;
  rankStats?: Partial<Record<RankBracketKey, RankPositionStat>>;
  items: ItemPhases;
  neutralItems?: NeutralTierGroup[];
  skillOrder: SkillLevelStep[];
  talents: TalentTier[];
  buildPaths?: BuildPath[];
}

export interface HeroBuild {
  id: number;
  name: string;
  shortName: string;
  primaryAttr: PrimaryAttribute;
  iconUrl: string;
  aliases: string[];
  defaultPosition: PositionId;
  abilities: AbilityMeta[];
  counters?: HeroCounters;
  positions: Partial<Record<PositionId, PositionBuild>>;
}

export interface BuildsDataset {
  schemaVersion: 1;
  patch: string;
  generatedAt: string;
  source: 'stratz' | 'mock';
  bracket: string;
  heroes: HeroBuild[];
}

export type HeroNotesMap = Record<string, string>;

export interface NotesBackupPayload {
  app: 'Stash';
  version: 1;
  exportedAt: string;
  notes: HeroNotesMap;
}
