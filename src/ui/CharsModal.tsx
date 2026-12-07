import { useState } from 'react'
import { AFF_TIERS, CHARS, CHAR_MAP, CHAT_CD_MS, DEAL_AFF, tierOf, type CharId } from '../game/chars'
import { CROP_MAP } from '../game/data'
import { DIALOGS, type DialogChoice } from '../game/dialogs'
import { fmtDuration, fmtNum } from '../game/format'
import {
  affGainOf,
  answerScene,
  bondOf,
  giftChar,
  priceOf,
  premiumOf,
  quotaOf,
  sellTo,
  type GameState,
} from '../game/state'

interface Props {
  s: GameState
  now: number
  onClose: () => void
}

/** 人脉面板：聊天攒好感，好感换熟人价与收货额度 */
export default function CharsModal({ s, now, onClose }: Props) {
  const zh = s.lang === 'zh'
  const [sel, setSel] = useState<CharId>('zhou')
  const [sceneIdx, setSceneIdx] = useState<number | null>(null)
  const [outcome, setOutcome] = useState<{ ch: DialogChoice; gain: number } | null>(null)
  const c = CHAR_MAP[sel]
  const b = bondOf(s, sel)
  const tier = tierOf(b.aff)
  const cdLeft = CHAT_CD_MS - (now - b.lastChatAt)
  const canChat = cdLeft <= 0
  const quotaLeft = Math.max(0, quotaOf(b) - b.quotaUsed)
  const unlocked = b.aff >= DEAL_AFF

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{zh ? '人脉 · 私人买主' : 'contacts · private buyers'}</span>
          <button className="iconbtn" onClick={onClose}>
            {zh ? '关闭' : 'close'}
          </button>
        </div>
        <div className="chars-body">
          <div className="chars-list">
            {CHARS.map((x) => {
              const xb = bondOf(s, x.id)
              const xt = tierOf(xb.aff)
              return (
                <button
                  key={x.id}
                  className={`char-item ${sel === x.id ? 'sel' : ''}`}
                  onClick={() => {
                    setSel(x.id)
                    setSceneIdx(null)
                    setOutcome(null)
                  }}
                >
                  <span className="char-icon">{x.icon}</span>
                  <span className="char-meta">
                    <span className="char-name">{zh ? x.nameZh : x.nameEn}</span>
                    <span className="char-job">{zh ? x.jobZh : x.jobEn}</span>
                  </span>
                  <span className="char-aff">
                    <span className={xb.aff >= DEAL_AFF ? 'ok' : 'faint'}>
                      {zh ? AFF_TIERS[xt].zh : AFF_TIERS[xt].en}
                    </span>
                    <span className="xpbar">
                      <i style={{ width: `${xb.aff}%` }} />
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="chars-detail">
            <div className="char-greet">「{zh ? c.greetZh : c.greetEn}」</div>
            <div className="char-story">{zh ? c.storyZh[tier] : c.storyEn[tier]}</div>

            <div className="kv">
              <span>
                {zh ? `好感 · ${AFF_TIERS[tier].zh}` : `bond · ${AFF_TIERS[tier].en}`}
              </span>
              <b>{b.aff}/100</b>
            </div>
            <span className="bar">
              <i style={{ width: `${b.aff}%`, background: 'var(--accent)' }} />
            </span>
            {tier < AFF_TIERS.length - 1 && (
              <div className="set-hint">
                {zh
                  ? `升到「${AFF_TIERS[tier + 1].zh}」还需 ${AFF_TIERS[tier + 1].at - b.aff} 好感`
                  : `${AFF_TIERS[tier + 1].at - b.aff} more to "${AFF_TIERS[tier + 1].en}"`}
              </div>
            )}

            {sceneIdx === null ? (
              <div className="char-actions">
                <button
                  className="btn btn-primary"
                  disabled={!canChat}
                  onClick={() => {
                    const pool = DIALOGS[sel]
                      .map((_, i) => i)
                      .filter((i) => i !== b.lastScene)
                    setSceneIdx(pool[Math.floor(Math.random() * pool.length)])
                    setOutcome(null)
                  }}
                >
                  {zh
                    ? canChat
                      ? '约他聊聊'
                      : `冷却 ${fmtDuration(cdLeft)}`
                    : canChat
                      ? 'have a chat'
                      : `cd ${fmtDuration(cdLeft)}`}
                </button>
              </div>
            ) : outcome === null ? (
              <div className="dialog-box">
                <div className="char-story">
                  {zh ? DIALOGS[sel][sceneIdx].promptZh : DIALOGS[sel][sceneIdx].promptEn}
                </div>
                <div className="dialog-choices">
                  {DIALOGS[sel][sceneIdx].choices.map((ch, i) => (
                    <button
                      key={i}
                      className="dialog-choice"
                      onClick={() => {
                        const gain = affGainOf(bondOf(s, sel).aff, ch.aff)
                        answerScene(sel, sceneIdx, i)
                        setOutcome({ ch, gain })
                      }}
                    >
                      {zh ? ch.textZh : ch.textEn}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="dialog-box">
                <div className="dialog-reply">{zh ? outcome.ch.replyZh : outcome.ch.replyEn}</div>
                <div className="set-hint">
                  {zh
                    ? `好感 ${outcome.gain > 0 ? '+' : ''}${outcome.gain}`
                    : `bond ${outcome.gain > 0 ? '+' : ''}${outcome.gain}`}
                  {outcome.gain < outcome.ch.aff
                    ? zh
                      ? '（关系越深，提升越慢）'
                      : ' (deeper bonds grow slower)'
                    : ''}
                  {outcome.ch.effect?.gold
                    ? zh
                      ? ` · +${outcome.ch.effect.gold} 金币`
                      : ` · +${outcome.ch.effect.gold} gold`
                    : ''}
                  {outcome.ch.effect?.quota
                    ? zh
                      ? ` · 本季额度 +${outcome.ch.effect.quota}`
                      : ` · quota +${outcome.ch.effect.quota}`
                    : ''}
                </div>
                <button className="btn" onClick={() => setSceneIdx(null)}>
                  {zh ? '继续' : 'continue'}
                </button>
              </div>
            )}

            <div className="card-title" style={{ marginTop: 10 }}>
              <span>{zh ? '送礼 · 消耗库存换好感（越熟越慢）' : 'gift · uses stock for bond (diminishing)'}</span>
            </div>
            <div className="char-actions">
              {c.prefs.map((p) => (
                <button
                  key={p}
                  className="btn"
                  disabled={(s.inv[p] ?? 0) === 0}
                  onClick={() => giftChar(sel, p)}
                >
                  {CROP_MAP[p].icon} {zh ? CROP_MAP[p].real : CROP_MAP[p].job} ({s.inv[p] ?? 0})
                </button>
              ))}
            </div>

            <div className="card-title" style={{ marginTop: 10 }}>
              <span>
                {zh
                  ? `收货 · 熟人价 x${premiumOf(b).toFixed(2)} · 本季余 ${quotaLeft}`
                  : `buying · x${premiumOf(b).toFixed(2)} · ${quotaLeft} left this season`}
              </span>
            </div>
            {!unlocked ? (
              <div className="set-hint">
                {zh ? `好感达到 ${DEAL_AFF}（熟人）后才肯收货` : `unlocks at ${DEAL_AFF} bond (acquaintance)`}
              </div>
            ) : (
              c.prefs.map((p) => {
                const price = Math.max(1, Math.round(priceOf(s, p, now) * premiumOf(b)))
                const have = s.inv[p] ?? 0
                return (
                  <div className="kv" key={p}>
                    <span>
                      {CROP_MAP[p].icon} {zh ? CROP_MAP[p].real : CROP_MAP[p].job} ·{' '}
                      {fmtNum(price)}
                    </span>
                    <span className="char-sellbtns">
                      <button
                        className="btn"
                        disabled={have === 0 || quotaLeft === 0}
                        onClick={() => sellTo(sel, p, 1)}
                      >
                        {zh ? '卖 1' : 'sell 1'}
                      </button>
                      <button
                        className="btn"
                        disabled={have === 0 || quotaLeft === 0}
                        onClick={() => sellTo(sel, p, have)}
                      >
                        {zh ? '全卖' : 'all'}
                      </button>
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
