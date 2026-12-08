import { CROP_MAP, type CropId, plotCost } from '../game/data'
import { fmtDuration, fmtNum } from '../game/format'
import {
  isDry,
  isReady,
  priceOf,
  progressOf,
  remainingMsOf,
  unlockedCount,
  type GameState,
} from '../game/state'

interface Props {
  s: GameState
  now: number
  selected: CropId
  onSlotClick: (i: number) => void
  onHarvestAll: () => void
  onPlantAll: () => void
  onWaterAll: () => void
}

export default function Farm({ s, now, selected, onSlotClick, onHarvestAll, onPlantAll, onWaterAll }: Props) {
  const zh = s.lang === 'zh'
  const readyCount = s.plots.filter((p) => p.unlocked && isReady(s, p, now)).length
  const dryCount = s.plots.filter((p) => p.unlocked && isDry(s, p, now)).length
  const freeCount = s.plots.filter((p) => p.unlocked && !p.crop).length
  const running = unlockedCount(s) - freeCount
  const nextCost = plotCost(unlockedCount(s))
  const sel = CROP_MAP[selected]
  const selName = zh ? sel.real : sel.job

  return (
    <div className="center">
      <div className="toolbar">
        <span className="muted">
          {zh ? '地块' : 'slots'} <b className="ok">{running}</b>/{unlockedCount(s)}{' '}
          {zh ? '生长中' : 'running'}
        </span>
        <span className="faint">·</span>
        <span className="muted">
          {zh ? '可收获' : 'ready'} <b className={readyCount ? 'ok' : undefined}>{readyCount}</b>
        </span>
        <div className="spacer" />
        <button className={`btn ${dryCount ? 'btn-water' : ''}`} onClick={onWaterAll} disabled={dryCount === 0}>
          {zh ? `浇水${dryCount ? ` (${dryCount})` : ''}` : `water${dryCount ? ` (${dryCount})` : ''}`}
        </button>
        <button className="btn" onClick={onPlantAll} disabled={freeCount === 0}>
          {zh ? `排队 ${freeCount} × ${selName}` : `queue ${freeCount} × ${selName}`}
        </button>
        <button className="btn btn-primary" onClick={onHarvestAll} disabled={readyCount === 0}>
          {zh ? `全部收获${readyCount ? ` (${readyCount})` : ''}` : `deploy all${readyCount ? ` (${readyCount})` : ''}`}
        </button>
      </div>

      <div className="grid">
        {s.plots.map((p, i) => {
          const id = zh ? `地块-${String(i).padStart(2, '0')}` : `slot-${String(i).padStart(2, '0')}`

          if (!p.unlocked) {
            return (
              <button key={i} className="slot locked" onClick={() => onSlotClick(i)}>
                <span className="slot-id">{id}</span>
                <span>{zh ? '开垦' : 'provision'}</span>
                <span className="slot-sub warn">
                  {fmtNum(nextCost)} {zh ? '金币' : 'credits'}
                </span>
              </button>
            )
          }

          if (!p.crop) {
            return (
              <button key={i} className="slot empty" onClick={() => onSlotClick(i)}>
                <span className="slot-id">{id}</span>
                <span className="slot-plant">{sel.icon} {zh ? '种植' : 'queue job'}</span>
                <span className="slot-sub">{selName}</span>
              </button>
            )
          }

          const crop = CROP_MAP[p.crop]
          const prog = progressOf(s, p, now)
          const ready = prog >= 1
          const dry = !ready && isDry(s, p, now)
          const remaining = remainingMsOf(s, p, now)

          return (
            <button
              key={i}
              className={`slot ${ready ? 'ready' : dry ? 'dry' : 'running'}`}
              style={
                ready
                  ? undefined
                  : {
                      background: `linear-gradient(180deg, hsl(${crop.hue} 45% 95%), hsl(${crop.hue} 38% 90%))`,
                      borderColor: dry ? 'var(--water)' : `hsl(${crop.hue} 35% 72%)`,
                    }
              }
              onClick={() => onSlotClick(i)}
            >
              <span
                className="badge"
                style={{ color: ready ? '#9a7b18' : dry ? 'var(--water)' : 'var(--accent)' }}
              >
                {ready ? (zh ? '完成' : 'SUCCESS') : dry ? (zh ? '缺水' : 'DRY') : zh ? '生长中' : 'RUNNING'}
              </span>
              {p.splashAt > 0 && now - p.splashAt < 1400 && (
                <span className="ripple" key={p.splashAt} />
              )}
              <span className="slot-id">{id}</span>
              <span className="slot-name">{crop.icon} {zh ? crop.real : crop.job}</span>
              <span className="slot-sub">
                {ready
                  ? zh
                    ? `市价 ${fmtNum(priceOf(s, p.crop, now))} · 点击收获入库`
                    : `@${fmtNum(priceOf(s, p.crop, now))} · click to store`
                  : dry
                    ? zh
                      ? '停止生长 · 点击浇水'
                      : 'paused · click to water'
                    : `${Math.floor(prog * 100)}% · ${fmtDuration(remaining)} · ${
                        s.upgrades.sprinkler ? '🚿' : `💧${fmtDuration(p.wateredUntil - now)}`
                      }`}
              </span>
              <span className="bar">
                <i
                  style={{
                    width: `${prog * 100}%`,
                    background: ready ? 'var(--ok)' : `hsl(${crop.hue} 42% 46%)`,
                  }}
                />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
