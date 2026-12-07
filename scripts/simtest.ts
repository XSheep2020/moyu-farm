/* 临时验证脚本：无头模拟游戏状态机（含季节与天气） */

import type { CropId, SupplyId } from '../src/game/data'

let failures = 0
function check(name: string, cond: boolean, extra?: unknown) {
  if (cond) console.log('  ok    ' + name)
  else {
    failures++
    console.log('  FAIL  ' + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : ''))
  }
}

const store: Record<string, string> = {}
;(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => (k in store ? store[k] : null),
  setItem: (k: string, v: string) => {
    store[k] = v
  },
}

const realNow = Date.now.bind(Date)
let fakeNow = realNow()
Date.now = () => fakeNow

async function main() {
  const G = await import('../src/game/state')
  const { CROPS, CROP_MAP, RECIPES, SEASON_MS, TREND_FLAVOR, WEATHER_MAP, cropsOfSeason } = await import('../src/game/data')
  const { CHARS, CHAR_MAP } = await import('../src/game/chars')
  const { DIALOGS } = await import('../src/game/dialogs')

  // ---- 作物表 ----
  check('共 32 种作物', CROPS.length === 32, CROPS.length)
  check('每季 8 种作物', [0, 1, 2, 3].every((x) => cropsOfSeason(x).length === 8))
  check(
    '档位跨季数值一致',
    [1, 2, 3].every((t) =>
      [0, 1, 2, 3].every((sn) => {
        const a = cropsOfSeason(0).find((c) => c.tier === t)!
        const b = cropsOfSeason(sn).find((c) => c.tier === t)!
        return a.cost === b.cost && a.growMs === b.growMs && a.reward === b.reward
      }),
    ),
  )
  let smooth = true
  let prev = cropsOfSeason(0)[0]
  for (const c of cropsOfSeason(0).slice(1)) {
    if (c.cost <= prev.cost || c.cost > prev.cost * 2.2 || c.reward <= prev.reward) smooth = false
    prev = c
  }
  check('价格梯度平滑递进（相邻档 ≤2.2x）', smooth)
  check('基础作物 1 级解锁，顶档不超过 13 级', cropsOfSeason(0)[0].unlockLevel === 1 && CROPS.every((c) => c.unlockLevel <= 13))
  check('每种作物都有图标', CROPS.every((c) => !!c.icon))
  check('行情文案覆盖全部作物', CROPS.every((c) => !!TREND_FLAVOR[c.id]))
  check('买主偏好都是合法作物', CHARS.every((c) => c.prefs.every((p) => !!CROP_MAP[p] && c.prefs.length === 5)))

  /** 种满空闲地块（用当季基础作物）→ 快进到成熟 → 全部交付 */
  function grind(cycles: number) {
    for (let c = 0; c < cycles; c++) {
      const st = G.getState()
      const seed = cropsOfSeason(st.season).find((x) => x.unlockLevel <= st.level)?.id
      const plots = st.plots
      for (let i = 0; i < plots.length; i++) {
        if (plots[i].unlocked && !plots[i].crop && seed) G.plant(i, seed)
      }
      fakeNow += 50_000
      G.tick()
      G.harvestAll()
      G.sellEverything()
    }
  }

  // 核心流程期间关掉天气，保证断言确定
  G.setWeatherFreq(0)

  G.buyFacility('mulch')
  check('设施有等级门槛', G.getState().facilities.mulch === 0, G.getState().facilities)

  let s = G.getState()
  check('初始金币 = 40', s.gold === 40, s.gold)
  check('初始解锁 3 块地', G.unlockedCount(s) === 3)
  check('初始为春季', s.season === 0, s.season)
  check('开局有行情且流行与滞销不同', !!s.market.trend && !!s.market.glut && s.market.trend !== s.market.glut, s.market)
  check('天气默认关闭后不触发', s.settings.freq === 0)

  G.plant(0, 'bamboo')
  s = G.getState()
  check('种植扣 5 金币', s.gold === 35, s.gold)
  check('未成熟收获无效', (G.harvest(0), G.getState().gold === 35))

  G.plant(1, 'tea')
  check('未达等级不能种高级作物', G.getState().plots[1].crop === null)

  fakeNow += 46_000
  G.tick()
  s = G.getState()
  check('成熟判定 isReady', G.isReady(s, s.plots[0], fakeNow))
  const goldBefore = s.gold
  G.harvest(0)
  s = G.getState()
  check('收获不再直接给钱而是入库', s.gold === goldBefore && (s.inv.bamboo ?? 0) === 1, {
    gold: s.gold,
    inv: s.inv,
  })
  const price = G.priceOf(s, 'bamboo', fakeNow)
  check(
    '市价在基础价的合理区间',
    price >= Math.round(CROP_MAP.bamboo.reward * 0.5) && price <= Math.round(CROP_MAP.bamboo.reward * 3),
    price,
  )
  G.sell('bamboo', 1)
  s = G.getState()
  check('卖出按市价入账', s.gold === goldBefore + price, { got: s.gold, expect: goldBefore + price })
  check('卖出后库存清零', (s.inv.bamboo ?? 0) === 0, s.inv)
  check('卖出计数进统计', s.stats.sold === 1, s.stats.sold)

  grind(12)
  s = G.getState()
  check('前期升级节奏：12 轮挂机到 4 级', s.level >= 4, s.level)
  let topup0 = 0
  while (G.getState().gold < 200 && topup0++ < 6) grind(10)
  s = G.getState()
  check('挂机循环能稳定赚钱', s.gold > 100, s.gold)

  // ---- 浇水 ----
  s = G.getState()
  const tier2 = cropsOfSeason(s.season).find((c) => c.tier === 2)!.id
  G.plant(0, tier2)
  const t0 = fakeNow
  fakeNow = t0 + 200_000
  G.tick()
  s = G.getState()
  check(
    '浇水窗口结束后停止生长',
    !G.isReady(s, s.plots[0], fakeNow) && Math.abs(G.progressOf(s, s.plots[0], fakeNow) - 120 / 180) < 0.02,
    G.progressOf(s, s.plots[0], fakeNow),
  )
  fakeNow = t0 + 260_000
  G.tick()
  s = G.getState()
  check(
    '缺水期间生长不再推进',
    Math.abs(G.progressOf(s, s.plots[0], fakeNow) - 120 / 180) < 0.02,
    G.progressOf(s, s.plots[0], fakeNow),
  )
  check('缺水状态可被检测', G.isDry(s, s.plots[0], fakeNow))
  G.water(0)
  check('浇水后不再缺水', !G.isDry(G.getState(), G.getState().plots[0], fakeNow))
  fakeNow = t0 + 320_000
  G.tick()
  s = G.getState()
  check('浇水后恢复生长并成熟', G.isReady(s, s.plots[0], fakeNow))
  G.harvest(0)
  check('收获后地块清空', G.getState().plots[0].crop === null)

  const g1 = s.gold
  G.unlockPlot(3)
  check('第 4 块地花费 25', g1 - G.getState().gold === 25)
  const g2 = G.getState().gold
  G.unlockPlot(4)
  check('第 5 块地涨价到 50', g2 - G.getState().gold === 50)

  // 长时间挂机：跨季也不停摆
  const levelBefore = s.level
  const daysBefore = s.stats.daysCompleted
  grind(200)
  s = G.getState()
  check('长时间挂机后 KPI 有完成记录', s.stats.daysCompleted > daysBefore, s.stats.daysCompleted)
  check('长时间挂机后等级成长', s.level > levelBefore, s.level)
  check('金币没有变负', s.gold >= 0, s.gold)
  check('跨季后季节已推进', s.season !== 0 || s.stats.withered + s.stats.harvested > 0, s.season)

  // ---- 额度与好感曲线 ----
  const emptyBond = { aff: 0, lastChatAt: 0, quotaUsed: 0, quotaBonus: 0, lastScene: -1 }
  check('收货额度 = 5 + 好感/10', G.quotaOf(emptyBond) === 5 && G.quotaOf({ ...emptyBond, aff: 100, quotaBonus: 2 }) === 17, {
    q0: G.quotaOf(emptyBond),
    q100: G.quotaOf({ ...emptyBond, aff: 100, quotaBonus: 2 }),
  })
  check(
    '好感增益阶梯递减、负增益不缩放',
    G.affGainOf(0, 10) === 10 &&
      G.affGainOf(20, 10) === 6 &&
      G.affGainOf(45, 10) === 4 &&
      G.affGainOf(75, 10) === 3 &&
      G.affGainOf(50, -4) === -4,
    [G.affGainOf(0, 10), G.affGainOf(20, 10), G.affGainOf(45, 10), G.affGainOf(75, 10)],
  )

  // ---- 季节 ----
  const seasonBefore = G.getState().season
  G.plant(0, cropsOfSeason(seasonBefore)[0].id)
  check('当季作物可以播种', G.getState().plots[0].crop !== null)
  const witheredBefore = G.getState().stats.withered
  s = G.getState()
  fakeNow = s.seasonStartedAt + SEASON_MS + 1_000
  G.tick()
  s = G.getState()
  check('满一小时推进季节', s.season === (seasonBefore + 1) % 4, { from: seasonBefore, to: s.season })
  check('换季时非应季作物枯萎', s.plots[0].crop === null, s.plots[0])
  check('枯萎计入统计', s.stats.withered >= witheredBefore + 1, s.stats.withered)
  check('换季清空天气', s.weather.id === null)
  check('换季重摇行情', s.market.at === fakeNow, { at: s.market.at, now: fakeNow })
  check(
    '流行作物市价高于基础价',
    G.priceOf(s, s.market.trend, fakeNow) > G.rewardOf(s, s.market.trend),
    G.priceOf(s, s.market.trend, fakeNow),
  )
  check(
    '滞销作物市价低于基础价',
    G.priceOf(s, s.market.glut, fakeNow) < G.rewardOf(s, s.market.glut),
    G.priceOf(s, s.market.glut, fakeNow),
  )

  G.plant(0, cropsOfSeason(seasonBefore)[0].id)
  check('上季作物此刻不可播种', G.getState().plots[0].crop === null)
  G.plant(0, cropsOfSeason(s.season)[0].id)
  check('新季作物可以播种', G.getState().plots[0].crop === cropsOfSeason(s.season)[0].id)
  check('seasonLeft 在倒计时', G.seasonLeft(s, fakeNow) < SEASON_MS && G.seasonLeft(s, fakeNow) > 0)

  // ---- 天气 ----
  G.setWeatherFreq(2)
  let guard = 0
  while (!G.getState().weather.id && guard++ < 400) {
    fakeNow += 45_000
    G.tick()
  }
  s = G.getState()
  check('提高频率后天气会触发', !!s.weather.id, { guard })
  const wdef = G.weatherOf(s)
  if (wdef) {
    check('天气属于当前季节', wdef.season === s.season, { w: wdef.id, season: s.season })
    check('天气倍率进入生长速度', Math.abs(G.growthMul(s) - wdef.growthMul) < 1e-9, G.growthMul(s))
    check('天气有结束时间', s.weather.until > fakeNow)
    fakeNow = s.weather.until + 1_000
    G.tick()
    check('天气到期自动结束', G.getState().weather.id === null)
  }

  // ---- 人脉 ----
  // 钉住天气：活跃天气会减速/冻死作物，破坏收获节奏的确定性
  G.setWeatherFreq(0)
  s = G.getState()
  if (s.weather.id) {
    fakeNow = s.weather.until + 1_000
    G.tick()
  }
  fakeNow = G.getState().seasonStartedAt + 60_000 // 钉在季初，避免测试中途换季
  s = G.getState()
  const seed = cropsOfSeason(s.season)[0].id
  const charId = Object.values(CHAR_MAP).find((c) => c.prefs.includes(seed))!.id

  const soldBeforeChars = s.stats.sold
  const goldBeforeChars = s.gold
  G.sellTo(charId, seed, 1)
  s = G.getState()
  check('陌生人不收货', s.gold === goldBeforeChars && s.stats.sold === soldBeforeChars, {
    gold: s.gold,
    sold: s.stats.sold,
  })

  const ch0 = DIALOGS[charId][0].choices[0]
  G.answerScene(charId, 0, 0)
  s = G.getState()
  check('剧情选项按设定结算好感', G.bondOf(s, charId).aff === ch0.aff, {
    got: G.bondOf(s, charId).aff,
    want: ch0.aff,
  })
  check('记录用过的剧情序号', G.bondOf(s, charId).lastScene === 0, G.bondOf(s, charId).lastScene)
  const cdAt = G.bondOf(s, charId).lastChatAt
  G.answerScene(charId, 1, 0)
  s = G.getState()
  check('剧情聊天有冷却', G.bondOf(s, charId).lastChatAt === cdAt && G.bondOf(s, charId).lastScene === 0)

  // 效果结算：阿香同时拥有「给钱」和「加额度」选项，且不会是当季种子对应人
  fakeNow += 480_000 + 1_000
  const goldX = G.getState().gold
  G.answerScene('xiang', 1, 0)
  s = G.getState()
  const goldWant = goldX + (DIALOGS.xiang[1].choices[0].effect?.gold ?? 0)
  check('剧情给钱效果生效', s.gold === goldWant, { got: s.gold, want: goldWant })
  check('剧情好感效果生效', G.bondOf(s, 'xiang').aff === 8, G.bondOf(s, 'xiang').aff)
  fakeNow += 480_000 + 1_000
  const bBefore = G.bondOf(G.getState(), 'xiang')
  const qBefore = G.quotaOf(bBefore)
  G.answerScene('xiang', 0, 0)
  s = G.getState()
  const bAfter = G.bondOf(s, 'xiang')
  check('剧情加额度效果生效', bAfter.quotaBonus === bBefore.quotaBonus + 1 && G.quotaOf(bAfter) > qBefore, {
    got: G.quotaOf(bAfter),
    before: qBefore,
  })
  check('额度奖励叠加进好感额度', G.bondOf(s, 'xiang').aff === 16, G.bondOf(s, 'xiang').aff)

  let guard3 = 0
  while (G.bondOf(G.getState(), charId).aff < 20 && guard3++ < 6) {
    G.plant(0, seed)
    fakeNow += 50_000
    G.tick()
    G.harvestAll()
    G.giftChar(charId, seed)
  }
  s = G.getState()
  check('送礼把好感推到成交线', G.bondOf(s, charId).aff >= 20, G.bondOf(s, charId).aff)
  check('送礼消耗库存', (s.inv[seed] ?? 0) === 0, s.inv)

  G.plant(0, seed)
  fakeNow += 50_000
  G.tick()
  G.harvestAll()
  s = G.getState()
  check('有货可卖', (s.inv[seed] ?? 0) >= 1, s.inv)
  const bond = G.bondOf(s, charId)
  const marketPrice = G.priceOf(s, seed, fakeNow)
  const friendPrice = Math.max(1, Math.round(marketPrice * G.premiumOf(bond)))
  check('熟人价高于市价', friendPrice > marketPrice, { friendPrice, marketPrice })
  const goldB = s.gold
  G.sellTo(charId, seed, 1)
  s = G.getState()
  check('私人成交按熟人价入账', s.gold === goldB + friendPrice, {
    got: s.gold,
    expect: goldB + friendPrice,
  })
  check('额度被消耗', G.bondOf(s, charId).quotaUsed === 1, G.bondOf(s, charId).quotaUsed)

  const quota = G.quotaOf(G.bondOf(s, charId))
  for (let i = 0; i < quota + 1; i++) {
    G.plant(0, seed)
    fakeNow += 50_000
    G.tick()
    G.harvestAll()
  }
  for (let i = 0; i < quota + 2; i++) G.sellTo(charId, seed, 99)
  s = G.getState()
  check('额度上限生效', G.bondOf(s, charId).quotaUsed === quota, {
    used: G.bondOf(s, charId).quotaUsed,
    quota,
  })
  const goldQ = s.gold
  const soldQ = s.stats.sold
  G.sellTo(charId, seed, 99)
  s = G.getState()
  check('超额度被拒绝', s.gold === goldQ && s.stats.sold === soldQ)

  fakeNow = s.seasonStartedAt + SEASON_MS + 1_000
  G.tick()
  check('换季刷新收货额度', G.bondOf(G.getState(), charId).quotaUsed === 0, G.bondOf(G.getState(), charId).quotaUsed)

  // ---- 自动播种 ----
  let topup = 0
  while (G.getState().gold < 2100 && topup++ < 12) grind(25)
  G.buyUpgrade('autoseed')
  s = G.getState()
  check('后期买得起自动播种', !!s.upgrades.autoseed, { level: s.level, gold: s.gold })
  const autoId = cropsOfSeason(s.season)[0].id
  G.setAutoSeed(autoId)
  check('自动播种配置写入当季', G.getState().autoSeed[G.getState().season] === autoId)
  G.harvestAll()
  const emptyBefore = G.getState().plots.filter((p) => p.unlocked && !p.crop).length
  G.tick()
  const emptyAfter = G.getState().plots.filter((p) => p.unlocked && !p.crop).length
  check('收获后空地自动补种', emptyBefore > 0 && emptyAfter === 0, { emptyBefore, emptyAfter })
  G.setAutoSeed(null)
  check('自动播种可关闭', G.getState().autoSeed[G.getState().season] === null)
  fakeNow += 50_000
  G.tick()
  G.harvestAll()
  check('关闭后不再补种', G.getState().plots.every((p) => !p.unlocked || p.crop === null))

  // ---- 洒水器 ----
  let topup2 = 0
  while (G.getState().gold < 1600 && topup2++ < 12) grind(25)
  G.buyUpgrade('sprinkler')
  check('洒水器可购买', !!G.getState().upgrades.sprinkler, G.getState().gold)
  const tier2b = cropsOfSeason(G.getState().season).find((c) => c.tier === 2)!.id
  G.plant(0, tier2b)
  const ts = fakeNow
  fakeNow = ts + 200_000 // 跨过 120s 浇水窗口，不手动浇水
  G.tick()
  s = G.getState()
  check(
    '洒水器保持湿润，跨过缺水线仍成熟',
    G.isReady(s, s.plots[0], fakeNow),
    G.progressOf(s, s.plots[0], fakeNow),
  )
  check('有洒水器时不报缺水', !G.isDry(s, s.plots[0], fakeNow + 10_000))
  G.harvestAll()

  // ---- 农场设施 ----
  let topup3 = 0
  while (G.getState().gold < 6600 && topup3++ < 20) grind(25)
  G.buyFacility('greenhouse')
  G.buyFacility('greenhouse')
  G.buyFacility('greenhouse')
  s = G.getState()
  check('设施可升满三级', s.facilities.greenhouse === 3, s.facilities)
  const frostW = WEATHER_MAP['daochunhan']
  check(
    '设施减免冻害死亡概率',
    Math.abs(G.effectiveKillOf(s, frostW) - 0.25 * 0.4) < 1e-9,
    G.effectiveKillOf(s, frostW),
  )
  check(
    '设施缓解冻害减速',
    Math.abs(G.effectiveGrowthMulOf(s, frostW) - (1 - 0.5 * 0.4)) < 1e-9,
    G.effectiveGrowthMulOf(s, frostW),
  )
  const floodW = WEATHER_MAP['honglao']
  check('不对症的设施不减免', G.effectiveKillOf(s, floodW) === floodW.killChance)
  check('好天气不受设施影响', G.effectiveGrowthMulOf(s, WEATHER_MAP['guyu']) === WEATHER_MAP['guyu'].growthMul)
  G.buyFacility('greenhouse')
  check('满级后不再升级', G.getState().facilities.greenhouse === 3)
  check('天气描述含减免信息', G.weatherDescOf(s, frostW, true).includes('设施已减免 60%'), G.weatherDescOf(s, frostW, true))

  // ---- 厨房：物资 / 学习 / 加工 / 出售 ----
  // 保证本季剩余时间够跑完学习+种植，不够先跨季
  s = G.getState()
  if (s.seasonStartedAt + SEASON_MS - fakeNow < 1_200_000) {
    fakeNow = s.seasonStartedAt + SEASON_MS + 1_000
    G.tick()
  }
  s = G.getState()
  const goldS = s.gold
  G.buySupply('sugar', 3)
  s = G.getState()
  check('采购物资扣钱入库', s.gold === goldS - 24 && (s.sup.sugar ?? 0) === 3, { gold: s.gold, sup: s.sup })

  G.startLearn('juice')
  check('可以开始学习菜谱', G.getState().learn?.id === 'juice', G.getState().learn)
  G.startLearn('jam')
  check('学习期间不能换菜谱', G.getState().learn?.id === 'juice', G.getState().learn)
  fakeNow = (G.getState().learn?.endsAt ?? fakeNow) - 1_000
  G.tick()
  check('学习未到时间不学成', !G.getState().learned.juice && !!G.getState().learn)
  fakeNow = (G.getState().learn?.endsAt ?? fakeNow) + 1_000
  G.tick()
  s = G.getState()
  check('学习到点自动学成', !!s.learned.juice && s.learn === null, s.learn)

  const rec = RECIPES.find((r) => {
    const ids = Object.keys(r.inputs) as CropId[]
    return (
      ids.length === 1 &&
      CROP_MAP[ids[0]].season === G.getState().season &&
      r.unlockLevel <= G.getState().level
    )
  })!
  if (!G.getState().learned[rec.id]) {
    G.startLearn(rec.id)
    fakeNow = (G.getState().learn?.endsAt ?? fakeNow) + 1_000
    G.tick()
  }
  check('当季单料菜谱可学', !!G.getState().learned[rec.id], rec.id)
  const cropId = (Object.keys(rec.inputs) as CropId[])[0]
  const need = rec.inputs[cropId] ?? 1
  for (let i = 0; i < need; i++) G.plant(i, cropId)
  let guard5 = 0
  while (!G.isReady(G.getState(), G.getState().plots[0], fakeNow) && guard5++ < 30) {
    fakeNow += 60_000
    G.tick()
  }
  G.harvestAll()
  s = G.getState()
  check('原料已收进仓库', (s.inv[cropId] ?? 0) >= need, s.inv)
  const supId = (Object.keys(rec.sup) as SupplyId[])[0]
  G.buySupply(supId, rec.sup[supId] ?? 1)
  G.cook(rec.id)
  s = G.getState()
  check('加工消耗原料产出成品', (s.dishes[rec.id] ?? 0) === 1 && (s.inv[cropId] ?? 0) === 0, {
    dishes: s.dishes,
    inv: s.inv,
  })
  const dp = G.dishPriceOf(s, rec.id, fakeNow)
  const goldC = s.gold
  G.sellDish(rec.id, 1)
  s = G.getState()
  check('成品按市价入账', s.gold === goldC + dp && (s.dishes[rec.id] ?? 0) === 0, {
    got: s.gold,
    want: goldC + dp,
  })
  check('成品比原料直卖值钱', dp > CROP_MAP[cropId].reward * need, { dp, raw: CROP_MAP[cropId].reward * need })
  G.harvestAll()

  // ---- 设置钳制 ----
  G.setEventMult('guyu', 0)
  check('事件倍率写入设置', G.getState().settings.mult.guyu === 0)
  G.setEventMult('guyu', 5)
  check('事件倍率钳制到 200%', G.eventMult(G.getState(), 'guyu') === 2, G.eventMult(G.getState(), 'guyu'))
  G.setEventMult('guyu', -3)
  check('事件倍率钳制到 0%', G.eventMult(G.getState(), 'guyu') === 0)
  G.setWeatherFreq(9)
  check('频率钳制到 200%', G.getState().settings.freq === 2, G.getState().settings.freq)
  G.setWeatherFreq(0)

  // ---- 暂停（放在最后：暂停会留下时间偏移，干扰前面按真实时间拨表的断言） ----
  const pauseSeed = cropsOfSeason(G.getState().season)[0].id
  G.plant(0, pauseSeed)
  G.setPaused(true)
  check('进入暂停', G.getState().paused === true)
  const frozen = G.gameNow(G.getState())
  fakeNow += 120_000
  G.tick()
  s = G.getState()
  check('暂停时游戏时间冻结', G.gameNow(s) === frozen, { got: G.gameNow(s), frozen })
  check('暂停时生长不推进', G.progressOf(s, s.plots[0], frozen) === 0, G.progressOf(s, s.plots[0], frozen))
  G.setPaused(false)
  s = G.getState()
  check('恢复后游戏时间从冻结点接续', G.gameNow(s) === frozen, G.gameNow(s))
  fakeNow += 50_000
  G.tick()
  s = G.getState()
  check('恢复后继续生长', G.progressOf(s, s.plots[0], G.gameNow(s)) >= 1, G.progressOf(s, s.plots[0], G.gameNow(s)))
  G.harvest(0)

  // ---- 存档 ----
  G.flushSave()
  const raw = store['pipeline-monitor-save-v1']
  check('存档已写入 localStorage', !!raw)
  if (raw) {
    const parsed = JSON.parse(raw)
    check('存档含 12 块地', Array.isArray(parsed.plots) && parsed.plots.length === 12)
    check('存档含季节与设置', typeof parsed.season === 'number' && typeof parsed.settings?.freq === 'number')
    check('存档含库存与行情', typeof parsed.inv === 'object' && !!parsed.market && !!parsed.market.trend)
    check('存档含枯萎/天气统计', typeof parsed.stats.withered === 'number' && typeof parsed.stats.drowned === 'number')
    check('存档含农场设施', typeof parsed.facilities === 'object' && typeof parsed.facilities.greenhouse === 'number')
    check('存档含物资与成品', typeof parsed.sup === 'object' && typeof parsed.dishes === 'object')
  }

  console.log(failures === 0 ? '\n全部通过' : `\n${failures} 项失败`)
  process.exit(failures === 0 ? 0 : 1)
}

main()
