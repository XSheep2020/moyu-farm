import { xpForLevel } from '../game/data'
import { fmtNum } from '../game/format'
import { invCount, toggleLang, type GameState } from '../game/state'

interface Props {
  s: GameState
  disguise: boolean
  onToggleDisguise: () => void
  onTogglePause: () => void
  onOpenSettings: () => void
  onOpenMarket: () => void
  onOpenChars: () => void
  onOpenKitchen: () => void
  onReset: () => void
}

export default function Hud({
  s,
  disguise,
  onToggleDisguise,
  onTogglePause,
  onOpenSettings,
  onOpenMarket,
  onOpenChars,
  onOpenKitchen,
  onReset,
}: Props) {
  const zh = s.lang === 'zh'
  const need = xpForLevel(s.level)
  const pct = Math.min(100, (s.xp / need) * 100)

  return (
    <div className="topbar">
      <div className="brand">
        <span className="dot" />
        <span>{zh ? '流水线监控' : 'Pipeline Monitor'}</span>
      </div>
      <span className="pill pill-live">{zh ? '生产集群-03 · 在线' : 'prod-cluster-03 · live'}</span>
      {s.paused && <span className="pill pill-paused">{zh ? '已暂停' : 'paused'}</span>}

      <div className="spacer" />

      <div className="stat-block">
        <span className="k">{zh ? '金币' : 'credits'}</span>
        <span className="v warn">{fmtNum(s.gold)}</span>
      </div>
      <div className="stat-block">
        <span className="k">{zh ? '等级' : 'lv'}</span>
        <span className="v">{s.level}</span>
        <span className="xpbar">
          <i style={{ width: `${pct}%` }} />
        </span>
      </div>
      <div className="stat-block">
        <span className="k">{zh ? '连击' : 'streak'}</span>
        <span className={`v ${s.streak > 0 ? 'ok' : undefined}`}>{s.streak}</span>
      </div>

      <button className="iconbtn" onClick={toggleLang} title={zh ? 'Switch to English' : '切换为中文'}>
        {zh ? '中' : 'EN'}
      </button>
      <button className="iconbtn" onClick={onOpenChars} title={zh ? '人脉与私人买主 (N)' : 'contacts & private buyers (N)'}>
        {zh ? '人脉' : 'contacts'}
      </button>
      <button className="iconbtn" onClick={onOpenKitchen} title={zh ? '厨房与菜谱 (K)' : 'kitchen & recipes (K)'}>
        {zh ? '厨房' : 'kitchen'}
      </button>
      <button className="iconbtn" onClick={onOpenMarket} title={zh ? '仓库与市集 (M)' : 'inventory & market (M)'}>
        {zh ? `仓库 ${invCount(s)}` : `inv ${invCount(s)}`}
      </button>
      <button className="iconbtn" onClick={onOpenSettings} title={zh ? '天气概率设置' : 'weather odds'}>
        {zh ? '设置' : 'settings'}
      </button>
      <button
        className={`iconbtn ${s.paused ? 'on-pause' : ''}`}
        onClick={onTogglePause}
        title={zh ? '暂停 / 继续 (P)' : 'pause / resume (P)'}
      >
        {s.paused ? (zh ? '▶ 继续' : '▶ resume') : zh ? '⏸ 暂停' : '⏸ pause'}
      </button>
      <button
        className={`iconbtn ${disguise ? 'on' : ''}`}
        onClick={onToggleDisguise}
        title="Ctrl+Shift+Space"
      >
        {disguise ? (zh ? '伪装中' : 'camo on') : zh ? '伪装' : 'camo'}
      </button>
      <button className="iconbtn" onClick={onReset} title={zh ? '清空存档' : 'wipe save'}>
        {zh ? '重置' : 'reset'}
      </button>
    </div>
  )
}
