import { Fragment } from 'react'
import { CROPS, CROP_MAP, SEASONS, SUPPLIES, TREND_FLAVOR, type CropId } from '../game/data'
import { fmtNum } from '../game/format'
import {
  buySupply,
  invCount,
  priceOf,
  rewardOf,
  sell,
  sellAll,
  sellEverything,
  type GameState,
} from '../game/state'

interface Props {
  s: GameState
  now: number
  onClose: () => void
}

/** 市集：把仓库里的作物按实时市价卖掉。价格 = 基础价 × 当季行情 × 波动 */
export default function MarketModal({ s, now, onClose }: Props) {
  const zh = s.lang === 'zh'
  const season = SEASONS[s.season]
  const trend = s.market.trend
  const glut = s.market.glut
  const up = Math.round((s.market.trendMult - 1) * 100)
  const down = Math.round((1 - s.market.glutMult) * 100)

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>
            {zh ? `市集 · ${season.zh}季行情` : `market · ${season.en}`}
          </span>
          <button className="iconbtn" onClick={onClose}>
            {zh ? '关闭' : 'close'}
          </button>
        </div>

        <div className="market-banner">
          <div className="ok">
            {zh ? `↑ ${TREND_FLAVOR[trend]}，${CROP_MAP[trend].icon} ${CROP_MAP[trend].real} 收购价 +${up}%` : `↑ ${CROP_MAP[trend].icon} ${CROP_MAP[trend].job} is trending: +${up}%`}
          </div>
          <div className="err">
            {zh ? `↓ ${CROP_MAP[glut].icon} ${CROP_MAP[glut].real} 丰收滞销，收购价 -${down}%` : `↓ ${CROP_MAP[glut].icon} ${CROP_MAP[glut].job} oversupplied: -${down}%`}
          </div>
        </div>

        <div className="modal-body">
          <div className="supply-band">
            <div className="card-title">
              <span>{zh ? '物资采购 · 厨房用料' : 'supplies · kitchen stock'}</span>
            </div>
            {SUPPLIES.map((x) => (
              <div className="kv" key={x.id}>
                <span>
                  {x.icon} {zh ? x.zh : x.en} · {fmtNum(x.cost)} {zh ? '/ 件' : '/ ea'} ·{' '}
                  <span className={s.sup[x.id] ? undefined : 'faint'}>
                    {zh ? `库存 ${s.sup[x.id] ?? 0}` : `inv ${s.sup[x.id] ?? 0}`}
                  </span>
                </span>
                <span className="char-sellbtns">
                  <button className="btn" onClick={() => buySupply(x.id, 1)}>
                    {zh ? '买 1' : 'buy 1'}
                  </button>
                  <button className="btn" onClick={() => buySupply(x.id, 10)}>
                    {zh ? '买 10' : 'buy 10'}
                  </button>
                </span>
              </div>
            ))}
          </div>
          <table className="market-table">
            <thead>
              <tr>
                <th>{zh ? '作物' : 'crop'}</th>
                <th>{zh ? '库存' : 'inv'}</th>
                <th>{zh ? '市价' : 'price'}</th>
                <th>{zh ? '行情' : 'trend'}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {SEASONS.map((sn, si) => {
                const rows = CROPS.filter((c) => c.season === si)
                return (
                  <Fragment key={sn.zh}>
                    <tr className="mkt-season">
                      <td colSpan={5}>
                        {sn.icon} {zh ? `${sn.zh}季` : sn.en}
                        {si === s.season ? (
                          <span className="pill mkt-now">{zh ? '当季' : 'now'}</span>
                        ) : null}
                      </td>
                    </tr>
                    {rows.map((c) => {
                      const have = s.inv[c.id] ?? 0
                      const price = priceOf(s, c.id, now)
                      const ratio = price / rewardOf(s, c.id)
                      const wave = ratio >= 1.03 ? '↑' : ratio <= 0.97 ? '↓' : '·'
                      const waveCls = ratio >= 1.03 ? 'ok' : ratio <= 0.97 ? 'err' : 'faint'
                      return (
                        <tr
                          key={c.id}
                          className={
                            c.id === trend ? 'row-trend' : c.id === glut ? 'row-glut' : undefined
                          }
                        >
                          <td>
                            {c.icon} {zh ? c.real : c.job}
                          </td>
                          <td className={have ? undefined : 'faint'}>{have}</td>
                          <td>
                            {fmtNum(price)} <span className={waveCls}>{wave}</span>
                          </td>
                          <td className={c.id === trend ? 'ok' : c.id === glut ? 'err' : 'faint'}>
                            {c.id === trend ? `+${up}%` : c.id === glut ? `-${down}%` : '—'}
                          </td>
                          <td className="mkt-actions">
                            <button className="btn" disabled={have === 0} onClick={() => sell(c.id as CropId, 1)}>
                              {zh ? '卖 1' : 'sell 1'}
                            </button>
                            <button className="btn" disabled={have === 0} onClick={() => sellAll(c.id as CropId)}>
                              {zh ? '全卖' : 'all'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="modal-foot">
          <span className="faint">
            {zh ? `仓库共 ${invCount(s)} 件 · 价格随时波动，看准再出手` : `${invCount(s)} items stored · prices drift, time your sales`}
          </span>
          <button className="btn btn-primary" disabled={invCount(s) === 0} onClick={sellEverything}>
            {zh ? '全部清仓' : 'sell everything'}
          </button>
        </div>
      </div>
    </div>
  )
}
