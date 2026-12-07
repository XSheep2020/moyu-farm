import { fmtNum } from './format'

export type CropId =
  | 'bamboo'
  | 'chive'
  | 'pea'
  | 'strawberry'
  | 'rapeseed'
  | 'cherry'
  | 'asparagus'
  | 'tea'
  | 'melon'
  | 'cucumber'
  | 'tomato'
  | 'eggplant'
  | 'chili'
  | 'corn'
  | 'peach'
  | 'grape'
  | 'rice'
  | 'peanut'
  | 'persimmon'
  | 'sweetpotato'
  | 'lotus'
  | 'apple'
  | 'chestnut'
  | 'pumpkin'
  | 'cabbage'
  | 'spinach'
  | 'radish'
  | 'garlic'
  | 'yam'
  | 'taro'
  | 'tangerine'
  | 'wintershoot'

export interface Crop {
  id: CropId
  /** 应季季节：0 春 1 夏 2 秋 3 冬，非应季不能播种、换季即枯萎 */
  season: number
  /** 档位：0~7，同档跨季数值一致 */
  tier: number
  /** 作物图标 */
  icon: string
  /** 伪装名：显示在监控面板上的 job 名称 */
  job: string
  /** 真名：作物本体 */
  real: string
  cost: number
  growMs: number
  reward: number
  xp: number
  unlockLevel: number
  /** 进度条与边框的色调 */
  hue: number
}

/**
 * 数值设计：每季 8 档作物，同档跨季数值一致，保证换季不改变经济曲线。
 * 价格按现实物价口径（元/箱）：小菜一箱十几块，顶档礼盒装八百八十八。
 * 相邻档位约 2x 平滑递进，生长时间从 45s 到 25min，越高级越适合挂机。
 */
const TIERS = [
  { cost: 5,   growMs: 45_000,    reward: 12,  xp: 8,   unlockLevel: 1 },
  { cost: 10,  growMs: 90_000,    reward: 26,  xp: 15,  unlockLevel: 2 },
  { cost: 20,  growMs: 180_000,   reward: 52,  xp: 28,  unlockLevel: 3 },
  { cost: 40,  growMs: 300_000,   reward: 98,  xp: 52,  unlockLevel: 5 },
  { cost: 80,  growMs: 480_000,   reward: 185, xp: 98,  unlockLevel: 7 },
  { cost: 160, growMs: 720_000,   reward: 340, xp: 190, unlockLevel: 9 },
  { cost: 320, growMs: 1_080_000, reward: 620, xp: 370, unlockLevel: 11 },
  { cost: 640, growMs: 1_500_000, reward: 888, xp: 700, unlockLevel: 13 },
]

/** [id, season, icon, job, real, hue]，每季按 0~7 档排列 */
type CropSeed = [CropId, number, string, string, string, number]

const CROP_SEEDS: CropSeed[] = [
  ['bamboo',      0, '🎋', 'chore: sprout',        '春笋',   95],
  ['chive',       0, '🌿', 'chore: chive-lint',    '韭菜',   115],
  ['pea',         0, '🫛', 'chore: pea-deps',      '豌豆',   88],
  ['strawberry',  0, '🍓', 'feat: berry-ui',       '草莓',   340],
  ['rapeseed',    0, '🌼', 'feat: rapeseed-cache', '油菜花', 52],
  ['cherry',      0, '🍒', 'feat: cherry-pick',    '樱桃',   350],
  ['asparagus',   0, '🌱', 'release: asparagus',   '芦笋',   135],
  ['tea',         0, '🍵', 'release: tea-1.0',     '明前茶', 150],
  ['melon',       1, '🍉', 'chore: melon-patch',   '西瓜',   355],
  ['cucumber',    1, '🥒', 'chore: cucumber',      '黄瓜',   105],
  ['tomato',      1, '🍅', 'feat: tomato-api',     '番茄',   8],
  ['eggplant',    1, '🍆', 'feat: eggplant',       '茄子',   275],
  ['chili',       1, '🌶️', 'feat: chili-hotfix',   '辣椒',   0],
  ['corn',        1, '🌽', 'release: corn-2.x',    '玉米',   48],
  ['peach',       1, '🍑', 'release: peach',       '桃子',   20],
  ['grape',       1, '🍇', 'release: grape-vine',  '葡萄',   285],
  ['rice',        2, '🌾', 'chore: rice-build',    '稻谷',   42],
  ['peanut',      2, '🥜', 'chore: peanut-shell',  '花生',   32],
  ['persimmon',   2, '🟠', 'feat: persimmon',      '柿子',   24],
  ['sweetpotato', 2, '🍠', 'feat: sweet-potato',   '红薯',   12],
  ['lotus',       2, '🪷', 'feat: lotus',          '莲藕',   310],
  ['apple',       2, '🍎', 'release: apple-3.x',   '苹果',   5],
  ['chestnut',    2, '🌰', 'release: chestnut',    '板栗',   28],
  ['pumpkin',     2, '🎃', 'release: pumpkin-4.x', '南瓜',   30],
  ['cabbage',     3, '🥬', 'chore: cabbage',       '白菜',   120],
  ['spinach',     3, '🍀', 'chore: spinach',       '菠菜',   140],
  ['radish',      3, '🥕', 'feat: radish',         '萝卜',   15],
  ['garlic',      3, '🧄', 'feat: garlic',         '大蒜',   45],
  ['yam',         3, '🫚', 'feat: yam',            '山药',   40],
  ['taro',        3, '🥔', 'release: taro',        '芋头',   265],
  ['tangerine',   3, '🍊', 'release: tangerine',   '柑橘',   35],
  ['wintershoot', 3, '🎍', 'release: shoot-4.x',   '冬笋',   190],
]

export const CROPS: Crop[] = CROP_SEEDS.map(([id, season, icon, job, real, hue], i) => ({
  id,
  season,
  tier: i % 8,
  icon,
  job,
  real,
  hue,
  ...TIERS[i % 8],
}))

export const CROP_MAP: Record<CropId, Crop> = Object.fromEntries(
  CROPS.map((c) => [c.id, c]),
) as Record<CropId, Crop>

export function cropsOfSeason(season: number): Crop[] {
  return CROPS.filter((c) => c.season === season)
}

/* ------------------------------------------------------------------ */
/* 季节与天气
/* ------------------------------------------------------------------ */

/** 一个季节的真实时长：半小时 */
export const SEASON_MS = 1_800_000

export interface SeasonDef {
  zh: string
  en: string
  icon: string
}

export const SEASONS: SeasonDef[] = [
  { zh: '春', en: 'Spring', icon: '🌱' },
  { zh: '夏', en: 'Summer', icon: '☀️' },
  { zh: '秋', en: 'Autumn', icon: '🍂' },
  { zh: '冬', en: 'Winter', icon: '❄️' },
]

export interface WeatherDef {
  id: string
  season: number
  kind: 'good' | 'bad'
  zh: string
  en: string
  /** 持续期间的生长倍率 */
  growthMul: number
  /** 触发瞬间每株作物独立死亡概率 */
  killChance: number
  durMs: number
  /** 基础相对权重，设置面板里的百分比乘在它上面 */
  weight: number
  /** 灾害类型：对应农场设施的减免口径，好天气为 undefined */
  hazard?: Hazard
  descZh: string
  descEn: string
}

/** 灾害类型：冻 / 涝 / 旱热 / 风 */
export type Hazard = 'frost' | 'water' | 'heat' | 'wind'

export const WEATHERS: WeatherDef[] = [
  { id: 'guyu',      season: 0, kind: 'good', zh: '谷雨',     en: 'Grain Rain',     growthMul: 1.6, killChance: 0,    durMs: 360_000, weight: 3, descZh: '生长 +60%',                descEn: 'growth +60%' },
  { id: 'chunfeng',  season: 0, kind: 'good', zh: '春风',     en: 'Spring Breeze',  growthMul: 1.25, killChance: 0,   durMs: 480_000, weight: 3, descZh: '生长 +25%',                descEn: 'growth +25%' },
  { id: 'daochunhan',season: 0, kind: 'bad',  zh: '倒春寒',   en: 'Late Frost',     growthMul: 0.5, killChance: 0.25, durMs: 240_000, weight: 2, hazard: 'frost', descZh: '生长 -50%，25% 作物冻死',   descEn: 'growth -50%, 25% crops frozen' },
  { id: 'honglao',   season: 0, kind: 'bad',  zh: '洪涝',     en: 'Flood',          growthMul: 0.6, killChance: 0.5,  durMs: 300_000, weight: 1, hazard: 'water', descZh: '50% 作物被淹死',           descEn: '50% crops drowned' },
  { id: 'ganlin',    season: 1, kind: 'good', zh: '甘霖',     en: 'Sweet Rain',     growthMul: 1.5, killChance: 0,    durMs: 360_000, weight: 3, descZh: '生长 +50%',                descEn: 'growth +50%' },
  { id: 'liangfeng', season: 1, kind: 'good', zh: '凉风',     en: 'Cool Breeze',    growthMul: 1.25, killChance: 0,   durMs: 480_000, weight: 3, descZh: '生长 +25%',                descEn: 'growth +25%' },
  { id: 'kushu',     season: 1, kind: 'bad',  zh: '酷暑',     en: 'Heatwave',       growthMul: 0.6, killChance: 0.2,  durMs: 300_000, weight: 2, hazard: 'heat', descZh: '生长 -40%，20% 作物枯死',   descEn: 'growth -40%, 20% crops scorched' },
  { id: 'taifeng',   season: 1, kind: 'bad',  zh: '台风',     en: 'Typhoon',        growthMul: 0.5, killChance: 0.6,  durMs: 180_000, weight: 1, hazard: 'wind', descZh: '60% 作物被吹倒',           descEn: '60% crops flattened' },
  { id: 'qiushuang', season: 2, kind: 'good', zh: '秋高气爽', en: 'Clear Autumn',   growthMul: 1.5, killChance: 0,    durMs: 360_000, weight: 3, descZh: '生长 +50%',                descEn: 'growth +50%' },
  { id: 'fengshou',  season: 2, kind: 'good', zh: '丰收风',   en: 'Harvest Wind',   growthMul: 2,   killChance: 0,    durMs: 180_000, weight: 1, descZh: '生长 +100%',               descEn: 'growth +100%' },
  { id: 'lianyin',   season: 2, kind: 'bad',  zh: '连阴雨',   en: 'Continuous Rain',growthMul: 0.6, killChance: 0,    durMs: 360_000, weight: 2, hazard: 'water', descZh: '生长 -40%',                descEn: 'growth -40%' },
  { id: 'zaoshuang', season: 2, kind: 'bad',  zh: '霜冻早至', en: 'Early Frost',    growthMul: 0.5, killChance: 0.4,  durMs: 240_000, weight: 1, hazard: 'frost', descZh: '40% 作物冻坏',             descEn: '40% crops frostbitten' },
  { id: 'ruixue',    season: 3, kind: 'good', zh: '瑞雪',     en: 'Auspicious Snow',growthMul: 1.5, killChance: 0,    durMs: 360_000, weight: 3, descZh: '生长 +50%',                descEn: 'growth +50%' },
  { id: 'dongyang',  season: 3, kind: 'good', zh: '冬阳',     en: 'Winter Sun',     growthMul: 1.25, killChance: 0,   durMs: 480_000, weight: 3, descZh: '生长 +25%',                descEn: 'growth +25%' },
  { id: 'hanchao',   season: 3, kind: 'bad',  zh: '寒潮',     en: 'Cold Wave',      growthMul: 0.5, killChance: 0.5,  durMs: 240_000, weight: 2, hazard: 'frost', descZh: '生长 -50%，50% 作物冻死',   descEn: 'growth -50%, 50% crops frozen' },
  { id: 'baoxue',    season: 3, kind: 'bad',  zh: '暴雪',     en: 'Blizzard',       growthMul: 0.3, killChance: 0,    durMs: 360_000, weight: 1, hazard: 'wind', descZh: '生长 -70%',                descEn: 'growth -70%' },
]

export const WEATHER_MAP: Record<string, WeatherDef> = Object.fromEntries(
  WEATHERS.map((w) => [w.id, w]),
)

export function weathersOfSeason(season: number): WeatherDef[] {
  return WEATHERS.filter((w) => w.season === season)
}

/** 每季「流行作物」公告的文案：解释为什么涨价 */
export const TREND_FLAVOR: Record<CropId, string> = {
  bamboo: '食榜上「油焖春笋」搜索量暴涨',
  chive: '韭菜炒蛋成了家常菜涨价榜第一',
  pea: '现剥豌豆在短视频里火了',
  strawberry: '下午茶配草莓在社交软件上火了',
  rapeseed: '油菜花蜜冲上了养生榜',
  cherry: '樱桃被网友称为新的「车厘子自由」',
  asparagus: '芦笋沙拉成了轻食店的爆款',
  tea: '明前茶礼盒的订货需求激增',
  melon: '冰镇西瓜成了夜市摊的标配',
  cucumber: '减脂博主带火了黄瓜条',
  tomato: '轻食圈掀起番茄热潮',
  eggplant: '红烧茄子登顶家常菜榜单',
  chili: '火锅店的辣椒油全网断货',
  corn: '街边烤玉米被拍成了网红',
  peach: '水蜜桃在直播间被抢空了预售',
  grape: '现摘葡萄成了市集新宠',
  rice: '新米上市，米厂抢着收储',
  peanut: '夜市的水煮花生卖脱销了',
  persimmon: '柿饼直播带货卖爆了',
  sweetpotato: '烤红薯被评上冬日街头爆款',
  lotus: '莲藕排骨汤的订单翻了一倍',
  apple: '苹果礼盒进入囤货旺季',
  chestnut: '糖炒栗子店门口排起了长队',
  pumpkin: '烘焙坊的南瓜派订单翻倍',
  cabbage: '炖白菜季开市，收购量暴涨',
  spinach: '菠菜进了「补铁食谱」推荐榜',
  radish: '冬吃萝卜汤成了餐馆招牌',
  garlic: '今年的新蒜行情一路走高',
  yam: '山药养生汤被公众号推爆了',
  taro: '芋泥成了新茶饮的爆款小料',
  tangerine: '围炉煮茶带火了柑橘',
  wintershoot: '年夜饭的菜篮子点名要冬笋',
}

/** 天气判定间隔：45 秒掷一次骰 */
export const WEATHER_ROLL_MS = 45_000
/** 基础触发概率（每次掷骰），设置面板的「天气频率」乘在它上面 */
export const WEATHER_BASE_CHANCE = 0.1

/** 浇水窗口：一次浇水维持两分钟，到期不浇则停止生长 */
export const WATER_MS = 120_000

export const PLOT_COUNT = 12
export const PLOT_START = 3

/** 第 n 块待解锁地的价格（n 从 0 开始） */
export function plotCost(alreadyUnlocked: number): number {
  const n = Math.max(0, alreadyUnlocked - PLOT_START)
  return Math.round(25 * Math.pow(2.0, n))
}

export type UpgradeId = 'speed1' | 'yield1' | 'speed2' | 'auto' | 'sprinkler' | 'autoseed' | 'broker'

export interface Upgrade {
  id: UpgradeId
  job: string
  real: string
  desc: string
  cost: number
  requires?: UpgradeId
  unlockLevel: number
}

export const UPGRADES: Upgrade[] = [
  { id: 'speed1', job: 'enable build cache',   real: '化肥 I',   desc: '构建耗时 -15%',       cost: 400,  unlockLevel: 2 },
  { id: 'yield1', job: 'tune dep resolution',  real: '良种 I',   desc: '交付收益 +20%',       cost: 800,  unlockLevel: 4 },
  { id: 'auto',   job: 'auto merge bot',       real: '自动收割', desc: '完成的任务自动交付',   cost: 1000,  unlockLevel: 6 },
  { id: 'sprinkler', job: 'sprinkler grid',    real: '洒水器',   desc: '作物缺水前自动浇好',     cost: 1500,  unlockLevel: 7 },
  { id: 'autoseed', job: 'auto seed bot',      real: '自动播种', desc: '空地按每季配置的种子循环补种', cost: 2000, unlockLevel: 8 },
  { id: 'speed2', job: 'enable remote cache',  real: '化肥 II',  desc: '构建耗时再 -20%',     cost: 2200, unlockLevel: 9, requires: 'speed1' },
  { id: 'broker', job: 'futures broker',       real: '期货合约', desc: '收获时按市价自动卖出', cost: 3200, unlockLevel: 10 },
]

/** 升级所需经验：前期刻意压平，十几分钟能摸到二档种子 */
export function xpForLevel(level: number): number {
  return Math.round(20 * Math.pow(level, 1.3))
}

/* ------------------------------------------------------------------ */
/* 农场设施：无法阻止坏天气发生，但能减免对应灾害的伤害
/* ------------------------------------------------------------------ */

export type FacilityId = 'greenhouse' | 'drainage' | 'mulch' | 'windbreak'

export interface FacilityDef {
  id: FacilityId
  icon: string
  job: string
  real: string
  hazard: Hazard
  hazardZh: string
  hazardEn: string
  /** 三级的造价 */
  costs: [number, number, number]
  /** 三级各自的等级门槛 */
  unlockLevels: [number, number, number]
  descZh: string
  descEn: string
}

export const FACILITY_MAX = 3
/** 每级减免 20% 灾害伤害，满级 60%；天气本身仍会发生 */
export const FACILITY_SHIELD_PER_LEVEL = 0.2
export const FACILITIES: FacilityDef[] = [
  {
    id: 'greenhouse',
    icon: '🏠',
    job: 'greenhouse',
    real: '温室',
    hazard: 'frost',
    hazardZh: '冻害',
    hazardEn: 'frost',
    costs: [600, 1800, 4000],
    unlockLevels: [3, 6, 10],
    descZh: '抵御倒春寒 / 霜冻 / 寒潮',
    descEn: 'shields late frost / early frost / cold wave',
  },
  {
    id: 'drainage',
    icon: '💦',
    job: 'drainage ditches',
    real: '排水沟',
    hazard: 'water',
    hazardZh: '涝害',
    hazardEn: 'flooding',
    costs: [500, 1600, 3600],
    unlockLevels: [3, 6, 10],
    descZh: '抵御洪涝 / 连阴雨',
    descEn: 'shields flood / continuous rain',
  },
  {
    id: 'mulch',
    icon: '🪴',
    job: 'mulch beds',
    real: '保湿土壤',
    hazard: 'heat',
    hazardZh: '旱热',
    hazardEn: 'heat',
    costs: [400, 1400, 3200],
    unlockLevels: [2, 5, 9],
    descZh: '抵御酷暑',
    descEn: 'shields heatwave',
  },
  {
    id: 'windbreak',
    icon: '🛡️',
    job: 'windbreak cloth',
    real: '防风布',
    hazard: 'wind',
    hazardZh: '风害',
    hazardEn: 'wind',
    costs: [500, 1600, 3600],
    unlockLevels: [4, 7, 11],
    descZh: '抵御台风 / 暴雪',
    descEn: 'shields typhoon / blizzard',
  },
]

/** 一个「工作日」的真实时长：20 分钟 */
export const DAY_MS = 1_200_000

export type QuestKind = 'harvest' | 'earn' | 'plant' | 'fill'

export interface QuestDef {
  kind: QuestKind
  /** 伪装口径下的目标描述 */
  job: (t: number) => string
  real: (t: number) => string
}

export const QUEST_DEFS: Record<QuestKind, QuestDef> = {
  harvest: {
    kind: 'harvest',
    job: (t) => `交付 ${t} 个 job`,
    real: (t) => `收获 ${t} 次作物`,
  },
  earn: {
    kind: 'earn',
    job: (t) => `本迭代产出 ${fmtNum(t)} credits`,
    real: (t) => `赚够 ${fmtNum(t)} 金币`,
  },
  plant: {
    kind: 'plant',
    job: (t) => `提交 ${t} 个 job`,
    real: (t) => `种植 ${t} 次`,
  },
  fill: {
    kind: 'fill',
    job: (t) => `让 ${t} 个 slot 同时处于 running`,
    real: (t) => `同时种满 ${t} 块地`,
  },
}

/* ------------------------------------------------------------------ */
/* 加工与菜谱：市集买物资 → 学菜谱 → 加工成菜卖高价
/* ------------------------------------------------------------------ */

export type SupplyId = 'sugar' | 'milk' | 'honey'

export interface Supply {
  id: SupplyId
  icon: string
  zh: string
  en: string
  /** 市集固定进价 */
  cost: number
}

export const SUPPLIES: Supply[] = [
  { id: 'sugar', icon: '🍬', zh: '糖', en: 'sugar', cost: 8 },
  { id: 'milk', icon: '🥛', zh: '牛奶', en: 'milk', cost: 7 },
  { id: 'honey', icon: '🍯', zh: '蜂蜜', en: 'honey', cost: 12 },
]

export const SUPPLY_MAP: Record<SupplyId, Supply> = Object.fromEntries(
  SUPPLIES.map((x) => [x.id, x]),
) as Record<SupplyId, Supply>

export type RecipeId =
  | 'juice'
  | 'pickled'
  | 'jam'
  | 'lotus'
  | 'cornsoup'
  | 'tanghulu'
  | 'peachjuice'
  | 'milktea'
  | 'pumpkinpie'

export interface Recipe {
  id: RecipeId
  icon: string
  /** 伪装名 */
  job: string
  zh: string
  en: string
  /** 需要的作物 */
  inputs: Partial<Record<CropId, number>>
  /** 需要的物资 */
  sup: Partial<Record<SupplyId, number>>
  /** 成品基础售价（实际按波动市价） */
  base: number
  /** 学习时长：1~5 分钟，期间不能操作 */
  learnMs: number
  unlockLevel: number
}

export const RECIPES: Recipe[] = [
  { id: 'juice',      icon: '🧃', job: 'recipe: juice-0.1',  zh: '西瓜汁',   en: 'melon juice',    inputs: { melon: 2 },             sup: { honey: 1 },          base: 55,   learnMs: 60_000,  unlockLevel: 2 },
  { id: 'pickled',    icon: '🥗', job: 'recipe: pickle-0.2', zh: '糖渍萝卜', en: 'candied radish', inputs: { radish: 3 },            sup: { sugar: 1 },          base: 240,  learnMs: 90_000,  unlockLevel: 4 },
  { id: 'jam',        icon: '🫙', job: 'recipe: jam-1.0',    zh: '草莓果酱', en: 'strawberry jam', inputs: { strawberry: 3 },        sup: { sugar: 1 },          base: 450,  learnMs: 120_000, unlockLevel: 5 },
  { id: 'lotus',      icon: '🍯', job: 'recipe: lotus-1.1',  zh: '蜜汁莲藕', en: 'honey lotus',    inputs: { lotus: 2 },             sup: { honey: 2 },          base: 560,  learnMs: 120_000, unlockLevel: 7 },
  { id: 'cornsoup',   icon: '🥣', job: 'recipe: corn-soup',  zh: '玉米浓汤', en: 'corn potage',    inputs: { corn: 2 },              sup: { milk: 1 },           base: 1000, learnMs: 150_000, unlockLevel: 8 },
  { id: 'tanghulu',   icon: '🍡', job: 'recipe: tanghulu',   zh: '冰糖樱桃', en: 'candied cherry', inputs: { cherry: 2 },            sup: { sugar: 2 },          base: 1000, learnMs: 180_000, unlockLevel: 9 },
  { id: 'peachjuice', icon: '🍹', job: 'recipe: peach-2.0',  zh: '蜜桃汁',   en: 'peach juice',    inputs: { peach: 2 },             sup: { honey: 1 },          base: 1850, learnMs: 240_000, unlockLevel: 11 },
  { id: 'milktea',    icon: '🧋', job: 'recipe: milktea',    zh: '鲜奶茶',   en: 'fresh milk tea', inputs: { tea: 1 },               sup: { milk: 2, sugar: 1 }, base: 1350, learnMs: 300_000, unlockLevel: 12 },
  { id: 'pumpkinpie', icon: '🥧', job: 'recipe: pie-3.0',    zh: '南瓜派',   en: 'pumpkin pie',    inputs: { pumpkin: 2 },           sup: { sugar: 1, milk: 1 }, base: 2600, learnMs: 300_000, unlockLevel: 13 },
]

export const RECIPE_MAP: Record<RecipeId, Recipe> = Object.fromEntries(
  RECIPES.map((x) => [x.id, x]),
) as Record<RecipeId, Recipe>
