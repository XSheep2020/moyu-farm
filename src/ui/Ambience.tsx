import { useMemo } from 'react'
import { gameNow, weatherOf, type GameState } from '../game/state'

const RAIN: Record<string, string> = { ganlin: 'light', lianyin: 'mid', honglao: 'heavy' }
const RAIN_COUNT: Record<string, number> = { light: 12, mid: 20, heavy: 32 }
const RAIN_DUR: Record<string, [number, number]> = {
  light: [1.5, 2.1],
  mid: [1.1, 1.6],
  heavy: [0.75, 1.1],
}
const SNOW: Record<string, string> = { ruixue: 'light', baoxue: 'heavy' }
const WIND: Record<string, string> = {
  chunfeng: 'light',
  liangfeng: 'light',
  fengshou: 'mid',
  taifeng: 'heavy',
  baoxue: 'mid',
}
const FROST = ['daochunhan', 'zaoshuang', 'hanchao']
const HEAT = ['kushu']

/** 天气特效只在天刚变的前 30s 演出，之后留干净的版面 */
const FX_MS = 30_000

const GUST_PATHS = [
  'M2 32 C 36 6, 70 40, 108 22 C 140 8, 168 34, 218 12',
  'M2 14 C 44 38, 84 4, 122 26 C 154 40, 186 10, 218 30',
]

interface Props {
  s: GameState
}

/** 全屏氛围层：四季飘落物 + 天气特效，纯装饰不挡点击 */
export default function Ambience({ s }: Props) {
  const w = weatherOf(s)
  const wid = w?.id
  const now = gameNow(s)
  const wAge = w ? now - (s.weather.until - w.durMs) : Number.POSITIVE_INFINITY
  const fxOn = wAge < FX_MS
  const rainLv = fxOn && wid ? RAIN[wid] : undefined
  const windLv = fxOn && wid ? WIND[wid] : undefined

  const parts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: -Math.random() * 18,
        dur: 10 + Math.random() * 9,
        size: 7 + Math.random() * 7,
        sway: Math.round(Math.random() * 80 - 40),
        spin: Math.round(Math.random() * 720 - 360),
      })),
    [],
  )
  const drops = useMemo(() => {
    if (!rainLv) return []
    const [lo, hi] = RAIN_DUR[rainLv]
    return Array.from({ length: RAIN_COUNT[rainLv] }, (_, i) => ({
      id: i,
      left: Math.random() * 104 - 2,
      delay: -Math.random() * 2.4,
      dur: lo + Math.random() * (hi - lo),
      len: 9 + Math.random() * 8,
      drift: Math.round(-30 - Math.random() * 50),
    }))
  }, [rainLv])
  const gusts = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: i,
        top: 6 + Math.random() * 88,
        delay: -Math.random() * 3,
        dur: 1.8 + Math.random() * 1.6,
        w: 150 + Math.random() * 160,
        path: GUST_PATHS[i % GUST_PATHS.length],
      })),
    [],
  )

  return (
    <div className="ambience" aria-hidden="true">
      {s.season === 1 ? (
        <div className={`fx-sun ${wid === 'dongyang' ? 'strong' : ''}`} />
      ) : (
        <div className={`fx-parts fx-parts-${s.season}`}>
          {parts.map((p) => (
            <span
              key={p.id}
              className="part"
              style={
                {
                  left: `${p.left}%`,
                  width: p.size,
                  height: p.size,
                  animationDelay: `${p.delay}s`,
                  animationDuration: `${p.dur}s`,
                  '--sway': `${p.sway}px`,
                  '--spin': `${p.spin}deg`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      {rainLv && (
        <div className={`fx-rain rain-${rainLv}`}>
          {drops.map((d) => (
            <i
              key={d.id}
              className="drop"
              style={
                {
                  left: `${d.left}%`,
                  height: d.len,
                  animationDelay: `${d.delay}s`,
                  animationDuration: `${d.dur}s`,
                  '--drift': `${d.drift}px`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
      {fxOn && wid && SNOW[wid] && <div className={`fx-snowfall snow-${SNOW[wid]}`} />}
      {windLv && (
        <div className={`fx-wind wind-${windLv}`}>
          {gusts.map((g) => (
            <i
              key={g.id}
              className="gust"
              style={{
                top: `${g.top}%`,
                width: g.w,
                animationDelay: `${g.delay}s`,
                animationDuration: `${g.dur}s`,
              }}
            >
              <svg viewBox="0 0 220 44" preserveAspectRatio="none" aria-hidden="true">
                <path d={g.path} />
              </svg>
            </i>
          ))}
        </div>
      )}
      {fxOn && wid && FROST.includes(wid) && <div className="fx-frost" />}
      {fxOn && wid && HEAT.includes(wid) && <div className="fx-heat" />}
    </div>
  )
}
