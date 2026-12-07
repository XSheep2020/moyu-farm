import { SEASONS, weathersOfSeason } from '../game/data'
import { eventMult, setEventMult, setWeatherFreq, weatherDescOf, type GameState } from '../game/state'

interface Props {
  s: GameState
  onClose: () => void
}

/** 天气概率设置：全局频率 + 每个事件的权重倍率（0~200%） */
export default function SettingsModal({ s, onClose }: Props) {
  const zh = s.lang === 'zh'

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>{zh ? '设置 · 天气概率' : 'settings · weather odds'}</span>
          <button className="iconbtn" onClick={onClose}>
            {zh ? '关闭' : 'close'}
          </button>
        </div>
        <div className="modal-body">
          <div className="set-row">
            <div className="set-label">
              <span>{zh ? '天气触发频率' : 'weather trigger rate'}</span>
              <b>{Math.round(s.settings.freq * 100)}%</b>
            </div>
            <input
              type="range"
              min={0}
              max={200}
              step={10}
              value={Math.round(s.settings.freq * 100)}
              onChange={(e) => setWeatherFreq(Number(e.target.value) / 100)}
            />
            <div className="set-hint">
              {zh
                ? '每 45 秒掷一次骰，0% = 永远晴天，200% = 事件频率翻倍'
                : 'rolled every 45s · 0% = always clear · 200% = double rate'}
            </div>
          </div>

          {SEASONS.map((sn, si) => (
            <div className="set-season" key={sn.zh}>
              <div className="set-season-head">
                {sn.icon} {zh ? `${sn.zh}季` : sn.en}
              </div>
              {weathersOfSeason(si).map((w) => {
                const m = Math.round(eventMult(s, w.id) * 100)
                return (
                  <div className="set-row" key={w.id}>
                    <div className="set-label">
                      <span className={w.kind === 'good' ? 'ok' : 'err'}>
                        {w.kind === 'good' ? '☘' : '⚠'} {zh ? w.zh : w.en}
                      </span>
                      <b>{m}%</b>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      step={10}
                      value={m}
                      onChange={(e) => setEventMult(w.id, Number(e.target.value) / 100)}
                    />
                    <div className="set-hint">{weatherDescOf(s, w, zh)}</div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
