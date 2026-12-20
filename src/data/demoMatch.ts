import type { OpenDotaMatchDetail } from '../types/matches';

export const DEMO_MATCH_ID = 8149273510;

/**
 * Realistic 10-player showcase match with valid Dota 2 tower/barracks bitmasks,
 * full 1-to-10 draft pick order, backpacks, neutral items, Aghanim's Scepter &
 * Shard flags, and an anonymous player ("Private Acc" fallback) so the entire
 * 1600x900 broadcast poster can be verified immediately offline or online.
 */
export const DEMO_MATCH: OpenDotaMatchDetail = {
  match_id: DEMO_MATCH_ID,
  radiant_win: false,
  duration: 2618, // 43:38
  start_time: Math.floor(Date.now() / 1000) - 5400,
  radiant_score: 34,
  dire_score: 46,
  patch: 61, // 7.42
  game_mode: 22, // Ranked All Pick
  lobby_type: 7, // Ranked
  // Radiant: only T3 Top standing (bit 2 = 4); T1/T2 Top, all Mid, all Bot & both T4s down
  tower_status_radiant: 4,
  // Dire: T3 Top (4) + T3 Mid (32) + T2 Bot (128) + T3 Bot (256) + T4 Top (512) + T4 Bot (1024) = 1956
  tower_status_dire: 1956,
  // Radiant barracks: Top Melee (1) + Top Ranged (2) standing = 3; Mid & Bot destroyed
  barracks_status_radiant: 3,
  // Dire barracks: all 6 standing = 63
  barracks_status_dire: 63,
  average_rank: 63, // Ancient III
  isDemo: true,
  picks_bans: [
    { is_pick: true, hero_id: 5, team: 0, order: 0 }, // 1. Crystal Maiden (Rad)
    { is_pick: true, hero_id: 26, team: 1, order: 1 }, // 2. Lion (Dire)
    { is_pick: true, hero_id: 123, team: 0, order: 2 }, // 3. Hoodwink (Rad)
    { is_pick: true, hero_id: 86, team: 1, order: 3 }, // 4. Rubick (Dire)
    { is_pick: true, hero_id: 2, team: 0, order: 4 }, // 5. Axe (Rad)
    { is_pick: true, hero_id: 129, team: 1, order: 5 }, // 6. Mars (Dire)
    { is_pick: true, hero_id: 1, team: 0, order: 6 }, // 7. Anti-Mage (Rad)
    { is_pick: true, hero_id: 41, team: 1, order: 7 }, // 8. Faceless Void (Dire)
    { is_pick: true, hero_id: 13, team: 0, order: 8 }, // 9. Puck (Rad)
    { is_pick: true, hero_id: 17, team: 1, order: 9 }, // 10. Storm Spirit (Dire)
  ],
  players: [
    // ======================== RADIANT (0-4) ========================
    {
      account_id: 142810924,
      player_slot: 0,
      hero_id: 1, // Anti-Mage
      personaname: 'KuroNeko',
      level: 25,
      kills: 11,
      deaths: 6,
      assists: 9,
      last_hits: 412,
      denies: 18,
      net_worth: 26450,
      total_gold: 28120,
      gold_per_min: 644,
      xp_per_min: 785,
      hero_damage: 34280,
      tower_damage: 9840,
      item_0: 63, // power_treads
      item_1: 145, // bfury
      item_2: 147, // manta
      item_3: 208, // abyssal_blade
      item_4: 139, // butterfly
      item_5: 116, // black_king_bar
      backpack_0: 36, // magic_wand
      backpack_1: 11, // quelling_blade
      backpack_2: 46, // tpscroll
      item_neutral: 309, // mind_breaker
      aghanims_scepter: 1,
      aghanims_shard: 0,
      rank_tier: 64,
    },
    {
      account_id: 218493011,
      player_slot: 1,
      hero_id: 13, // Puck
      personaname: 'Valkyrie',
      level: 24,
      kills: 9,
      deaths: 8,
      assists: 14,
      last_hits: 298,
      denies: 12,
      net_worth: 21380,
      total_gold: 23490,
      gold_per_min: 538,
      xp_per_min: 712,
      hero_damage: 41850,
      tower_damage: 3410,
      item_0: 48, // travel_boots
      item_1: 1, // blink
      item_2: 534, // witch_blade
      item_3: 100, // cyclone (Eul's)
      item_4: 235, // octarine_core
      item_5: 108, // ultimate_scepter
      backpack_0: 41, // bottle
      backpack_1: 77, // null_talisman
      backpack_2: 0,
      item_neutral: 298, // craggy_coat
      aghanims_scepter: 1,
      aghanims_shard: 1,
      rank_tier: 63,
    },
    {
      account_id: null,
      player_slot: 2,
      hero_id: 2, // Axe
      personaname: null, // Verifies "Private Acc" anonymous fallback
      level: 22,
      kills: 7,
      deaths: 11,
      assists: 16,
      last_hits: 224,
      denies: 9,
      net_worth: 16890,
      total_gold: 18640,
      gold_per_min: 427,
      xp_per_min: 610,
      hero_damage: 29420,
      tower_damage: 2150,
      item_0: 50, // phase_boots
      item_1: 127, // blade_mail
      item_2: 1, // blink
      item_3: 116, // black_king_bar
      item_4: 119, // shivas_guard
      item_5: 36, // magic_wand
      backpack_0: 73, // bracer
      backpack_1: 0,
      backpack_2: 0,
      item_neutral: 376, // paladin_sword
      aghanims_scepter: 0,
      aghanims_shard: 1,
      rank_tier: 62,
    },
    {
      account_id: 309812445,
      player_slot: 3,
      hero_id: 123, // Hoodwink
      personaname: 'SquirrelDiff',
      level: 20,
      kills: 4,
      deaths: 9,
      assists: 19,
      last_hits: 146,
      denies: 4,
      net_worth: 12410,
      total_gold: 13820,
      gold_per_min: 317,
      xp_per_min: 505,
      hero_damage: 24190,
      tower_damage: 1280,
      item_0: 180, // arcane_boots
      item_1: 166, // maelstrom
      item_2: 102, // force_staff
      item_3: 232, // aether_lens
      item_4: 36, // magic_wand
      item_5: 42, // ward_observer
      backpack_0: 40, // dust
      backpack_1: 188, // smoke_of_deceit
      backpack_2: 0,
      item_neutral: 288, // grove_bow
      aghanims_scepter: 0,
      aghanims_shard: 1,
      rank_tier: 63,
    },
    {
      account_id: 185420912,
      player_slot: 4,
      hero_id: 5, // Crystal Maiden
      personaname: 'FrostBite',
      level: 19,
      kills: 3,
      deaths: 12,
      assists: 21,
      last_hits: 72,
      denies: 3,
      net_worth: 9820,
      total_gold: 11210,
      gold_per_min: 257,
      xp_per_min: 448,
      hero_damage: 16540,
      tower_damage: 620,
      item_0: 214, // tranquil_boots
      item_1: 254, // glimmer_cape
      item_2: 102, // force_staff
      item_3: 116, // black_king_bar
      item_4: 36, // magic_wand
      item_5: 218, // ward_dispenser
      backpack_0: 40, // dust
      backpack_1: 0,
      backpack_2: 0,
      item_neutral: 356, // trusty_shovel
      aghanims_scepter: 0,
      aghanims_shard: 1,
      rank_tier: 61,
    },

    // ======================== DIRE (128-132) ========================
    {
      account_id: 94128301,
      player_slot: 128,
      hero_id: 41, // Faceless Void
      personaname: 'ChronoKing',
      level: 27,
      kills: 15,
      deaths: 4,
      assists: 17,
      last_hits: 448,
      denies: 22,
      net_worth: 31840,
      total_gold: 33920,
      gold_per_min: 777,
      xp_per_min: 892,
      hero_damage: 49120,
      tower_damage: 14680,
      item_0: 63, // power_treads
      item_1: 158, // mjollnir
      item_2: 116, // black_king_bar
      item_3: 160, // skadi
      item_4: 139, // butterfly
      item_5: 156, // satanic
      backpack_0: 172, // mask_of_madness
      backpack_1: 36, // magic_wand
      backpack_2: 110, // refresher
      item_neutral: 378, // orb_of_destruction
      aghanims_scepter: 1,
      aghanims_shard: 1,
      rank_tier: 65,
    },
    {
      account_id: 164820193,
      player_slot: 129,
      hero_id: 17, // Storm Spirit
      personaname: 'ZipZap',
      level: 26,
      kills: 14,
      deaths: 6,
      assists: 19,
      last_hits: 356,
      denies: 15,
      net_worth: 27620,
      total_gold: 29480,
      gold_per_min: 675,
      xp_per_min: 834,
      hero_damage: 54360,
      tower_damage: 6240,
      item_0: 63, // power_treads
      item_1: 273, // kaya_and_sange
      item_2: 116, // black_king_bar
      item_3: 96, // sheepstick
      item_4: 250, // bloodthorn
      item_5: 108, // ultimate_scepter
      backpack_0: 41, // bottle
      backpack_1: 36, // magic_wand
      backpack_2: 0,
      item_neutral: 298, // craggy_coat
      aghanims_scepter: 1,
      aghanims_shard: 1,
      rank_tier: 64,
    },
    {
      account_id: 248190334,
      player_slot: 130,
      hero_id: 129, // Mars
      personaname: 'ArenaMaster',
      level: 24,
      kills: 8,
      deaths: 8,
      assists: 25,
      last_hits: 241,
      denies: 11,
      net_worth: 19840,
      total_gold: 21560,
      gold_per_min: 494,
      xp_per_min: 694,
      hero_damage: 32610,
      tower_damage: 4920,
      item_0: 50, // phase_boots
      item_1: 1, // blink
      item_2: 116, // black_king_bar
      item_3: 100, // cyclone
      item_4: 110, // refresher
      item_5: 226, // lotus_orb
      backpack_0: 178, // soul_ring
      backpack_1: 73, // bracer
      backpack_2: 0,
      item_neutral: 376, // paladin_sword
      aghanims_scepter: 0,
      aghanims_shard: 1,
      rank_tier: 63,
    },
    {
      account_id: 112948772,
      player_slot: 131,
      hero_id: 86, // Rubick
      personaname: 'GrandMagus',
      level: 22,
      kills: 5,
      deaths: 7,
      assists: 28,
      last_hits: 118,
      denies: 5,
      net_worth: 14920,
      total_gold: 16480,
      gold_per_min: 378,
      xp_per_min: 598,
      hero_damage: 25840,
      tower_damage: 1840,
      item_0: 180, // arcane_boots
      item_1: 232, // aether_lens
      item_2: 1, // blink
      item_3: 108, // ultimate_scepter
      item_4: 254, // glimmer_cape
      item_5: 36, // magic_wand
      backpack_0: 188, // smoke_of_deceit
      backpack_1: 0,
      backpack_2: 0,
      item_neutral: 288, // grove_bow
      aghanims_scepter: 1,
      aghanims_shard: 1,
      rank_tier: 63,
    },
    {
      account_id: 391047218,
      player_slot: 132,
      hero_id: 26, // Lion
      personaname: 'FingerOfDeath',
      level: 21,
      kills: 4,
      deaths: 9,
      assists: 24,
      last_hits: 64,
      denies: 4,
      net_worth: 12180,
      total_gold: 13620,
      gold_per_min: 312,
      xp_per_min: 534,
      hero_damage: 19450,
      tower_damage: 980,
      item_0: 214, // tranquil_boots
      item_1: 1, // blink
      item_2: 254, // glimmer_cape
      item_3: 102, // force_staff
      item_4: 256, // aeon_disk
      item_5: 218, // ward_dispenser
      backpack_0: 36, // magic_wand
      backpack_1: 40, // dust
      backpack_2: 0,
      item_neutral: 356, // trusty_shovel
      aghanims_scepter: 0,
      aghanims_shard: 1,
      rank_tier: 62,
    },
  ],
};
