import {
  CROPS,
  CROP_MAP,
  DAY_MS,
  FACILITIES,
  FACILITY_MAX,
  FACILITY_SHIELD_PER_LEVEL,
  PLOT_COUNT,
  PLOT_START,
  QUEST_DEFS,
  RECIPE_MAP,
  SEASONS,
  SEASON_MS,
  SUPPLY_MAP,
  TREND_FLAVOR,
  UPGRADES,
  WEATHER_BASE_CHANCE,
  WEATHER_MAP,
  WEATHER_ROLL_MS,
  WATER_MS,
  xpForLevel,
  weathersOfSeason,
  type CropId,
  type FacilityId,
  type Hazard,
  type QuestKind,
  type RecipeId,
  type SupplyId,
  type UpgradeId,
  type WeatherDef,
  plotCost,
} from './data'
import {
  AFF_TIERS,
  CHAT_CD_MS,
  CHAR_MAP,
  DEAL_AFF,
  GIFT_AFF,
  tierOf,
  type CharId,
} from './chars'
import { DIALOGS } from './dialogs'

const SAVE_KEY = 'pipeline-monitor-save-v1'

export type Lang = 'zh' | 'en'

export interface PlotState {
  unlocked: boolean
  crop: CropId | null
  plantedAt: number
  /** 已累计的有效生长毫秒（已乘过当时的生长倍率） */
  grownMs: number
  /** 本次浇水区间的起点 */
  wateredAt: number
  /** 浇水维持到此刻；过期即停止生长 */
  wateredUntil: number
  /** 最近一次浇水动作的时间（涟漪动画用） */
  splashAt: number
  /** 生长已累计到的时间点 */
  accAt: number
}

export interface QuestState {
  kind: QuestKind
  target: number
  progress: number
  reward: number
  xp: number
  endsAt: number
}

export interface Stats {
  harvested: number
  planted: number
  earned: number
  daysCompleted: number
  withered: number
  drowned: number
  sold: number
}

export interface MarketState {
  /** 当季流行作物：收购价上浮 */
  trend: CropId
  trendMult: number
  /** 当季滞销作物：收购价压低 */
  glut: CropId
  glutMult: number
  at: number
}

export interface WeatherState {
  id: string | null
  until: number
  nextRollAt: number
}

export interface Settings {
  /** 天气触发频率倍率 0~2 */
  freq: number
  /** 每个天气事件的权重倍率 0~2 */
  mult: Record<string, number>
}

export interface BondState {
  /** 好感 0~100 */
  aff: number
  /** 上次聊天时间，用于冷却 */
  lastChatAt: number
  /** 本季已被收货的额度 */
  quotaUsed: number
  /** 额外收货额度（剧情奖励） */
  quotaBonus: number
  /** 上次用过的剧情序号，避免连抽重复 */
  lastScene: number
}

export interface GameState {
  v: number
  lang: Lang
  season: number
  seasonStartedAt: number
  weather: WeatherState
  market: MarketState
  marketSeed: number
  inv: Partial<Record<CropId, number>>
  /** 购入的物资：糖 / 牛奶 / 蜂蜜 */
  sup: Partial<Record<SupplyId, number>>
  /** 加工成品库存 */
  dishes: Partial<Record<RecipeId, number>>
  /** 已学会的菜谱 */
  learned: Partial<Record<RecipeId, true>>
  /** 正在学习的菜谱：期间锁定操作 */
  learn: { id: RecipeId; endsAt: number } | null
  chars: Partial<Record<CharId, BondState>>
  settings: Settings
  /** 自动播种：每季配置的种子，null 表示该季关闭 */
  autoSeed: (CropId | null)[]
  /** 农场设施等级 0~3 */
  facilities: Record<FacilityId, number>
  gold: number
  xp: number
  level: number
  plots: PlotState[]
  quest: QuestState
  streak: number
  upgrades: Partial<Record<UpgradeId, true>>
  stats: Stats
  /** 暂停中：游戏时间冻结 */
  paused: boolean
  /** 暂停时刻（真实时间） */
  pausedAt: number
  /** 累计暂停时长（真实毫秒），游戏时间 = 真实时间 - 该偏移 */
  pauseOffset: number
  startedAt: number
  lastSeen: number
}

/* ------------------------------------------------------------------ */
/* 事件队列：动作产生的文案由 UI 抽走塞进假日志                          */
/* ------------------------------------------------------------------ */

let events: string[] = []
export function drainEvents(): string[] {
  if (events.length === 0) return events
  const out = events
  events = []
  return out
}
function emit(msg: string) {
  events.push(msg)
  if (events.length > 40) events.splice(0, events.length - 40)
}

/* ------------------------------------------------------------------ */

const rand = (min: number, max: number) => min + Math.random() * (max - min)
const randInt = (min: number, max: number) => Math.floor(rand(min, max + 1))
export function growthMul(s: GameState): number {
  let m = 1
  if (s.upgrades.speed1) m += 0.15
  if (s.upgrades.speed2) m += 0.2
  const w = weatherOf(s)
  return w ? m * effectiveGrowthMulOf(s, w) : m
}

export function facilityLevel(s: GameState, id: FacilityId): number {
  return Math.min(FACILITY_MAX, Math.max(0, s.facilities[id] ?? 0))
}

/** 某类灾害的减免比例：对应设施每级 20% */
export function shieldOf(s: GameState, hazard: Hazard | undefined): number {
  if (!hazard) return 0
  const f = FACILITIES.find((x) => x.hazard === hazard)
  return f ? facilityLevel(s, f.id) * FACILITY_SHIELD_PER_LEVEL : 0
}

/** 设施减免后的作物死亡概率 */
export function effectiveKillOf(s: GameState, w: WeatherDef): number {
  return w.killChance * (1 - shieldOf(s, w.hazard))
}

/** 设施减免后的生长倍率：只缓解坏天气的减速部分，好天气不受影响 */
export function effectiveGrowthMulOf(s: GameState, w: WeatherDef): number {
  const shield = shieldOf(s, w.hazard)
  if (w.kind !== 'bad' || shield === 0) return w.growthMul
  return 1 - (1 - w.growthMul) * (1 - shield)
}

const KILL_VERB: Record<Hazard, [string, string]> = {
  frost: ['冻死', 'frozen'],
  water: ['淹死', 'drowned'],
  heat: ['枯死', 'scorched'],
  wind: ['吹倒', 'flattened'],
}

/** 含设施减免的实时天气描述 */
export function weatherDescOf(s: GameState, w: WeatherDef, zh: boolean): string {
  const mul = effectiveGrowthMulOf(s, w)
  const pct = Math.round((mul - 1) * 100)
  const parts: string[] = [zh ? `生长 ${pct >= 0 ? '+' : ''}${pct}%` : `growth ${pct >= 0 ? '+' : ''}${pct}%`]
  const kill = effectiveKillOf(s, w)
  if (kill > 0.005 && w.hazard) {
    const [vz, ve] = KILL_VERB[w.hazard]
    parts.push(zh ? `${Math.round(kill * 100)}% 作物${vz}` : `${Math.round(kill * 100)}% crops ${ve}`)
  }
  const shield = shieldOf(s, w.hazard)
  if (shield > 0)
    parts.push(zh ? `设施已减免 ${Math.round(shield * 100)}%` : `facilities -${Math.round(shield * 100)}%`)
  return parts.join('，')
}

/** 游戏时间：真实时间扣除累计暂停；暂停期间冻结在 pausedAt 对应点 */
export function gameNow(s: GameState): number {
  return s.paused ? s.pausedAt - s.pauseOffset : Date.now() - s.pauseOffset
}

/** 当前生效的天气；已过期但还没被 tick 清掉的返回 null */
export function weatherOf(s: GameState): WeatherDef | null {
  if (!s.weather.id || s.weather.until <= gameNow(s)) return null
  return WEATHER_MAP[s.weather.id] ?? null
}

export function seasonLeft(s: GameState, now: number): number {
  return s.seasonStartedAt + SEASON_MS - now
}

/** 设置面板里某个天气事件的实际权重倍率 */
export function eventMult(s: GameState, id: string): number {
  const v = s.settings.mult[id]
  return typeof v === 'number' && !Number.isNaN(v) ? Math.min(2, Math.max(0, v)) : 1
}

export function rewardMul(s: GameState): number {
  return s.upgrades.yield1 ? 1.2 : 1
}

export function growMsOf(s: GameState, crop: CropId): number {
  return CROP_MAP[crop].growMs / growthMul(s)
}

export function rewardOf(s: GameState, crop: CropId): number {
  return Math.round(CROP_MAP[crop].reward * rewardMul(s))
}

/* ------------------------------------------------------------------ */
/* 市场价格：基础价 × 当季行情 × 双正弦波动（由 marketSeed 决定相位，重开档不变）
/* ------------------------------------------------------------------ */

function hashStr(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function waveOf(s: GameState, id: string, now: number): number {
  const h = hashStr(id + ':' + s.marketSeed)
  const p1 = (9 + (h % 7)) * 60_000
  const p2 = (23 + ((h >>> 3) % 9)) * 60_000
  const ph1 = (h % 6283) / 1000
  const ph2 = ((h >>> 5) % 6283) / 1000
  return (
    1 +
    0.16 * Math.sin((2 * Math.PI * now) / p1 + ph1) +
    0.09 * Math.sin((2 * Math.PI * now) / p2 + ph2)
  )
}

export function trendMultOf(s: GameState, id: CropId): number {
  if (id === s.market.trend) return s.market.trendMult
  if (id === s.market.glut) return s.market.glutMult
  return 1
}

export function priceOf(s: GameState, id: CropId, now: number): number {
  return Math.max(1, Math.round(rewardOf(s, id) * trendMultOf(s, id) * waveOf(s, id, now)))
}

export function invCount(s: GameState): number {
  return (Object.values(s.inv) as number[]).reduce((a, b) => a + (b ?? 0), 0)
}

export function invValue(s: GameState, now: number): number {
  return (Object.keys(s.inv) as CropId[]).reduce(
    (a, id) => a + (s.inv[id] ?? 0) * priceOf(s, id, now),
    0,
  )
}

export function progressOf(s: GameState, p: PlotState, now: number): number {
  if (!p.crop) return 0
  let grown = p.grownMs
  const span = now - p.accAt
  if (span > 0) {
    if (s.upgrades.sprinkler) grown += span * growthMul(s)
    else if (p.wateredUntil > p.accAt) {
      const lo = Math.max(p.accAt, p.wateredAt)
      const hi = Math.min(now, p.wateredUntil)
      if (hi > lo) grown += (hi - lo) * growthMul(s)
    }
  }
  return Math.min(1, grown / CROP_MAP[p.crop].growMs)
}

/** 按当前生长倍率估算的剩余时间 */
export function remainingMsOf(s: GameState, p: PlotState, now: number): number {
  if (!p.crop) return 0
  return Math.max(0, (1 - progressOf(s, p, now)) * CROP_MAP[p.crop].growMs / growthMul(s))
}

/** 缺水：生长暂停中 */
export function isDry(s: GameState, p: PlotState, now: number): boolean {
  return !!p.crop && !s.upgrades.sprinkler && p.wateredUntil <= now && progressOf(s, p, now) < 1
}

function waterPlot(p: PlotState, now: number) {
  if (now >= p.wateredUntil) p.wateredAt = now
  p.wateredUntil = Math.max(p.wateredUntil, now) + WATER_MS
  p.splashAt = now
}

/** 把 [accAt, now] 区间内处于浇水状态的时间累计进生长 */
function accrueGrowth(s: GameState, p: PlotState, now: number) {
  const span = now - p.accAt
  if (span > 0) {
    if (s.upgrades.sprinkler) p.grownMs += span * growthMul(s)
    else if (p.wateredUntil > p.accAt) {
      const lo = Math.max(p.accAt, p.wateredAt)
      const hi = Math.min(now, p.wateredUntil)
      if (hi > lo) p.grownMs += (hi - lo) * growthMul(s)
    }
  }
  if (p.crop) p.grownMs = Math.min(p.grownMs, CROP_MAP[p.crop].growMs)
  p.accAt = now
}

function clearPlot(p: PlotState) {
  p.crop = null
  p.plantedAt = 0
  p.grownMs = 0
  p.wateredAt = 0
  p.wateredUntil = 0
  p.splashAt = 0
}

export function isReady(s: GameState, p: PlotState, now: number): boolean {
  return !!p.crop && progressOf(s, p, now) >= 1
}

export function unlockedCount(s: GameState): number {
  return s.plots.filter((p) => p.unlocked).length
}

/* 日志文案双语：中文是默认口径，英文是给路过的人看的 */
function L(s: GameState, zh: string, en: string): string {
  return s.lang === 'zh' ? zh : en
}
function cropName(s: GameState, id: CropId): string {
  return s.lang === 'zh' ? CROP_MAP[id].real : CROP_MAP[id].job
}
function slotName(s: GameState, i: number): string {
  const n = String(i).padStart(2, '0')
  return s.lang === 'zh' ? `地块-${n}` : `slot-${n}`
}
function money(s: GameState, n: number): string {
  return s.lang === 'zh' ? `${n} 金币` : `${n} credits`
}

/* ------------------------------------------------------------------ */
/* 初始化与存档
/* ------------------------------------------------------------------ */

function makeQuest(level: number, plots: number, now: number): QuestState {
  const kinds: QuestKind[] = ['harvest', 'harvest', 'harvest', 'earn', 'earn', 'earn', 'plant', 'plant']
  if (plots >= 2) kinds.push('fill')
  const kind = kinds[randInt(0, kinds.length - 1)]

  let target: number
  let reward: number
  switch (kind) {
    case 'harvest':
      target = 5 + level * 2
      reward = 15 + level * 10
      break
    case 'earn':
      target = Math.round((60 + level * 90) / 5) * 5
      reward = Math.round(target * 0.3)
      break

    case 'plant':
      target = 4 + level * 2
      reward = 12 + level * 9
      break
    case 'fill':
      target = Math.min(plots, 3 + Math.floor(level / 2))
      reward = 25 + level * 14
      break
  }

  return { kind, target, progress: 0, reward, xp: 30 + level * 12, endsAt: now + DAY_MS }
}

/** 每季开盘摇一次行情：一个流行（涨价）+ 一个滞销（压价） */
function rollMarket(now: number): MarketState {
  const ids = CROPS.map((c) => c.id)
  const trend = ids[randInt(0, ids.length - 1)]
  let glut = ids[randInt(0, ids.length - 1)]
  if (glut === trend) glut = ids[(ids.indexOf(trend) + 1) % ids.length]
  return {
    trend,
    trendMult: 1.5 + Math.random() * 0.3,
    glut,
    glutMult: 0.6 + Math.random() * 0.15,
    at: now,
  }
}

function announceMarket(s: GameState) {
  const t = CROP_MAP[s.market.trend]
  const g = CROP_MAP[s.market.glut]
  const up = Math.round((s.market.trendMult - 1) * 100)
  const down = Math.round((1 - s.market.glutMult) * 100)
  emit(
    L(
      s,
      `[market] 行情：${TREND_FLAVOR[s.market.trend]}，${t.real} 收购价 ↑${up}%`,
      `[market] trend: ${t.job} buy price +${up}% — it's the talk of the town`,
    ),
  )
  emit(
    L(
      s,
      `[market] 另：${g.real} 丰收滞销，收购价 ↓${down}%`,
      `[market] oversupply: ${g.job} buy price -${down}%`,
    ),
  )
}

function sanitizeInv(raw: unknown): Partial<Record<CropId, number>> {
  const out: Partial<Record<CropId, number>> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (CROP_MAP[k as CropId] && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k as CropId] = Math.floor(v)
      }
    }
  }
  return out
}

function sanitizeCounts<T extends string>(raw: unknown, valid: (k: T) => boolean): Partial<Record<T, number>> {
  const out: Partial<Record<T, number>> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (valid(k as T) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k as T] = Math.floor(v)
      }
    }
  }
  return out
}

function sanitizeLearned(raw: unknown): Partial<Record<RecipeId, true>> {
  const out: Partial<Record<RecipeId, true>> = {}
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(raw as Record<string, unknown>)) {
      if (RECIPE_MAP[k as RecipeId]) out[k as RecipeId] = true
    }
  }
  return out
}

function sanitizeLearn(raw: unknown): { id: RecipeId; endsAt: number } | null {
  if (!raw || typeof raw !== 'object') return null
  const l = raw as { id?: unknown; endsAt?: unknown }
  if (typeof l.id !== 'string' || !RECIPE_MAP[l.id as RecipeId]) return null
  return { id: l.id as RecipeId, endsAt: Number(l.endsAt) || 0 }
}

function sanitizeChars(raw: unknown): Partial<Record<CharId, BondState>> {
  const out: Partial<Record<CharId, BondState>> = {}
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!CHAR_MAP[k as CharId] || !v || typeof v !== 'object') continue
      const b = v as Partial<BondState>
      out[k as CharId] = {
        aff: Math.min(100, Math.max(0, Math.floor(Number(b.aff) || 0))),
        lastChatAt: Number(b.lastChatAt) || 0,
        quotaUsed: Math.max(0, Math.floor(Number(b.quotaUsed) || 0)),
        quotaBonus: Math.max(0, Math.floor(Number(b.quotaBonus) || 0)),
        lastScene: Number.isFinite(Number(b.lastScene)) ? Number(b.lastScene) : -1,
      }
    }
  }
  return out
}

export function newGame(now = Date.now()): GameState {
  const plots: PlotState[] = Array.from({ length: PLOT_COUNT }, (_, i) => ({
    unlocked: i < PLOT_START,
    crop: null,
    plantedAt: 0,
    grownMs: 0,
    wateredAt: 0,
    wateredUntil: 0,
    splashAt: 0,
    accAt: 0,
  }))
  const g: GameState = {
    v: 1,
    lang: 'zh',
    season: 0,
    seasonStartedAt: now,
    weather: { id: null, until: 0, nextRollAt: now + WEATHER_ROLL_MS },
    market: rollMarket(now),
    marketSeed: Math.floor(Math.random() * 0xffffffff),
    inv: {},
    sup: {},
    dishes: {},
    learned: {},
    learn: null,
    chars: {},
    settings: { freq: 1, mult: {} },
    autoSeed: [null, null, null, null],
    facilities: { greenhouse: 0, drainage: 0, mulch: 0, windbreak: 0 },
    gold: 40,
    xp: 0,
    level: 1,
    plots,
    quest: makeQuest(1, PLOT_START, now),
    streak: 0,
    upgrades: {},
    stats: {
      harvested: 0,
      planted: 0,
      earned: 0,
      daysCompleted: 0,
      withered: 0,
      drowned: 0,
      sold: 0,
    },
    paused: false,
    pausedAt: 0,
    pauseOffset: 0,
    startedAt: now,
    lastSeen: now,
  }
  announceMarket(g)
  return g
}

function clone(s: GameState): GameState {
  return {
    ...s,
    plots: s.plots.map((p) => ({ ...p })),
    quest: { ...s.quest },
    stats: { ...s.stats },
    upgrades: { ...s.upgrades },
    sup: { ...s.sup },
    dishes: { ...s.dishes },
    learned: { ...s.learned },
    learn: s.learn ? { ...s.learn } : null,
    autoSeed: s.autoSeed.slice(),
    facilities: { ...s.facilities },
    chars: Object.fromEntries(
      Object.entries(s.chars).map(([k, v]) => [k, { ...v }]),
    ) as Partial<Record<CharId, BondState>>,
  }
}

function migrate(raw: unknown, now: number): GameState | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<GameState>
  if (!Array.isArray(r.plots) || r.plots.length !== PLOT_COUNT) return null
  const base = newGame(now)
  const s: GameState = {
    ...base,
    ...r,
    lang: r.lang === 'en' ? 'en' : 'zh',
    plots: r.plots.map((p, i) => {
      const crop = p.crop && CROP_MAP[p.crop] ? p.crop : null
      const plantedAt = Number(p.plantedAt) || 0
      // 旧档没有浇水字段：按一直有水折算已生长量，落地后需要先浇一次水
      const grownMs = crop
        ? Math.min(CROP_MAP[crop].growMs, Math.max(0, now - plantedAt))
        : 0
      return {
        unlocked: !!p.unlocked || i < PLOT_START,
        crop,
        plantedAt,
        grownMs: Number.isFinite(Number(p.grownMs)) && crop ? Math.min(CROP_MAP[crop].growMs, Math.max(0, Number(p.grownMs))) : grownMs,
        wateredAt: Number(p.wateredAt) || 0,
        wateredUntil: Number(p.wateredUntil) || 0,
        splashAt: Number(p.splashAt) || 0,
        accAt: now,
      }
    }),
    quest: r.quest && typeof r.quest === 'object' ? { ...base.quest, ...r.quest } : base.quest,
    weather:
      r.weather && typeof r.weather === 'object'
        ? {
            id: typeof r.weather.id === 'string' && WEATHER_MAP[r.weather.id] ? r.weather.id : null,
            until: Number(r.weather.until) || 0,
            nextRollAt: Number(r.weather.nextRollAt) || now + WEATHER_ROLL_MS,
          }
        : base.weather,
    market:
      r.market &&
      typeof r.market === 'object' &&
      typeof r.market.trend === 'string' &&
      CROP_MAP[r.market.trend as CropId] &&
      typeof r.market.glut === 'string' &&
      CROP_MAP[r.market.glut as CropId]
        ? {
            trend: r.market.trend as CropId,
            glut: r.market.glut as CropId,
            trendMult: Math.min(3, Math.max(1, Number(r.market.trendMult) || 1.6)),
            glutMult: Math.min(1, Math.max(0.2, Number(r.market.glutMult) || 0.7)),
            at: Number(r.market.at) || now,
          }
        : base.market,
    marketSeed:
      typeof r.marketSeed === 'number' && Number.isFinite(r.marketSeed)
        ? r.marketSeed >>> 0
        : base.marketSeed,
    inv: sanitizeInv(r.inv),
    sup: sanitizeCounts<SupplyId>(r.sup, (k) => !!SUPPLY_MAP[k]),
    dishes: sanitizeCounts<RecipeId>(r.dishes, (k) => !!RECIPE_MAP[k]),
    learned: sanitizeLearned(r.learned),
    learn: sanitizeLearn(r.learn),
    chars: sanitizeChars(r.chars),
    autoSeed: Array.isArray(r.autoSeed)
      ? [0, 1, 2, 3].map((i) => {
          const v = (r.autoSeed as unknown[])[i]
          return typeof v === 'string' && CROP_MAP[v as CropId] ? (v as CropId) : null
        })
      : base.autoSeed,
    facilities: Object.fromEntries(
      FACILITIES.map((f) => {
        const v = (r.facilities as Record<string, unknown> | undefined)?.[f.id]
        return [
          f.id,
          typeof v === 'number' && Number.isFinite(v)
            ? Math.min(FACILITY_MAX, Math.max(0, Math.floor(v)))
            : 0,
        ]
      }),
    ) as Record<FacilityId, number>,
    settings: {
      freq:
        typeof r.settings?.freq === 'number' && !Number.isNaN(r.settings.freq)
          ? Math.min(2, Math.max(0, r.settings.freq))
          : 1,
      mult:
        r.settings && r.settings.mult && typeof r.settings.mult === 'object'
          ? (r.settings.mult as Record<string, number>)
          : {},
    },
    stats: { ...base.stats, ...(r.stats ?? {}) },
    upgrades: { ...(r.upgrades ?? {}) },
    paused: !!r.paused && (Number(r.pausedAt) || 0) > 0,
    pausedAt: Number(r.pausedAt) || 0,
    pauseOffset:
      typeof r.pauseOffset === 'number' && Number.isFinite(r.pauseOffset) && r.pauseOffset > 0
        ? r.pauseOffset
        : 0,
    lastSeen: Number(r.lastSeen) || now,
  }
  return s
}

function load(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (raw) {
      const r = JSON.parse(raw) as Partial<GameState>
      const pauseOffset =
        typeof r.pauseOffset === 'number' && Number.isFinite(r.pauseOffset) && r.pauseOffset > 0
          ? r.pauseOffset
          : 0
      const pausedAt = Number(r.pausedAt) || 0
      // 存档里的时间戳都是游戏时间口径：暂停中的档要停在暂停那一刻
      const now = r.paused && pausedAt > 0 ? pausedAt - pauseOffset : Date.now() - pauseOffset
      const migrated = migrate(r, now)
      if (migrated) return migrated
    }
  } catch {
    /* 存档损坏就重开 */
  }
  return newGame(Date.now())
}

/* ------------------------------------------------------------------ */
/* store
/* ------------------------------------------------------------------ */

let state: GameState = load()
const listeners = new Set<() => void>()
let lastPersist = 0

function persist(force = false) {
  const now = Date.now()
  if (!force && now - lastPersist < 2000) return
  lastPersist = now
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state))
  } catch {
    /* 忽略隐私模式之类的写入失败 */
  }
}

function commit(next: GameState) {
  state = next
  listeners.forEach((l) => l())
  persist()
}

function update(fn: (draft: GameState, now: number) => void) {
  const draft = clone(state)
  const now = gameNow(state)
  fn(draft, now)
  draft.lastSeen = now
  commit(draft)
}

export function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function getState(): GameState {
  return state
}

/* ------------------------------------------------------------------ */
/* tick
/* ------------------------------------------------------------------ */

function grantXp(s: GameState, amount: number) {
  s.xp += amount
  while (s.xp >= xpForLevel(s.level)) {
    s.xp -= xpForLevel(s.level)
    s.level += 1
    emit(L(s, `[ok] 升到 ${s.level} 级 — 解锁新作物`, `[ok] level ${s.level} reached — new job types unlocked`))
  }
}

function addGold(s: GameState, amount: number) {
  s.gold += amount
  s.stats.earned += amount
  if (s.quest.kind === 'earn') {
    s.quest.progress = Math.min(s.quest.target, s.quest.progress + amount)
  }
}

function bumpQuest(s: GameState, kind: QuestKind, amount: number) {
  if (s.quest.kind !== kind) return
  s.quest.progress = Math.min(s.quest.target, s.quest.progress + amount)
}

function completeQuest(s: GameState, now: number) {
  const mult = Math.min(2, 1 + s.streak * 0.15)
  const gold = Math.round(s.quest.reward * mult)
  const xp = Math.round(s.quest.xp * mult)
  addGold(s, gold)
  grantXp(s, xp)
  s.streak += 1
  s.stats.daysCompleted += 1
  emit(
    L(
      s,
      `[ok] KPI 达成 +${money(s, gold)} +${xp} 经验（连续 ${s.streak} 次${mult > 1 ? `，加成 x${mult.toFixed(2)}` : ''}）`,
      `[ok] KPI done +${money(s, gold)} +${xp} xp (streak ${s.streak}${mult > 1 ? `, x${mult.toFixed(2)}` : ''})`,
    ),
  )
  s.quest = makeQuest(s.level, unlockedCount(s), now + 1)
}

function harvestPlot(s: GameState, i: number, now: number) {
  const p = s.plots[i]
  if (!p.crop) return false
  if (!isReady(s, p, now)) return false
  const id = p.crop
  const crop = CROP_MAP[id]
  clearPlot(p)
  grantXp(s, crop.xp)
  bumpQuest(s, 'harvest', 1)
  s.stats.harvested += 1
  s.inv[id] = (s.inv[id] ?? 0) + 1
  if (s.upgrades.broker) {
    sellUnits(s, id, 1, now)
  } else {
    emit(
      L(
        s,
        `[done] ${cropName(s, id)} · ${slotName(s, i)} → 入库（库存 ${s.inv[id]}）`,
        `[done] ${crop.job} · ${slotName(s, i)} → stored (inv ${s.inv[id]})`,
      ),
    )
  }
  return true
}

function sellUnits(s: GameState, id: CropId, qty: number, now: number): number {
  const have = s.inv[id] ?? 0
  const n = Math.min(have, qty)
  if (n <= 0) return 0
  const price = priceOf(s, id, now)
  const gold = price * n
  s.inv[id] = have - n
  s.stats.sold += n
  addGold(s, gold)
  emit(
    L(
      s,
      `[sell] 卖出 ${n} × ${cropName(s, id)} · 单价 ${price} → +${money(s, gold)}`,
      `[sell] sold ${n} × ${cropName(s, id)} @ ${price} → +${money(s, gold)}`,
    ),
  )
  return n
}

export function sell(id: CropId, qty: number) {
  update((s, now) => {
    sellUnits(s, id, qty, now)
  })
}

export function sellAll(id: CropId) {
  update((s, now) => {
    sellUnits(s, id, s.inv[id] ?? 0, now)
  })
}

export function sellEverything() {
  update((s, now) => {
    let n = 0
    for (const id of Object.keys(s.inv) as CropId[]) n += sellUnits(s, id, s.inv[id] ?? 0, now)
    if (n > 1) emit(L(s, `[ok] 清仓完成 · 共 ${n} 件`, `[ok] inventory cleared · ${n} items`))
  })
}

export function tick() {
  if (state.paused) return
  const now = gameNow(state)
  const s = clone(state)
  let changed = false

  // 菜谱学习：到点学成
  if (s.learn && now >= s.learn.endsAt) {
    const rec = RECIPE_MAP[s.learn.id]
    s.learned[rec.id] = true
    s.learn = null
    emit(
      L(s, `[ok] 菜谱学成：${rec.icon} ${rec.zh}！可以开火了`, `[ok] recipe learned: ${rec.icon} ${rec.en} — kitchen open`),
    )
    changed = true
  }

  // KPI 到期未完成
  if (now > s.quest.endsAt) {
    if (s.streak > 0)
      emit(
        L(s, `[warn] KPI 超时，连续记录清零（${s.streak} → 0）`, `[warn] KPI expired, streak reset (${s.streak} → 0)`),
      )
    else emit(L(s, '[warn] KPI 超时，已派发新目标', '[warn] KPI expired, new goal issued'))
    s.streak = 0
    s.quest = makeQuest(s.level, unlockedCount(s), now)
    changed = true
  }

  // 季节：每半小时推进一次，换季时非应季作物枯萎
  while (now - s.seasonStartedAt >= SEASON_MS) {
    s.seasonStartedAt += SEASON_MS
    s.season = (s.season + 1) % 4
    let dead = 0
    for (const p of s.plots) {
      if (p.crop && CROP_MAP[p.crop].season !== s.season) {
        clearPlot(p)
        dead++
      }
    }
    s.stats.withered += dead
    s.weather.id = null
    s.weather.until = 0
    s.weather.nextRollAt = now + WEATHER_ROLL_MS
    const sn = SEASONS[s.season]
    emit(
      L(
        s,
        dead > 0
          ? `[warn] 入${sn.zh}：${dead} 株非应季作物枯萎，记得换种子`
          : `[ok] 入${sn.zh}：应季作物已上新`,
        dead > 0
          ? `[warn] ${sn.en} arrived: ${dead} off-season crops withered`
          : `[ok] ${sn.en} arrived: seasonal crops refreshed`,
      ),
    )
    s.market = rollMarket(now)
    announceMarket(s)
    for (const v of Object.values(s.chars)) v.quotaUsed = 0
    emit(
      L(s, '[market] 熟人们的本季收货额度已刷新', '[market] private buyers\' seasonal quotas refreshed'),
    )
    changed = true
  }

  // 天气：到期结束 / 每 45s 掷一次骰
  if (s.weather.id && now > s.weather.until) {
    const w = WEATHER_MAP[s.weather.id]
    emit(L(s, `[ok] ${w?.zh ?? '天气'}结束，恢复晴朗`, `[ok] ${w?.en ?? 'weather'} passed, skies clear`))
    s.weather.id = null
    s.weather.until = 0
    s.weather.nextRollAt = now + WEATHER_ROLL_MS
    changed = true
  } else if (!s.weather.id && now >= s.weather.nextRollAt) {
    s.weather.nextRollAt = now + WEATHER_ROLL_MS
    if (Math.random() < WEATHER_BASE_CHANCE * s.settings.freq) {
      const pool = weathersOfSeason(s.season)
      const total = pool.reduce((a, w) => a + w.weight * eventMult(s, w.id), 0)
      if (total > 0) {
        let roll = Math.random() * total
        let picked = pool[0]
        for (const w of pool) {
          roll -= w.weight * eventMult(s, w.id)
          if (roll <= 0) {
            picked = w
            break
          }
        }
        s.weather.id = picked.id
        s.weather.until = now + picked.durMs
        let dead = 0
        const kill = effectiveKillOf(s, picked)
        if (kill > 0) {
          for (const p of s.plots) {
            if (p.crop && Math.random() < kill) {
              clearPlot(p)
              dead++
            }
          }
          s.stats.drowned += dead
        }
        emit(
          L(
            s,
            `[alert] 天气·${picked.zh}：${weatherDescOf(s, picked, true)}${dead > 0 ? `，损失 ${dead} 株` : ''}`,
            `[alert] weather ${picked.en}: ${weatherDescOf(s, picked, false)}${dead > 0 ? `, ${dead} crops lost` : ''}`,
          ),
        )
        changed = true
      }
    }
  }

  // 浇水：累计浇水窗口内的生长（洒水器视为始终湿润）
  for (const p of s.plots) {
    if (!p.crop) continue
    accrueGrowth(s, p, now)
  }

  // 自动交付
  if (s.upgrades.auto) {
    for (let i = 0; i < s.plots.length; i++) {
      if (harvestPlot(s, i, now)) changed = true
    }
  }

  // 自动播种：空地按当季配置的种子循环补种
  if (s.upgrades.autoseed) {
    const seed = s.autoSeed[s.season]
    const def = seed ? CROP_MAP[seed] : null
    if (def && def.season === s.season && s.level >= def.unlockLevel) {
      let queued = 0
      for (const p of s.plots) {
        if (!p.unlocked || p.crop) continue
        if (s.gold < def.cost) break
        s.gold -= def.cost
        p.crop = seed
        p.plantedAt = now
        p.grownMs = 0
        p.wateredAt = now
        p.wateredUntil = now + WATER_MS
        p.splashAt = now
        p.accAt = now
        s.stats.planted += 1
        bumpQuest(s, 'plant', 1)
        queued++
      }
      if (queued > 0) {
        emit(
          L(s, `[start] 自动播种 ${queued} × ${cropName(s, seed!)}`, `[start] auto-seeded ${queued} × ${def.job}`),
        )
        changed = true
      }
    }
  }

  // 「同时种满」类 KPI
  if (s.quest.kind === 'fill') {
    const running = s.plots.filter((p) => p.unlocked && p.crop).length
    if (running >= s.quest.target && s.quest.progress < s.quest.target) {
      s.quest.progress = s.quest.target
      changed = true
    }
  }

  if (s.quest.progress >= s.quest.target) {
    completeQuest(s, now)
    changed = true
  }

  s.lastSeen = now
  if (changed || events.length > 0) commit(s)
  else state = s
  persist()
}

/* ------------------------------------------------------------------ */
/* actions
/* ------------------------------------------------------------------ */

export function plant(index: number, crop: CropId) {
  update((s, now) => {
    const p = s.plots[index]
    if (!p || !p.unlocked || p.crop) return
    const def = CROP_MAP[crop]
    if (s.level < def.unlockLevel) return
    if (def.season !== s.season) {
      emit(
        L(
          s,
          `[err] 非应季：${def.real} 只能在${SEASONS[def.season].zh}季播种`,
          `[err] off-season: ${def.job} is ${SEASONS[def.season].en}-only`,
        ),
      )
      return
    }
    if (s.gold < def.cost) {
      emit(
        L(
          s,
          `[err] 金币不足：需要 ${def.cost}，当前 ${Math.floor(s.gold)}`,
          `[err] insufficient credits: need ${def.cost}, have ${Math.floor(s.gold)}`,
        ),
      )
      return
    }
    s.gold -= def.cost
    p.crop = crop
    p.plantedAt = now
    p.grownMs = 0
    p.wateredAt = now
    p.wateredUntil = now + WATER_MS
    p.splashAt = now
    p.accAt = now
    s.stats.planted += 1
    bumpQuest(s, 'plant', 1)
    emit(
      L(
        s,
        `[start] ${cropName(s, crop)} · ${slotName(s, index)} · 已浇水 · 还需 ${eta(growMsOf(s, crop))}`,
        `[start] ${def.job} · ${slotName(s, index)} · watered · eta ${eta(growMsOf(s, crop))}`,
      ),
    )
  })
}

function eta(ms: number): string {
  const s = Math.max(1, Math.round(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m${s % 60 ? ` ${s % 60}s` : ''}`
  return `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`
}

export function harvest(index: number) {
  update((s, now) => {
    harvestPlot(s, index, now)
  })
}

export function unlockPlot(index: number) {
  update((s) => {
    const p = s.plots[index]
    if (!p || p.unlocked) return
    const cost = plotCost(unlockedCount(s))
    if (s.gold < cost) {
      emit(L(s, `[err] 金币不足，无法开垦：需要 ${cost}`, `[err] insufficient credits to provision slot: need ${cost}`))
      return
    }
    s.gold -= cost
    p.unlocked = true
    emit(
      L(
        s,
        `[ok] ${slotName(s, index)} 已开垦 (-${money(s, cost)})`,
        `[ok] ${slotName(s, index)} provisioned (-${money(s, cost)})`,
      ),
    )
  })
}

export function harvestAll() {
  update((s, now) => {
    let count = 0
    for (let i = 0; i < s.plots.length; i++) {
      if (harvestPlot(s, i, now)) count++
    }
    if (count > 1) emit(L(s, `[ok] 批量收获完成 · 共 ${count} 个`, `[ok] batch deploy finished · ${count} jobs merged`))
  })
}

export function water(index: number) {
  update((s, now) => {
    const p = s.plots[index]
    if (!p || !p.crop || progressOf(s, p, now) >= 1) return
    const wasDry = isDry(s, p, now)
    waterPlot(p, now)
    emit(
      L(
        s,
        wasDry
          ? `[ok] ${slotName(s, index)} 已浇水 · 恢复生长`
          : `[ok] ${slotName(s, index)} 补了一次水`,
        wasDry
          ? `[ok] ${slotName(s, index)} watered · growth resumed`
          : `[ok] ${slotName(s, index)} topped up water`,
      ),
    )
  })
}

export function waterAll() {
  update((s, now) => {
    let n = 0
    for (let i = 0; i < s.plots.length; i++) {
      const p = s.plots[i]
      if (!p.crop || progressOf(s, p, now) >= 1) continue
      waterPlot(p, now)
      n++
    }
    if (n > 0) emit(L(s, `[ok] 已浇水 ${n} 块地`, `[ok] watered ${n} plots`))
  })
}

export function plantAll(crop: CropId) {
  update((s, now) => {
    const def = CROP_MAP[crop]
    if (s.level < def.unlockLevel) return
    if (def.season !== s.season) {
      emit(
        L(
          s,
          `[err] 非应季：${def.real} 只能在${SEASONS[def.season].zh}季播种`,
          `[err] off-season: ${def.job} is ${SEASONS[def.season].en}-only`,
        ),
      )
      return
    }
    let queued = 0
    for (const p of s.plots) {
      if (!p.unlocked || p.crop) continue
      if (s.gold < def.cost) break
      s.gold -= def.cost
      p.crop = crop
      p.plantedAt = now
      p.grownMs = 0
      p.wateredAt = now
      p.wateredUntil = now + WATER_MS
      p.splashAt = now
      p.accAt = now
      s.stats.planted += 1
      bumpQuest(s, 'plant', 1)
      queued++
    }
    if (queued === 0)
      emit(
        L(
          s,
          `[err] 没有空地或金币不足：${cropName(s, crop)}`,
          `[err] no free slot or insufficient credits for ${def.job}`,
        ),
      )
    else emit(L(s, `[start] 已排队 ${queued} × ${cropName(s, crop)}`, `[start] queued ${queued} × ${def.job}`))
  })
}

/** 配置当季的自动播种种子，null 为关闭 */
export function setAutoSeed(crop: CropId | null) {
  update((s) => {
    if (!s.upgrades.autoseed) return
    if (crop) {
      const def = CROP_MAP[crop]
      if (!def || def.season !== s.season || s.level < def.unlockLevel) return
    }
    s.autoSeed[s.season] = crop
    emit(
      L(
        s,
        crop
          ? `[ok] 本季自动播种已设为 ${cropName(s, crop)}`
          : `[ok] 本季自动播种已关闭`,
        crop
          ? `[ok] auto-seed set to ${CROP_MAP[crop].job} for this season`
          : `[ok] auto-seed disabled for this season`,
      ),
    )
  })
}

/** 升级农场设施：减免对应灾害的伤害，天气本身仍会发生 */
export function buyFacility(id: FacilityId) {
  update((s) => {
    const def = FACILITIES.find((f) => f.id === id)
    if (!def) return
    const lv = facilityLevel(s, id)
    if (lv >= FACILITY_MAX) return
    if (s.level < def.unlockLevels[lv]) return
    const cost = def.costs[lv]
    const nm = s.lang === 'zh' ? def.real : def.job
    if (s.gold < cost) {
      emit(L(s, `[err] 金币不足：${nm} 需要 ${money(s, cost)}`, `[err] insufficient credits: ${nm} needs ${money(s, cost)}`))
      return
    }
    s.gold -= cost
    s.facilities[id] = lv + 1
    emit(
      L(
        s,
        `[ok] ${def.icon} ${nm} 升到 ${lv + 1} 级 · ${def.hazardZh}伤害减免 ${(lv + 1) * FACILITY_SHIELD_PER_LEVEL * 100}%`,
        `[ok] ${def.icon} ${nm} lv${lv + 1} · ${def.hazardEn} damage -${(lv + 1) * FACILITY_SHIELD_PER_LEVEL * 100}%`,
      ),
    )
  })
}

export function buyUpgrade(id: UpgradeId) {
  update((s) => {
    const def = UPGRADES.find((u) => u.id === id)
    if (!def || s.upgrades[id]) return
    if (def.requires && !s.upgrades[def.requires]) return
    if (s.level < def.unlockLevel) return
    const nm = s.lang === 'zh' ? def.real : def.job
    if (s.gold < def.cost) {
      emit(
        L(s, `[err] 金币不足：${nm} 需要 ${money(s, def.cost)}`, `[err] insufficient credits: ${nm} needs ${money(s, def.cost)}`),
      )
      return
    }
    s.gold -= def.cost
    s.upgrades[id] = true
    emit(L(s, `[ok] ${nm} 已启用 (-${money(s, def.cost)})`, `[ok] ${nm} enabled (-${money(s, def.cost)})`))
  })
}

export function questLabel(s: GameState): string {
  const def = QUEST_DEFS[s.quest.kind]
  return s.lang === 'zh' ? def.real(s.quest.target) : def.job(s.quest.target)
}

export function toggleLang() {
  update((s) => {
    s.lang = s.lang === 'zh' ? 'en' : 'zh'
  })
}

export function setPaused(v: boolean) {
  update((s) => {
    if (v === s.paused) return
    if (v) {
      s.paused = true
      s.pausedAt = Date.now()
      emit(
        L(s, '[ok] 已暂停 — 农田、天气、行情、KPI 全部冻结', '[ok] paused — farm, weather, market and KPI frozen'),
      )
    } else {
      s.pauseOffset += Math.max(0, Date.now() - s.pausedAt)
      s.paused = false
      s.pausedAt = 0
      emit(L(s, '[ok] 已继续', '[ok] resumed'))
    }
  })
}

export function setWeatherFreq(v: number) {
  update((s) => {
    s.settings.freq = Math.min(2, Math.max(0, v))
  })
}

export function setEventMult(id: string, v: number) {
  update((s) => {
    s.settings.mult[id] = Math.min(2, Math.max(0, v))
  })
}

/* ------------------------------------------------------------------ */
/* 人脉：好感、聊天、送礼、熟人价收货
/* ------------------------------------------------------------------ */

export function bondOf(s: GameState, id: CharId): BondState {
  const cur = s.chars[id]
  return cur
    ? { ...cur }
    : { aff: 0, lastChatAt: 0, quotaUsed: 0, quotaBonus: 0, lastScene: -1 }
}

/** 熟人价倍率：好感 20 约 1.32x，满好感 1.8x */
export function premiumOf(b: BondState): number {
  return 1.2 + (b.aff / 100) * 0.6
}

/** 每季收货额度：5 + 好感/10，剧情奖励额外叠加 */
export function quotaOf(b: BondState): number {
  return 5 + Math.floor(b.aff / 10) + b.quotaBonus
}

/** 好感增益按当前关系档位递减：初期好刷，后期变慢 */
const AFF_GAIN_MULT = [1, 0.6, 0.4, 0.25]

export function affGainOf(currentAff: number, base: number): number {
  if (base <= 0) return base
  return Math.max(1, Math.round(base * AFF_GAIN_MULT[tierOf(currentAff)]))
}

export function answerScene(id: CharId, sceneIdx: number, choiceIdx: number) {
  update((s, now) => {
    const c = CHAR_MAP[id]
    const scene = DIALOGS[id]?.[sceneIdx]
    const ch = scene?.choices[choiceIdx]
    if (!scene || !ch) return
    const b = bondOf(s, id)
    if (now - b.lastChatAt < CHAT_CD_MS) {
      emit(
        L(s, `[err] 和${c.nameZh}还没聊够一轮，稍等片刻`, `[err] give ${c.nameEn} a little breathing room first`),
      )
      return
    }
    const before = tierOf(b.aff)
    const gain = affGainOf(b.aff, ch.aff)
    b.aff = Math.min(100, Math.max(0, b.aff + gain))
    b.lastChatAt = now
    b.lastScene = sceneIdx
    if (ch.effect?.quota) b.quotaBonus += ch.effect.quota
    s.chars[id] = b
    if (ch.effect?.gold) addGold(s, ch.effect.gold)
    emit(L(s, `[chat] ${c.nameZh}：${ch.replyZh}`, `[chat] ${c.nameEn}: ${ch.replyEn}`))
    const parts: string[] = []
    if (gain !== 0) parts.push(L(s, `好感 ${gain > 0 ? '+' : ''}${gain}`, `bond ${gain > 0 ? '+' : ''}${gain}`))
    if (ch.effect?.gold) parts.push(L(s, `+${ch.effect.gold} 金币`, `+${ch.effect.gold} gold`))
    if (ch.effect?.quota) parts.push(L(s, `本季额度 +${ch.effect.quota}`, `quota +${ch.effect.quota}`))
    if (parts.length) emit(`[chat] ${parts.join(' · ')}`)
    const t = tierOf(b.aff)
    if (t > before) {
      emit(
        L(s, `[ok] 与${c.nameZh}的关系升到「${AFF_TIERS[t].zh}」`, `[ok] bond with ${c.nameEn} reached "${AFF_TIERS[t].en}"`),
      )
    }
  })
}

export function giftChar(id: CharId, crop: CropId) {
  update((s) => {
    const c = CHAR_MAP[id]
    if (!c.prefs.includes(crop)) return
    const have = s.inv[crop] ?? 0
    if (have <= 0) {
      emit(
        L(s, `[err] 仓库里没有${cropName(s, crop)}可以送`, `[err] no ${cropName(s, crop)} in storage to gift`),
      )
      return
    }
    const before = tierOf(bondOf(s, id).aff)
    const b = bondOf(s, id)
    const gain = affGainOf(b.aff, GIFT_AFF)
    s.inv[crop] = have - 1
    b.aff = Math.min(100, b.aff + gain)
    s.chars[id] = b
    emit(
      L(
        s,
        `[chat] 送给${c.nameZh}一箱${cropName(s, crop)}：好感 +${gain}`,
        `[chat] gifted ${cropName(s, crop)} to ${c.nameEn}: +${gain}`,
      ),
    )
    const t = tierOf(b.aff)
    if (t > before) {
      emit(
        L(s, `[ok] 与${c.nameZh}的关系升到「${AFF_TIERS[t].zh}」`, `[ok] bond with ${c.nameEn} reached "${AFF_TIERS[t].en}"`),
      )
    }
  })
}

export function sellTo(id: CharId, crop: CropId, qty: number) {
  update((s, now) => {
    const c = CHAR_MAP[id]
    if (!c.prefs.includes(crop)) return
    const b = bondOf(s, id)
    if (b.aff < DEAL_AFF) {
      emit(
        L(s, `[err] 和${c.nameZh}还不够熟，先聊几次再谈生意`, `[err] ${c.nameEn} doesn't trust you yet — chat first`),
      )
      return
    }
    const left = quotaOf(b) - b.quotaUsed
    const have = s.inv[crop] ?? 0
    const n = Math.min(qty, left, have)
    if (n <= 0) {
      emit(
        L(
          s,
          left <= 0 ? `[err] ${c.nameZh}的本季收货额度用完了` : `[err] 仓库里没有${cropName(s, crop)}`,
          left <= 0 ? `[err] ${c.nameEn}'s seasonal quota is used up` : `[err] no ${cropName(s, crop)} in storage`,
        ),
      )
      return
    }
    const price = Math.max(1, Math.round(priceOf(s, crop, now) * premiumOf(b)))
    const gold = price * n
    s.inv[crop] = have - n
    b.quotaUsed += n
    s.chars[id] = b
    s.stats.sold += n
    addGold(s, gold)
    emit(
      L(
        s,
        `[sell] ${c.nameZh}收走 ${n} × ${cropName(s, crop)} · 熟人价 ${price} → +${money(s, gold)}`,
        `[sell] ${c.nameEn} took ${n} × ${cropName(s, crop)} @ ${price} (friend price) → +${money(s, gold)}`,
      ),
    )
  })
}

/* ------------------------------------------------------------------ */
/* 加工与菜谱：买物资 → 学菜谱 → 做菜 → 卖高价
/* ------------------------------------------------------------------ */

/** 成品市价：基础价 × 波动 */
export function dishPriceOf(s: GameState, id: RecipeId, now: number): number {
  return Math.max(1, Math.round(RECIPE_MAP[id].base * waveOf(s, id, now)))
}

export function buySupply(id: SupplyId, qty: number) {
  update((s) => {
    const def = SUPPLY_MAP[id]
    if (!def) return
    const n = Math.max(1, Math.floor(qty))
    const cost = def.cost * n
    if (s.gold < cost) {
      emit(L(s, `[err] 金币不足：${n} × ${def.zh} 需要 ${money(s, cost)}`, `[err] insufficient credits: ${n} × ${def.en} needs ${money(s, cost)}`))
      return
    }
    s.gold -= cost
    s.sup[id] = (s.sup[id] ?? 0) + n
    emit(L(s, `[buy] 购入 ${n} × ${def.icon} ${def.zh} · -${money(s, cost)}`, `[buy] bought ${n} × ${def.icon} ${def.en} · -${money(s, cost)}`))
  })
}

/** 开始学菜谱：学习期间锁定操作 */
export function startLearn(id: RecipeId) {
  update((s, now) => {
    const rec = RECIPE_MAP[id]
    if (!rec || s.learned[id] || s.learn) return
    if (s.level < rec.unlockLevel) return
    s.learn = { id, endsAt: now + rec.learnMs }
    emit(
      L(
        s,
        `[start] 开始研习${rec.zh}的做法 · 约 ${Math.max(1, Math.round(rec.learnMs / 60000))} 分钟 · 期间别动灶台`,
        `[start] studying ${rec.en} · ~${Math.max(1, Math.round(rec.learnMs / 60000))} min · hands off the stove`,
      ),
    )
  })
}

export function cook(id: RecipeId) {
  update((s) => {
    const rec = RECIPE_MAP[id]
    if (!rec || !s.learned[id] || s.learn) return
    for (const [c, n] of Object.entries(rec.inputs) as [CropId, number][]) {
      if ((s.inv[c] ?? 0) < n) {
        emit(L(s, `[err] 原料不足：${CROP_MAP[c].real} ×${n}`, `[err] missing ${CROP_MAP[c].job} x${n}`))
        return
      }
    }
    for (const [c, n] of Object.entries(rec.sup) as [SupplyId, number][]) {
      if ((s.sup[c] ?? 0) < n) {
        emit(L(s, `[err] 物资不足：${SUPPLY_MAP[c].zh} ×${n}`, `[err] missing ${SUPPLY_MAP[c].en} x${n}`))
        return
      }
    }
    for (const [c, n] of Object.entries(rec.inputs) as [CropId, number][]) s.inv[c] = (s.inv[c] ?? 0) - n
    for (const [c, n] of Object.entries(rec.sup) as [SupplyId, number][]) s.sup[c] = (s.sup[c] ?? 0) - n
    s.dishes[id] = (s.dishes[id] ?? 0) + 1
    emit(L(s, `[done] ${rec.icon} ${rec.zh} 出锅 · 库存 ${s.dishes[id]}`, `[done] ${rec.icon} ${rec.en} ready · inv ${s.dishes[id]}`))
  })
}

export function sellDish(id: RecipeId, qty: number) {
  update((s, now) => {
    const have = s.dishes[id] ?? 0
    const n = Math.min(have, Math.max(0, Math.floor(qty)))
    if (n <= 0) return
    const price = dishPriceOf(s, id, now)
    const gold = price * n
    s.dishes[id] = have - n
    s.stats.sold += n
    addGold(s, gold)
    emit(
      L(
        s,
        `[sell] 卖出 ${n} × ${RECIPE_MAP[id].zh} · 单价 ${price} → +${money(s, gold)}`,
        `[sell] sold ${n} × ${RECIPE_MAP[id].en} @ ${price} → +${money(s, gold)}`,
      ),
    )
  })
}

export function resetGame() {
  const keep = state.lang
  const g = newGame()
  g.lang = keep
  commit(g)
  persist(true)
  emit(L(g, '[warn] 存档已重置', '[warn] save wiped'))
}

export function flushSave() {
  state.lastSeen = Date.now()
  persist(true)
}
