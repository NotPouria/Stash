/**
 * Offline / Local Development Mock Dataset Generator (--mock)
 * 10 iconic heroes across all 5 positions & 4 primary attributes,
 * demonstrating Torte de Lini (default), ImmortalFaith, and STRATZ Meta builds
 * with item tooltips and per-build skills/talents.
 */

const VALVE_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react';
const heroIconUrl = (slug) => `${VALVE_CDN_BASE}/heroes/${slug}.png`;
const itemIconUrl = (slug) => `${VALVE_CDN_BASE}/items/${slug}.png`;
const abilityIconUrl = (slug) => `${VALVE_CDN_BASE}/abilities/${slug}.png`;
const round1 = (n) => Math.round(n * 10) / 10;

const POSITION_META = {
  1: { label: 'Carry', shortLabel: 'Pos 1' },
  2: { label: 'Mid', shortLabel: 'Pos 2' },
  3: { label: 'Offlane', shortLabel: 'Pos 3' },
  4: { label: 'Soft Sup', shortLabel: 'Pos 4' },
  5: { label: 'Hard Sup', shortLabel: 'Pos 5' },
};

const MOCK_ITEMS = {
  tango: [44, 'Tango', 90],
  branches: [16, 'Iron Branch', 50],
  quelling_blade: [11, 'Quelling Blade', 100],
  circlet: [20, 'Circlet', 155],
  slippers: [14, 'Slippers of Agility', 140],
  gauntlets: [13, 'Gauntlets of Strength', 140],
  mantle: [15, 'Mantle of Intelligence', 140],
  faerie_fire: [237, 'Faerie Fire', 65],
  magic_stick: [34, 'Magic Stick', 200],
  magic_wand: [36, 'Magic Wand', 450],
  blood_grenade: [1122, 'Blood Grenade', 50],
  enchanted_mango: [216, 'Enchanted Mango', 65],
  wind_lace: [244, 'Wind Lace', 250],
  ward_sentry: [43, 'Sentry Ward', 50],
  power_treads: [63, 'Power Treads', 1400],
  phase_boots: [50, 'Phase Boots', 1500],
  arcane_boots: [180, 'Arcane Boots', 1400],
  tranquil_boots: [214, 'Tranquil Boots', 900],
  travel_boots: [48, 'Boots of Travel', 2500],
  wraith_band: [75, 'Wraith Band', 505],
  bracer: [73, 'Bracer', 505],
  null_talisman: [77, 'Null Talisman', 505],
  bottle: [41, 'Bottle', 675],
  falcon_blade: [569, 'Falcon Blade', 1125],
  orb_of_corrosion: [5690, 'Orb of Corrosion', 1050],
  urn_of_shadows: [92, 'Urn of Shadows', 880],
  spirit_vessel: [267, 'Spirit Vessel', 2780],
  witch_blade: [534, 'Witch Blade', 2775],
  devastator: [1806, 'Parasma', 5975],
  blade_mail: [127, 'Blade Mail', 2100],
  glimmer_cape: [254, 'Glimmer Cape', 2150],
  force_staff: [102, 'Force Staff', 2200],
  blink: [1, 'Blink Dagger', 2250],
  bfury: [145, 'Battle Fury', 4100],
  manta: [147, 'Manta Style', 4650],
  black_king_bar: [116, 'Black King Bar', 4050],
  maelstrom: [166, 'Maelstrom', 2950],
  mjollnir: [158, 'Mjollnir', 5500],
  diffusal_blade: [174, 'Diffusal Blade', 2500],
  disperser: [1097, 'Disperser', 6100],
  dragon_lance: [236, 'Dragon Lance', 1900],
  hurricane_pike: [263, 'Hurricane Pike', 4450],
  yasha_and_kaya: [277, 'Yasha and Kaya', 4200],
  ultimate_scepter: [108, "Aghanim's Scepter", 4200],
  aghanims_shard: [609, "Aghanim's Shard", 1400],
  greater_crit: [141, 'Daedalus', 5100],
  abyssal_blade: [208, 'Abyssal Blade', 6250],
  butterfly: [139, 'Butterfly', 5450],
  skadi: [160, 'Eye of Skadi', 5300],
  satanic: [156, 'Satanic', 5050],
  monkey_king_bar: [135, 'Monkey King Bar', 4700],
  sheepstick: [96, 'Scythe of Vyse', 5200],
  sphere: [123, "Linken's Sphere", 4800],
  nullifier: [225, 'Nullifier', 4375],
  refresher: [110, 'Refresher Orb', 5000],
  shivas_guard: [119, "Shiva's Guard", 5175],
  meteor_hammer: [223, 'Meteor Hammer', 2850],
  octarine_core: [235, 'Octarine Core', 4800],
  orchid: [98, 'Orchid Malevolence', 3275],
  bloodthorn: [250, 'Bloodthorn', 6625],
  pipe: [90, 'Pipe of Insight', 3725],
};

function mkItem(slug, opts = {}) {
  const def = MOCK_ITEMS[slug];
  if (!def) throw new Error(`Unknown mock item slug: ${slug}`);
  const [id, name, cost] = def;
  return { id, name, shortName: slug, cost, iconUrl: itemIconUrl(slug), ...opts };
}

function mkAbilities(list) {
  return list.map(([id, key, name, slug]) => ({
    id,
    key,
    name,
    slug,
    iconUrl: abilityIconUrl(slug),
  }));
}

function mkSkillSteps(abilities, keys) {
  const byKey = new Map(abilities.map((a) => [a.key, a.name]));
  return keys.map((slot, idx) => {
    const level = idx + 1;
    let abilityName = byKey.get(slot) || 'Attribute Bonus';
    if (slot === 'T') abilityName = `Level ${level} Talent`;
    if (slot === '+') abilityName = 'Attribute Bonus';
    return { level, slot, abilityName };
  });
}

function mkTalent(level, leftName, leftPick, leftWr, rightName, rightPick, rightWr, baseId) {
  const leftRec = leftPick >= rightPick;
  return {
    level,
    left: { id: baseId, name: leftName, pickRate: leftPick, winRate: leftWr, recommended: leftRec },
    right: { id: baseId + 1, name: rightName, pickRate: rightPick, winRate: rightWr, recommended: !leftRec },
  };
}

function mkPos(pos, matchCount, pickRate, winRate, torteItems, stratzItems, abilities, skillKeys, talents, extraPaths = [], abilityTips = undefined, neutralItems = undefined) {
  const defaultSkillOrder = mkSkillSteps(abilities, skillKeys);
  const torteCoreNames = torteItems.core.slice(0, 3).map((i) => i.name).join(' → ');
  const stratzCoreNames = stratzItems.core.slice(0, 2).map((i) => i.name).join(' → ');

  const buildPaths = [
    {
      id: 'torte',
      name: 'Torte de Lini',
      tag: 'Guide',
      source: 'torte',
      preserveOrder: true,
      guidePatch: '7.42a',
      summary: `Patch 7.42a guide: ${torteCoreNames}`,
      winRate: round1(winRate + 0.7),
      matchCount: Math.round(matchCount * 0.62),
      items: torteItems,
      skillOrder: defaultSkillOrder,
      talents,
      ...(abilityTips ? { abilityTips } : {}),
    },
    ...extraPaths.map(({ skillKeys: sk, ...rest }) => ({
      ...rest,
      skillOrder: sk ? mkSkillSteps(abilities, sk) : defaultSkillOrder,
      talents: rest.talents ?? talents,
    })),
    {
      id: 'stratz_meta',
      name: 'STRATZ Meta',
      tag: 'Stats',
      source: 'stratz',
      preserveOrder: false,
      summary: `Live pub stats progression: ${stratzCoreNames}`,
      winRate,
      matchCount: Math.round(matchCount * 0.78),
      items: stratzItems,
      skillOrder: defaultSkillOrder,
      talents,
    },
  ];

  return {
    position: pos,
    label: POSITION_META[pos].label,
    shortLabel: POSITION_META[pos].shortLabel,
    sufficientData: true,
    matchCount,
    pickRate,
    winRate,
    rankStats: {
      low: { matchCount: Math.round(matchCount * 1.4), winRate: round1(winRate + 0.8), pickRate },
      mid: { matchCount: Math.round(matchCount * 0.8), winRate, pickRate },
      high: { matchCount: Math.round(matchCount * 0.4), winRate: round1(winRate - 0.6), pickRate },
    },
    items: buildPaths[0].items,
    ...(neutralItems ? { neutralItems } : {}),
    skillOrder: buildPaths[0].skillOrder,
    talents: buildPaths[0].talents,
    buildPaths,
  };
}

export function buildMockDataset() {
  const heroes = [];

  // 1. Riki — Pos 1
  {
    const abilities = mkAbilities([
      [5142, 'Q', 'Smoke Screen', 'riki_smoke_screen'],
      [5143, 'W', 'Blink Strike', 'riki_blink_strike'],
      [5144, 'E', 'Tricks of the Trade', 'riki_tricks_of_the_trade'],
      [5145, 'R', 'Cloak and Dagger', 'riki_backstab'],
    ]);
    const talents = [
      mkTalent(10, '+8% Cloak and Dagger Move Speed', 58.2, 53.1, '+50 Smoke Screen Radius', 41.8, 51.4, 6100),
      mkTalent(15, '+25% Tricks of the Trade Agility', 66.4, 54.8, '-3s Smoke Screen Cooldown', 33.6, 52.1, 6102),
      mkTalent(20, '+0.35 Backstab Multiplier', 71.5, 56.2, '+250 Blink Strike Cast Range', 28.5, 53.4, 6104),
      mkTalent(25, '-4s Tricks of the Trade Cooldown', 62.0, 57.5, 'Smoke Screen Applies 40% Slow', 38.0, 55.1, 6106),
    ];
    const start = [mkItem('tango'), mkItem('quelling_blade'), mkItem('magic_stick'), mkItem('slippers'), mkItem('branches', { qty: 2 })];
    const torteItems = {
      starting: start,
      early: [
        mkItem('orb_of_corrosion', { avgMinute: 7, winRate: 53.2, pickRate: 42.1, tip: 'Great early lane pressure and slow to stick onto targets during Smoke Screen.' }),
        mkItem('magic_wand', { avgMinute: 6, winRate: 52.0, pickRate: 71.5 }),
      ],
      core: [
        mkItem('power_treads', { avgMinute: 7, winRate: 52.4, pickRate: 88.2 }),
        mkItem('diffusal_blade', { avgMinute: 14, winRate: 54.6, pickRate: 84.3, tip: 'Core first power spike on Riki — slows enemies inside Smoke Screen and burns mana fast.' }),
        mkItem('manta', { avgMinute: 23, winRate: 56.4, pickRate: 61.8, tip: 'Dispels Dust and silences so you can safely re-enter stealth or escape fights.' }),
        mkItem('aghanims_shard', { avgMinute: 21, winRate: 55.9, pickRate: 44.2, tip: 'Prevents allies from targeting enemies trapped inside Smoke Screen.' }),
        mkItem('disperser', { avgMinute: 31, winRate: 59.1, pickRate: 49.5, tip: 'Upgrades Diffusal into an extra dispel and huge burst of movement speed.' }),
      ],
      late: [
        mkItem('ultimate_scepter', { avgMinute: 28, winRate: 57.3, pickRate: 38.0 }),
        mkItem('abyssal_blade', { avgMinute: 39, winRate: 61.2, pickRate: 18.6 }),
      ],
      situational: [
        mkItem('black_king_bar', { avgMinute: 27, winRate: 54.2, pickRate: 29.4 }),
        mkItem('nullifier', { avgMinute: 35, winRate: 60.4, pickRate: 31.2, tip: 'Shuts down Ghost Scepter, Force Staff, and Glimmer Cape on supports.' }),
        mkItem('sphere', { avgMinute: 35, winRate: 56.8, pickRate: 11.4 }),
      ],
    };
    const stratzItems = {
      starting: start,
      early: [
        mkItem('magic_wand', { avgMinute: 6, winRate: 52.0, pickRate: 71.5 }),
        mkItem('power_treads', { avgMinute: 7, winRate: 52.4, pickRate: 88.2 }),
        mkItem('orb_of_corrosion', { avgMinute: 8, winRate: 53.2, pickRate: 42.1 }),
      ],
      core: [
        mkItem('diffusal_blade', { avgMinute: 14, winRate: 54.6, pickRate: 84.3 }),
        mkItem('aghanims_shard', { avgMinute: 21, winRate: 55.9, pickRate: 44.2 }),
        mkItem('manta', { avgMinute: 23, winRate: 56.4, pickRate: 61.8 }),
        mkItem('ultimate_scepter', { avgMinute: 28, winRate: 57.3, pickRate: 38.0 }),
      ],
      late: [
        mkItem('disperser', { avgMinute: 31, winRate: 59.1, pickRate: 49.5 }),
        mkItem('greater_crit', { avgMinute: 37, winRate: 58.9, pickRate: 24.5 }),
        mkItem('abyssal_blade', { avgMinute: 39, winRate: 61.2, pickRate: 18.6 }),
      ],
      situational: [
        mkItem('nullifier', { avgMinute: 35, winRate: 60.4, pickRate: 31.2 }),
        mkItem('black_king_bar', { avgMinute: 27, winRate: 54.2, pickRate: 29.4 }),
        mkItem('monkey_king_bar', { avgMinute: 36, winRate: 57.4, pickRate: 14.2 }),
      ],
    };
    const immortalPath = {
      id: 'immortal',
      name: 'ImmortalFaith',
      tag: 'Guide',
      source: 'immortal',
      preserveOrder: true,
      guidePatch: '7.42a',
      summary: 'Patch 7.42a guide: Diffusal Blade → Manta Style → Disperser',
      winRate: 55.4,
      matchCount: 16400,
      items: {
        starting: start,
        early: [
          mkItem('wraith_band', { avgMinute: 5, winRate: 52.8, pickRate: 34.0, tip: 'Helps with last-hitting and laning presence.' }),
          mkItem('magic_wand', { avgMinute: 6, winRate: 52.0, pickRate: 71.5 }),
          mkItem('power_treads', { avgMinute: 7, winRate: 52.4, pickRate: 88.2 }),
        ],
        core: [
          mkItem('diffusal_blade', { avgMinute: 14, winRate: 54.6, pickRate: 84.3, tip: 'First core item — gives kill threat on any lane.' }),
          mkItem('manta', { avgMinute: 23, winRate: 56.4, pickRate: 61.8 }),
          mkItem('disperser', { avgMinute: 31, winRate: 59.1, pickRate: 49.5 }),
          mkItem('skadi', { avgMinute: 34, winRate: 59.8, pickRate: 21.0 }),
          mkItem('ultimate_scepter', { avgMinute: 28, winRate: 57.3, pickRate: 38.0 }),
        ],
        late: [
          mkItem('greater_crit', { avgMinute: 37, winRate: 58.9, pickRate: 24.5 }),
          mkItem('butterfly', { avgMinute: 36, winRate: 59.6, pickRate: 16.4 }),
        ],
        situational: [
          mkItem('nullifier', { avgMinute: 35, winRate: 60.4, pickRate: 31.2 }),
          mkItem('black_king_bar', { avgMinute: 27, winRate: 54.2, pickRate: 29.4 }),
        ],
      },
      skillKeys: ['W', 'E', 'W', 'Q', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'],
    };
    const rikiTips = {
      Q: 'Drop Smoke Screen right after Blink Strike so enemies cannot cast escape spells or fight back.',
      W: 'Your gap-closer and escape — save one charge to jump back to an ally or creep if a fight goes wrong.',
      E: 'Use Tricks of the Trade to dodge stuns, wait out Dust duration, or burst targets inside Smoke Screen.',
      R: 'Backstab scales directly with Agility — always aim to strike from behind.',
    };
    const rikiNeutrals = [
      { tier: 1, items: [{ id: 1600, name: 'Occult Bracelet', shortName: 'occult_bracelet', tier: 1, iconUrl: itemIconUrl('occult_bracelet'), pickRate: 38.4, winRate: 53.6 }, { id: 1601, name: 'Spark of Courage', shortName: 'spark_of_courage', tier: 1, iconUrl: itemIconUrl('spark_of_courage'), pickRate: 31.2, winRate: 54.1 }] },
      { tier: 2, items: [{ id: 1602, name: 'Gossamer Cape', shortName: 'gossamer_cape', tier: 2, iconUrl: itemIconUrl('gossamer_cape'), pickRate: 35.0, winRate: 54.4 }] },
      { tier: 3, items: [{ id: 1603, name: 'Serrated Shiv', shortName: 'serrated_shiv', tier: 3, iconUrl: itemIconUrl('serrated_shiv'), pickRate: 41.2, winRate: 56.2 }] },
    ];
    heroes.push({
      id: 32,
      name: 'Riki',
      shortName: 'riki',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('riki'),
      aliases: ['rikimaru', 'sa'],
      defaultPosition: 1,
      abilities,
      counters: {
        worstAgainst: [
          { heroId: 2, name: 'Axe', shortName: 'axe', iconUrl: heroIconUrl('axe'), winRate: 46.8, advantage: -3.4, matchCount: 1840 },
          { heroId: 41, name: 'Faceless Void', shortName: 'faceless_void', iconUrl: heroIconUrl('faceless_void'), winRate: 48.2, advantage: -2.1, matchCount: 1420 },
        ],
        bestAgainst: [
          { heroId: 5, name: 'Crystal Maiden', shortName: 'crystal_maiden', iconUrl: heroIconUrl('crystal_maiden'), winRate: 57.6, advantage: 3.1, matchCount: 2110 },
          { heroId: 53, name: "Nature's Prophet", shortName: 'furion', iconUrl: heroIconUrl('furion'), winRate: 56.4, advantage: 2.5, matchCount: 980 },
        ],
        bestWith: [
          { heroId: 2, name: 'Axe', shortName: 'axe', iconUrl: heroIconUrl('axe'), winRate: 55.8, advantage: 2.4, matchCount: 1620 },
          { heroId: 5, name: 'Crystal Maiden', shortName: 'crystal_maiden', iconUrl: heroIconUrl('crystal_maiden'), winRate: 54.9, advantage: 1.9, matchCount: 1290 },
        ],
      },
      positions: {
        1: mkPos(1, 29400, 64.2, 53.6, torteItems, stratzItems, abilities, ['W', 'Q', 'W', 'E', 'W', 'R', 'W', 'E', 'E', 'T', 'E', 'R', 'Q', 'Q', 'T', 'Q', '+', 'R'], talents, [immortalPath], rikiTips, rikiNeutrals),
      },
    });
  }

  // 2. Shadow Fiend (SF) — Pos 2 (Magic + Physical)
  {
    const abilities = mkAbilities([
      [5059, 'Q', 'Shadowraze', 'nevermore_shadowraze1'],
      [5062, 'W', 'Necromastery', 'nevermore_necromastery'],
      [5063, 'E', 'Presence of the Dark Lord', 'nevermore_dark_lord'],
      [5064, 'R', 'Requiem of Souls', 'nevermore_requiem'],
    ]);
    const talents = [
      mkTalent(10, '+25 Shadowraze Damage', 64.1, 51.8, '+25 Attack Speed', 35.9, 50.2, 6200),
      mkTalent(15, '+120 Shadowraze Stack Damage', 61.2, 53.0, 'Presence Affects Buildings', 38.8, 51.6, 6202),
      mkTalent(20, '+0.3s Requiem Fear Per Line', 58.5, 54.4, '+2 Damage Per Soul', 41.5, 53.1, 6204),
      mkTalent(25, '-3s Shadowraze Cooldown', 54.0, 56.2, '-5 Presence Armor', 46.0, 55.4, 6206),
    ];
    const start = [mkItem('tango'), mkItem('circlet'), mkItem('enchanted_mango', { qty: 2 }), mkItem('branches', { qty: 3 })];
    const magicItems = {
      starting: start,
      early: [
        mkItem('bottle', { avgMinute: 3, winRate: 51.4, pickRate: 82.0, tip: 'Control water and power runes to keep spamming Shadowraze.' }),
        mkItem('magic_wand', { avgMinute: 6, winRate: 51.2, pickRate: 68.4 }),
      ],
      core: [
        mkItem('yasha_and_kaya', { avgMinute: 16, winRate: 53.8, pickRate: 54.1, tip: 'Faster cast speed makes Requiem and Razes much harder to dodge.' }),
        mkItem('blink', { avgMinute: 20, winRate: 54.9, pickRate: 62.4, tip: 'Essential for instant Requiem initiation on priority targets.' }),
        mkItem('black_king_bar', { avgMinute: 24, winRate: 54.2, pickRate: 71.0 }),
        mkItem('ultimate_scepter', { avgMinute: 28, winRate: 57.5, pickRate: 48.2 }),
      ],
      late: [
        mkItem('travel_boots', { avgMinute: 26, winRate: 55.1, pickRate: 46.0 }),
        mkItem('refresher', { avgMinute: 35, winRate: 61.3, pickRate: 31.4 }),
        mkItem('sheepstick', { avgMinute: 37, winRate: 60.1, pickRate: 24.0 }),
      ],
      situational: [
        mkItem('sphere', { avgMinute: 33, winRate: 54.8, pickRate: 12.1 }),
        mkItem('shivas_guard', { avgMinute: 35, winRate: 56.9, pickRate: 14.3 }),
      ],
    };
    const physPath = {
      id: 'immortal',
      name: 'ImmortalFaith',
      tag: 'Guide',
      source: 'immortal',
      preserveOrder: true,
      guidePatch: '7.42a',
      summary: 'Patch 7.42a guide: Dragon Lance → Black King Bar → Daedalus',
      winRate: 52.8,
      matchCount: 14200,
      items: {
        starting: start,
        early: [
          mkItem('bottle', { avgMinute: 3, winRate: 51.4, pickRate: 82.0 }),
          mkItem('power_treads', { avgMinute: 7, winRate: 51.9, pickRate: 52.0 }),
        ],
        core: [
          mkItem('dragon_lance', { avgMinute: 14, winRate: 52.4, pickRate: 44.0, tip: 'Extra attack range and agility for physical right-click SF.' }),
          mkItem('black_king_bar', { avgMinute: 23, winRate: 54.2, pickRate: 71.0 }),
          mkItem('greater_crit', { avgMinute: 29, winRate: 57.8, pickRate: 36.2 }),
          mkItem('satanic', { avgMinute: 35, winRate: 59.4, pickRate: 28.0 }),
        ],
        late: [
          mkItem('hurricane_pike', { avgMinute: 27, winRate: 55.4, pickRate: 39.0 }),
          mkItem('butterfly', { avgMinute: 36, winRate: 59.9, pickRate: 22.1 }),
        ],
        situational: [
          mkItem('monkey_king_bar', { avgMinute: 34, winRate: 56.5, pickRate: 15.8 }),
          mkItem('manta', { avgMinute: 25, winRate: 54.9, pickRate: 13.4 }),
        ],
      },
      skillKeys: ['W', 'Q', 'W', 'Q', 'W', 'Q', 'W', 'E', 'E', 'T', 'R', 'R', 'E', 'E', 'T', 'Q', '+', 'R'],
    };
    heroes.push({
      id: 11,
      name: 'Shadow Fiend',
      shortName: 'nevermore',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('nevermore'),
      aliases: ['sf', 'nevermore'],
      defaultPosition: 2,
      abilities,
      positions: {
        2: mkPos(2, 42800, 68.4, 51.9, magicItems, magicItems, abilities, ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'], talents, [physPath]),
      },
    });
  }

  // 3. Faceless Void — Pos 1 (Battle Fury vs Maelstrom separated!)
  {
    const abilities = mkAbilities([
      [5182, 'Q', 'Time Walk', 'faceless_void_time_walk'],
      [5183, 'W', 'Time Dilation', 'faceless_void_time_dilation'],
      [5184, 'E', 'Time Lock', 'faceless_void_time_lock'],
      [5185, 'R', 'Chronosphere', 'faceless_void_chronosphere'],
    ]);
    const talents = [
      mkTalent(10, '+0.5s Time Walk Backtrack', 61.5, 51.8, '+6s Time Dilation Slow', 38.5, 50.1, 6300),
      mkTalent(15, '-1s Time Walk Cooldown', 69.2, 53.2, '+50 Time Lock Damage', 30.8, 51.4, 6302),
      mkTalent(20, '+95 Attack Speed in Chrono', 64.0, 54.9, '+120 Time Walk Range', 36.0, 53.0, 6304),
      mkTalent(25, '20% Backtrack', 57.8, 56.8, '+140 Chronosphere AoE', 42.2, 55.4, 6306),
    ];
    const start = [mkItem('tango'), mkItem('quelling_blade'), mkItem('slippers'), mkItem('circlet'), mkItem('branches', { qty: 2 })];
    const bfItems = {
      starting: start,
      early: [mkItem('magic_wand', { avgMinute: 6, winRate: 51.0, pickRate: 76.0 }), mkItem('power_treads', { avgMinute: 7, winRate: 51.6, pickRate: 91.0 })],
      core: [
        mkItem('bfury', { avgMinute: 16, winRate: 53.8, pickRate: 58.2, tip: 'Best scaling farming accelerator when your lane is stable.' }),
        mkItem('manta', { avgMinute: 24, winRate: 56.1, pickRate: 52.4 }),
        mkItem('black_king_bar', { avgMinute: 27, winRate: 54.4, pickRate: 63.1 }),
        mkItem('skadi', { avgMinute: 32, winRate: 58.2, pickRate: 34.0 }),
      ],
      late: [
        mkItem('butterfly', { avgMinute: 35, winRate: 59.5, pickRate: 31.0 }),
        mkItem('satanic', { avgMinute: 37, winRate: 60.1, pickRate: 26.0 }),
        mkItem('refresher', { avgMinute: 40, winRate: 62.4, pickRate: 19.2 }),
      ],
      situational: [
        mkItem('monkey_king_bar', { avgMinute: 34, winRate: 56.2, pickRate: 18.4 }),
        mkItem('sphere', { avgMinute: 33, winRate: 55.0, pickRate: 11.2 }),
      ],
    };
    const maelPath = {
      id: 'stratz_maelstrom',
      name: 'Maelstrom Build',
      tag: 'Stats',
      source: 'stratz',
      preserveOrder: false,
      summary: 'Alternative Maelstrom route: Maelstrom → Black King Bar',
      winRate: 51.9,
      matchCount: 11200,
      items: {
        starting: start,
        early: bfItems.early,
        core: [
          mkItem('maelstrom', { avgMinute: 15, winRate: 51.9, pickRate: 36.4 }),
          mkItem('black_king_bar', { avgMinute: 25, winRate: 54.4, pickRate: 63.1 }),
          mkItem('manta', { avgMinute: 26, winRate: 56.1, pickRate: 52.4 }),
        ],
        late: [
          mkItem('mjollnir', { avgMinute: 29, winRate: 57.1, pickRate: 34.2 }),
          mkItem('butterfly', { avgMinute: 35, winRate: 59.5, pickRate: 31.0 }),
          mkItem('satanic', { avgMinute: 37, winRate: 60.1, pickRate: 26.0 }),
        ],
        situational: [
          mkItem('monkey_king_bar', { avgMinute: 34, winRate: 56.2, pickRate: 18.4 }),
          mkItem('nullifier', { avgMinute: 36, winRate: 58.1, pickRate: 10.6 }),
        ],
      },
    };
    heroes.push({
      id: 41,
      name: 'Faceless Void',
      shortName: 'faceless_void',
      primaryAttr: 'agi',
      iconUrl: heroIconUrl('faceless_void'),
      aliases: ['fv', 'void'],
      defaultPosition: 1,
      abilities,
      positions: {
        1: mkPos(1, 38600, 91.2, 52.1, bfItems, bfItems, abilities, ['Q', 'E', 'Q', 'W', 'Q', 'R', 'Q', 'E', 'E', 'T', 'E', 'R', 'W', 'W', 'T', 'W', '+', 'R'], talents, [maelPath]),
      },
    });
  }

  // 4. Axe — Pos 3 (STR)
  {
    const abilities = mkAbilities([
      [5007, 'Q', "Berserker's Call", 'axe_berserkers_call'],
      [5008, 'W', 'Battle Hunger', 'axe_battle_hunger'],
      [5009, 'E', 'Counter Helix', 'axe_counter_helix'],
      [5010, 'R', 'Culling Blade', 'axe_culling_blade'],
    ]);
    const talents = [
      mkTalent(10, '+12% Battle Hunger Slow', 48.0, 51.2, '+10% Movement Speed per Battle Hunger', 52.0, 52.4, 6400),
      mkTalent(15, '+30 Counter Helix Damage', 71.2, 54.1, '+10 Armor', 28.8, 52.0, 6402),
      mkTalent(20, '+150 Culling Blade Threshold', 56.4, 55.2, '+100 Berserker Call AoE', 43.6, 54.0, 6404),
      mkTalent(25, 'Counter Helix Applies on Attack', 44.0, 56.1, '+100 Berserker Call Armor', 56.0, 57.2, 6406),
    ];
    const items = {
      starting: [mkItem('tango'), mkItem('quelling_blade'), mkItem('gauntlets'), mkItem('branches', { qty: 3 })],
      early: [mkItem('phase_boots', { avgMinute: 7, winRate: 53.0, pickRate: 84.0 }), mkItem('bracer', { avgMinute: 5, winRate: 52.4, pickRate: 48.0 })],
      core: [
        mkItem('blade_mail', { avgMinute: 12, winRate: 54.2, pickRate: 91.2, tip: 'Core power spike with Berserker Call — reflects huge physical burst.' }),
        mkItem('blink', { avgMinute: 16, winRate: 55.1, pickRate: 94.5, tip: 'Jump backline heroes immediately after finishing Blade Mail.' }),
        mkItem('black_king_bar', { avgMinute: 25, winRate: 55.8, pickRate: 58.2 }),
        mkItem('aghanims_shard', { avgMinute: 22, winRate: 56.4, pickRate: 51.0 }),
      ],
      late: [
        mkItem('shivas_guard', { avgMinute: 32, winRate: 58.2, pickRate: 34.0 }),
        mkItem('refresher', { avgMinute: 42, winRate: 61.0, pickRate: 14.2 }),
      ],
      situational: [
        mkItem('pipe', { avgMinute: 29, winRate: 56.0, pickRate: 24.5 }),
        mkItem('sphere', { avgMinute: 34, winRate: 55.8, pickRate: 9.8 }),
      ],
    };
    heroes.push({
      id: 2,
      name: 'Axe',
      shortName: 'axe',
      primaryAttr: 'str',
      iconUrl: heroIconUrl('axe'),
      aliases: ['mogul'],
      defaultPosition: 3,
      abilities,
      positions: {
        3: mkPos(3, 44200, 88.5, 53.4, items, items, abilities, ['W', 'E', 'E', 'Q', 'E', 'R', 'E', 'Q', 'Q', 'T', 'Q', 'R', 'W', 'W', 'T', 'W', '+', 'R'], talents),
      },
    });
  }

  // 5. Nature's Prophet — Universal (all) — Pos 5 & Pos 4
  {
    const abilities = mkAbilities([
      [5245, 'Q', 'Sprout', 'furion_sprout'],
      [5246, 'W', 'Teleportation', 'furion_teleportation'],
      [5247, 'E', "Nature's Call", 'furion_force_of_nature'],
      [5248, 'R', "Wrath of Nature", 'furion_wrath_of_nature'],
    ]);
    const talents = [
      mkTalent(10, '-6s Nature Call Cooldown', 54.0, 50.8, '+30 Damage', 46.0, 50.2, 6500),
      mkTalent(15, '+5 Treants Summoned', 58.2, 51.9, '+30 Attack Speed', 41.8, 51.0, 6502),
      mkTalent(20, 'Sprout Leashes', 74.1, 54.2, '100% Sprout Miss Chance', 25.9, 51.8, 6504),
      mkTalent(25, 'No Teleportation Cooldown', 62.5, 56.0, '2.5x Treant HP/Damage', 37.5, 54.1, 6506),
    ];
    const items = {
      starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('ward_sentry'), mkItem('branches', { qty: 3 })],
      early: [mkItem('power_treads', { avgMinute: 8, winRate: 51.4, pickRate: 72.0 }), mkItem('urn_of_shadows', { avgMinute: 9, winRate: 52.1, pickRate: 48.0 })],
      core: [
        mkItem('spirit_vessel', { avgMinute: 17, winRate: 53.6, pickRate: 51.2, tip: 'Global ganks with Teleportation quickly stack Urn/Vessel charges.' }),
        mkItem('orchid', { avgMinute: 22, winRate: 54.4, pickRate: 44.0 }),
        mkItem('force_staff', { avgMinute: 25, winRate: 53.0, pickRate: 36.2 }),
      ],
      late: [
        mkItem('bloodthorn', { avgMinute: 34, winRate: 58.1, pickRate: 28.0 }),
        mkItem('sheepstick', { avgMinute: 36, winRate: 59.0, pickRate: 24.0 }),
      ],
      situational: [
        mkItem('glimmer_cape', { avgMinute: 26, winRate: 53.2, pickRate: 18.4 }),
        mkItem('pipe', { avgMinute: 30, winRate: 55.4, pickRate: 12.1 }),
      ],
    };
    heroes.push({
      id: 53,
      name: "Nature's Prophet",
      shortName: 'furion',
      primaryAttr: 'all',
      iconUrl: heroIconUrl('furion'),
      aliases: ['np', 'furion'],
      defaultPosition: 5,
      abilities,
      positions: {
        5: mkPos(5, 22400, 48.0, 51.1, items, items, abilities, ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'], talents),
        4: mkPos(4, 16100, 34.5, 50.6, items, items, abilities, ['Q', 'W', 'Q', 'W', 'Q', 'R', 'Q', 'W', 'W', 'T', 'E', 'R', 'E', 'E', 'T', 'E', '+', 'R'], talents),
      },
    });
  }

  // 6. Crystal Maiden — INT — Pos 5
  {
    const abilities = mkAbilities([
      [5126, 'Q', 'Crystal Nova', 'crystal_maiden_crystal_nova'],
      [5127, 'W', 'Frostbite', 'crystal_maiden_frostbite'],
      [5128, 'E', 'Arcane Aura', 'crystal_maiden_brilliance_aura'],
      [5129, 'R', 'Freezing Field', 'crystal_maiden_freezing_field'],
    ]);
    const talents = [
      mkTalent(10, '+200 Health', 63.4, 52.7, '+125 Crystal Nova AoE', 36.6, 51.3, 6600),
      mkTalent(15, '-3s Crystal Nova Cooldown', 54.8, 53.6, '+12% Arcane Aura Magic Res', 45.2, 52.8, 6602),
      mkTalent(20, '+225 Attack Speed', 29.4, 53.0, '+50 Freezing Field Damage', 70.6, 55.4, 6604),
      mkTalent(25, '+240 Crystal Nova Damage', 43.7, 56.1, '+1.25s Frostbite Duration', 56.3, 57.8, 6606),
    ];
    const items = {
      starting: [mkItem('tango'), mkItem('blood_grenade'), mkItem('enchanted_mango', { qty: 2 }), mkItem('ward_sentry'), mkItem('branches', { qty: 2 })],
      early: [mkItem('tranquil_boots', { avgMinute: 8, winRate: 52.4, pickRate: 88.0 }), mkItem('magic_wand', { avgMinute: 6, winRate: 52.1, pickRate: 81.0 })],
      core: [
        mkItem('glimmer_cape', { avgMinute: 17, winRate: 54.2, pickRate: 78.4, tip: 'Cast Glimmer Cape on yourself right as you channel Freezing Field.' }),
        mkItem('force_staff', { avgMinute: 23, winRate: 53.8, pickRate: 52.0 }),
        mkItem('aghanims_shard', { avgMinute: 21, winRate: 55.1, pickRate: 48.2 }),
      ],
      late: [
        mkItem('ultimate_scepter', { avgMinute: 34, winRate: 58.8, pickRate: 24.0 }),
        mkItem('octarine_core', { avgMinute: 41, winRate: 59.4, pickRate: 11.2 }),
      ],
      situational: [
        mkItem('blink', { avgMinute: 27, winRate: 56.4, pickRate: 36.0 }),
        mkItem('black_king_bar', { avgMinute: 32, winRate: 57.1, pickRate: 28.0 }),
      ],
    };
    heroes.push({
      id: 5,
      name: 'Crystal Maiden',
      shortName: 'crystal_maiden',
      primaryAttr: 'int',
      iconUrl: heroIconUrl('crystal_maiden'),
      aliases: ['cm', 'rylai', 'maiden'],
      defaultPosition: 5,
      abilities,
      positions: {
        5: mkPos(5, 36200, 76.4, 52.4, items, items, abilities, ['Q', 'W', 'Q', 'E', 'Q', 'R', 'Q', 'W', 'W', 'T', 'W', 'R', 'E', 'E', 'T', 'E', '+', 'R'], talents),
      },
    });
  }

  return {
    schemaVersion: 1,
    patch: '7.42a',
    generatedAt: new Date().toISOString(),
    source: 'mock',
    bracket: 'Crusader – Ancient (Sample)',
    heroes: heroes.sort((a, b) => a.name.localeCompare(b.name)),
  };
}
