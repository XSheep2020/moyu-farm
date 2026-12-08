import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { CROP_MAP, cropsOfSeason, type CropId } from './game/data'
import { ambientLine } from './game/fakelog'
import { fmtClock } from './game/format'
import {
  buyFacility,
  buyUpgrade,
  drainEvents,
  flushSave,
  gameNow,
  getState,
  harvest,
  harvestAll,
  isReady,
  plant,
  plantAll,
  resetGame,
  setPaused,
  subscribe,
  tick,
  toggleLang,
  unlockPlot,
  water,
  waterAll,
} from './game/state'
import BossScreen from './ui/BossScreen'
import Ambience from './ui/Ambience'
import CharsModal from './ui/CharsModal'
import Console, { toneOf, type LogLine } from './ui/Console'
import Farm from './ui/Farm'
import Hud from './ui/Hud'
import KitchenModal, { StudyOverlay } from './ui/KitchenModal'
import MarketModal from './ui/MarketModal'
import SeedList from './ui/SeedList'
import SettingsModal from './ui/SettingsModal'
import SidePanel from './ui/SidePanel'

const TITLE_DISGUISE = 'build — npm run build'

export default function App() {
  const s = useSyncExternalStore(subscribe, getState)
  const [now, setNow] = useState(() => gameNow(getState()))
  const [lines, setLines] = useState<LogLine[]>([])
  const [selected, setSelected] = useState<CropId>(() => cropsOfSeason(getState().season)[0].id)
  const [disguise, setDisguise] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showMarket, setShowMarket] = useState(false)
  const [showChars, setShowChars] = useState(false)
  const [showKitchen, setShowKitchen] = useState(false)
  const idRef = useRef(0)

  const pushLog = useCallback((texts: string[]) => {
    const ts = fmtClock(new Date())
    const entries = texts.map((text) => ({
      id: idRef.current++,
      ts,
      text,
      tone: toneOf(text),
    }))
    setLines((prev) => {
      const next = prev.concat(entries)
      return next.length > 220 ? next.slice(next.length - 220) : next
    })
  }, [])

  // 主循环：游戏 tick + 进度条刷新 + 把游戏事件灌进假日志
  useEffect(() => {
    const iv = window.setInterval(() => {
      tick()
      setNow(gameNow(getState()))
      const ev = drainEvents()
      if (ev.length) pushLog(ev)
    }, 250)
    return () => window.clearInterval(iv)
  }, [pushLog])

  // 空转也要有输出
  useEffect(() => {
    let t = 0
    const loop = () => {
      t = window.setTimeout(() => {
        pushLog([ambientLine()])
        loop()
      }, 1400 + Math.random() * 2600)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [pushLog])

  useEffect(() => {
    const zh = getState().lang === 'zh'
    pushLog(
      zh
        ? [
            '[boot] 流水线监控 v0.1.0 · 工作区 D:/AI/Gaming',
            '[boot] 已连接 生产集群-03 · 登记 12 块地',
            '[boot] 已从快照恢复会话',
          ]
        : [
            '[boot] pipeline-monitor v0.1.0 · workspace D:/AI/Gaming',
            '[boot] connected to prod-cluster-03 · 12 slots registered',
            '[boot] session restored from snapshot',
          ],
    )
  }, [pushLog])

  // 换季时把选中的种子切到新季节的基础作物，避免对着空列表点
  useEffect(() => {
    if (CROP_MAP[selected].season !== s.season) {
      setSelected(cropsOfSeason(s.season)[0].id)
    }
  }, [s.season, selected])

  // 伪装状态：同步窗口标题
  useEffect(() => {
    const normal =
      getState().lang === 'zh' ? '流水线监控 · 生产集群-03' : 'Pipeline Monitor — prod-cluster-03'
    window.pipeline?.setTitle(disguise ? TITLE_DISGUISE : normal)
  }, [disguise, s.lang])

  const toggleDisguise = useCallback(() => setDisguise((d) => !d), [])

  useEffect(() => {
    const off = window.pipeline?.onToggleDisguise(toggleDisguise)
    return () => off?.()
  }, [toggleDisguise])

  // 浏览器环境（GitHub Pages 试玩）没有 Electron 全局快捷键，页内兜底
  useEffect(() => {
    if (window.pipeline) return
    const onCombo = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault()
        toggleDisguise()
      }
    }
    window.addEventListener('keydown', onCombo)
    return () => window.removeEventListener('keydown', onCombo)
  }, [toggleDisguise])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || disguise) return
      // 学菜谱期间锁操作，只留暂停
      if (getState().learn && e.key !== 'p' && e.key !== 'P') return
      if (e.key === 't' || e.key === 'T') toggleLang()
      else if (e.key === 'h' || e.key === 'H') harvestAll()
      else if (e.key === 'w' || e.key === 'W') waterAll()
      else if (e.key === 'q' || e.key === 'Q') plantAll(selected)
      else if (e.key === 'p' || e.key === 'P') setPaused(!getState().paused)
      else if (e.key === 'm' || e.key === 'M') setShowMarket((v) => !v)
      else if (e.key === 'n' || e.key === 'N') setShowChars((v) => !v)
      else if (e.key === 'k' || e.key === 'K') setShowKitchen((v) => !v)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, disguise])

  useEffect(() => {
    const flush = () => flushSave()
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', flush)
    return () => {
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [])

  const onSlotClick = useCallback(
    (i: number) => {
      const st = getState()
      const p = st.plots[i]
      if (!p) return
      if (!p.unlocked) {
        unlockPlot(i)
        return
      }
      if (!p.crop) {
        plant(i, selected)
        return
      }
      if (isReady(st, p, Date.now())) harvest(i)
      else water(i)
    },
    [selected],
  )

  const onReset = useCallback(() => {
    const zh = getState().lang === 'zh'
    if (window.confirm(zh ? '清空当前存档并重新开始？' : 'Wipe the save and start over?')) {
      resetGame()
    }
  }, [])

  if (disguise) return <BossScreen onExit={toggleDisguise} />

  return (
    <div className="app" data-season={s.season}>
      <Hud
        s={s}
        disguise={disguise}
        onToggleDisguise={toggleDisguise}
        onTogglePause={() => setPaused(!s.paused)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenMarket={() => setShowMarket(true)}
        onOpenChars={() => setShowChars(true)}
        onOpenKitchen={() => setShowKitchen(true)}
        onReset={onReset}
      />
      <div className="main">
        <SeedList s={s} selected={selected} onSelect={setSelected} />
        <Farm
          s={s}
          now={now}
          selected={selected}
          onSlotClick={onSlotClick}
          onHarvestAll={harvestAll}
          onPlantAll={() => plantAll(selected)}
          onWaterAll={waterAll}
        />
        <SidePanel
          s={s}
          now={now}
          onBuy={buyUpgrade}
          onBuyFacility={buyFacility}
          onOpenMarket={() => setShowMarket(true)}
        />
      </div>
      <Console lines={lines} zh={s.lang === 'zh'} />
      <Ambience s={s} />
      {showMarket && <MarketModal s={s} now={now} onClose={() => setShowMarket(false)} />}
      {showChars && <CharsModal s={s} now={now} onClose={() => setShowChars(false)} />}
      {showKitchen && <KitchenModal s={s} now={now} onClose={() => setShowKitchen(false)} />}
      {showSettings && <SettingsModal s={s} onClose={() => setShowSettings(false)} />}
      <StudyOverlay s={s} now={now} />
    </div>
  )
}
