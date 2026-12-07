import {
  CROP_MAP,
  RECIPES,
  RECIPE_MAP,
  SUPPLIES,
  SUPPLY_MAP,
  type CropId,
  type SupplyId,
} from '../game/data'
import { fmtDuration, fmtNum } from '../game/format'
import { cook, dishPriceOf, sellDish, startLearn, type GameState } from '../game/state'

interface Props {
  s: GameState
  now: number
  onClose: () => void
}

/** 厨房：学菜谱 → 用作物+物资加工 → 按波动市价卖成品 */
export default function KitchenModal({ s, now, onClose }: Props) {
  const zh = s.lang === 'zh'

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{zh ? '厨房 · 加工' : 'kitchen · processing'}</span>
          <button className="iconbtn" onClick={onClose}>
            {zh ? '关闭' : 'close'}
          </button>
        </div>

        <div className="market-banner">
          <div>
            {zh ? '物资' : 'supplies'}：
            {SUPPLIES.map((x) => `${x.icon} ${zh ? x.zh : x.en} ${s.sup[x.id] ?? 0}`).join(' · ')}
            <span className="faint">
              {' '}
              {zh ? '（市集可补货）' : ' (restock at market)'}
            </span>
          </div>
          {s.learn && (
            <div className="warn">
              {zh
                ? `正在研习 ${RECIPE_MAP[s.learn.id].zh} · 剩 ${fmtDuration(s.learn.endsAt - now)}`
                : `studying ${RECIPE_MAP[s.learn.id].en} · ${fmtDuration(s.learn.endsAt - now)} left`}
            </div>
          )}
        </div>

        <div className="modal-body">
          {RECIPES.map((r) => {
            const learned = !!s.learned[r.id]
            const locked = s.level < r.unlockLevel
            const have = s.dishes[r.id] ?? 0
            const price = dishPriceOf(s, r.id, now)
            const canCook =
              learned &&
              !s.learn &&
              (Object.entries(r.inputs) as [CropId, number][]).every(
                ([c, n]) => (s.inv[c] ?? 0) >= n,
              ) &&
              (Object.entries(r.sup) as [SupplyId, number][]).every(
                ([c, n]) => (s.sup[c] ?? 0) >= n,
              )
            return (
              <div className="recipe" key={r.id}>
                <div className="recipe-head">
                  <span className="recipe-name">
                    {r.icon} {zh ? r.zh : r.job}
                  </span>
                  <span className="faint">
                    {zh ? `成品 ${have} · 市价 ${fmtNum(price)}` : `${have} stored · @${fmtNum(price)}`}
                  </span>
                </div>
                <div className="recipe-inputs">
                  {(Object.entries(r.inputs) as [CropId, number][]).map(([c, n]) => (
                    <span key={c}>
                      {CROP_MAP[c].icon} {zh ? CROP_MAP[c].real : CROP_MAP[c].job} ×{n}
                      <span className="faint">（{s.inv[c] ?? 0}）</span>
                    </span>
                  ))}
                  {(Object.entries(r.sup) as [SupplyId, number][]).map(([c, n]) => (
                    <span key={c}>
                      {SUPPLY_MAP[c].icon} {zh ? SUPPLY_MAP[c].zh : SUPPLY_MAP[c].en} ×{n}
                      <span className="faint">（{s.sup[c] ?? 0}）</span>
                    </span>
                  ))}
                </div>
                <div className="char-actions">
                  {learned ? (
                    <>
                      <button className="btn btn-primary" disabled={!canCook} onClick={() => cook(r.id)}>
                        {zh ? '做一份' : 'cook'}
                      </button>
                      <button className="btn" disabled={have === 0} onClick={() => sellDish(r.id, 1)}>
                        {zh ? '卖 1' : 'sell 1'}
                      </button>
                      <button className="btn" disabled={have === 0} onClick={() => sellDish(r.id, have)}>
                        {zh ? '全卖' : 'all'}
                      </button>
                    </>
                  ) : locked ? (
                    <span className="set-hint">
                      {zh ? `${r.unlockLevel} 级解锁研习` : `study unlocks at lv${r.unlockLevel}`}
                    </span>
                  ) : (
                    <button className="btn btn-primary" disabled={!!s.learn} onClick={() => startLearn(r.id)}>
                      {zh ? `研习 ${fmtDuration(r.learnMs)}` : `study ${fmtDuration(r.learnMs)}`}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/** 学习菜谱期间的全屏遮罩：锁住页面操作（暂停与伪装快捷键仍可用） */
export function StudyOverlay({ s, now }: { s: GameState; now: number }) {
  if (!s.learn) return null
  const zh = s.lang === 'zh'
  const rec = RECIPE_MAP[s.learn.id]
  const left = Math.max(0, s.learn.endsAt - now)
  const pct = Math.min(100, ((rec.learnMs - left) / rec.learnMs) * 100)
  return (
    <div className="study-mask">
      <div className="study-box">
        <div className="study-icon">📖</div>
        <div className="study-title">
          {zh ? `研习中 · ${rec.zh}` : `studying · ${rec.en}`}
        </div>
        <div className="study-hint">
          {zh ? '火候刀工都得盯着，先别操作页面' : 'eyes on the stove — hands off the page'}
        </div>
        <span className="bar">
          <i style={{ width: `${pct}%`, background: 'var(--warn)' }} />
        </span>
        <div className="study-left">{fmtDuration(left)}</div>
      </div>
    </div>
  )
}
