import { CROP_MAP, FACILITIES, FACILITY_MAX, SEASONS, UPGRADES, type FacilityId, type UpgradeId } from '../game/data'
import { fmtDuration, fmtNum } from '../game/format'
import {
  facilityLevel,
  invValue,
  questLabel,
  seasonLeft,
  weatherDescOf,
  weatherOf,
  type GameState,
} from '../game/state'

interface Props {
  s: GameState
  now: number
  onBuy: (id: UpgradeId) => void
  onBuyFacility: (id: FacilityId) => void
  onOpenMarket: () => void
}

export default function SidePanel({ s, now, onBuy, onBuyFacility, onOpenMarket }: Props) {
  const zh = s.lang === 'zh'
  const q = s.quest
  const qPct = Math.min(100, (q.progress / q.target) * 100)
  const qLeft = q.endsAt - now
  const mult = Math.min(2, 1 + s.streak * 0.15)

  const w = weatherOf(s)
  const season = SEASONS[s.season]

  const rows: [string, string, string?][] = [
    [zh ? '已交付' : 'jobs delivered', fmtNum(s.stats.harvested)],
    [zh ? '已种植' : 'jobs queued', fmtNum(s.stats.planted)],
    [zh ? '累计金币' : 'total credits', fmtNum(s.stats.earned)],
    [zh ? '换季枯萎' : 'withered', fmtNum(s.stats.withered), s.stats.withered ? 'warn' : undefined],
    [zh ? '天气损失' : 'weather loss', fmtNum(s.stats.drowned), s.stats.drowned ? 'err' : undefined],
    [zh ? '运行时长' : 'uptime', fmtDuration(now - s.startedAt)],
  ]

  return (
    <div className="col">
      <div className="col-head">
        <span>{zh ? '本日目标' : 'sprint board'}</span>
        <span className="faint">{zh ? `第 ${s.stats.daysCompleted + 1} 个工作日` : `iteration ${s.stats.daysCompleted + 1}`}</span>
      </div>

      <div className="card season-card">
        <div className="card-title">
          <span>{zh ? '季节 / 天气' : 'season / weather'}</span>
          <span className="faint">{fmtDuration(seasonLeft(s, now))}</span>
        </div>
        <div className="season-row">
          <span className="season-big">
            {season.icon} {zh ? `${season.zh}季` : season.en}
          </span>
          {w ? (
            <span className={`weather-pill ${w.kind}`}>
              {w.kind === 'good' ? '☘' : '⚠'} {zh ? w.zh : w.en} · {fmtDuration(s.weather.until - now)}
            </span>
          ) : (
            <span className="weather-pill clear">{zh ? '晴' : 'clear'}</span>
          )}
        </div>
        {w && <div className="udesc">{weatherDescOf(s, w, zh)}</div>}
      </div>

      <div className="card">
        <div className="card-title">
          <span>{zh ? '市集行情' : 'market'}</span>
          <button className="btn" onClick={onOpenMarket}>
            {zh ? '去市集' : 'open'}
          </button>
        </div>
        <div className="kv">
          <span className="ok">
            ↑ {zh ? CROP_MAP[s.market.trend].real : CROP_MAP[s.market.trend].job}
          </span>
          <b className="ok">+{Math.round((s.market.trendMult - 1) * 100)}%</b>
        </div>
        <div className="kv">
          <span className="err">
            ↓ {zh ? CROP_MAP[s.market.glut].real : CROP_MAP[s.market.glut].job}
          </span>
          <b className="err">-{Math.round((1 - s.market.glutMult) * 100)}%</b>
        </div>
        <div className="kv">
          <span>{zh ? '仓库估值' : 'inv value'}</span>
          <b>{fmtNum(invValue(s, now))}</b>
        </div>
      </div>

      <div className="card">
        <div className="card-title">
          <span>{zh ? '当前 KPI' : 'current KPI'}</span>
          <span className={qLeft < 120_000 ? 'warn' : 'faint'}>{fmtDuration(qLeft)}</span>
        </div>
        <div className="quest-text">{questLabel(s)}</div>
        <span className="bar">
          <i style={{ width: `${qPct}%`, background: qPct >= 100 ? 'var(--ok)' : 'var(--accent)' }} />
        </span>
        <div className="qrow" style={{ marginTop: 6 }}>
          <span>
            {fmtNum(q.progress)} / {fmtNum(q.target)}
          </span>
          <span className="warn">
            +{fmtNum(Math.round(q.reward * mult))} {zh ? '金币' : 'cr'}
          </span>
        </div>
        {s.streak > 0 && (
          <div className="qrow">
            <span className="faint">{zh ? `连续达成 ${s.streak} 次` : `streak ${s.streak}`}</span>
            <span className="ok">x{mult.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span>{zh ? '基建升级' : 'infra upgrades'}</span>
        </div>
        {UPGRADES.map((u) => {
          const owned = !!s.upgrades[u.id]
          const levelLocked = s.level < u.unlockLevel
          const depLocked = !!u.requires && !s.upgrades[u.requires]
          const afford = s.gold >= u.cost
          const nm = zh ? u.real : u.job
          const depNm = zh
            ? UPGRADES.find((x) => x.id === u.requires)?.real
            : UPGRADES.find((x) => x.id === u.requires)?.job
          return (
            <button
              key={u.id}
              className={`upgrade ${owned ? 'owned' : ''} ${!afford && !owned ? 'unaffordable' : ''}`}
              onClick={() => onBuy(u.id)}
              disabled={owned || levelLocked || depLocked}
            >
              <span className="uname">{nm}</span>
              <span className={`ucost ${owned ? 'ok' : ''}`}>
                {owned
                  ? zh
                    ? '已启用'
                    : 'enabled'
                  : levelLocked
                    ? zh
                      ? `${u.unlockLevel} 级`
                      : `lv${u.unlockLevel}`
                    : fmtNum(u.cost)}
              </span>
              <span className="udesc">
                {depLocked ? (zh ? `需要先启用 ${depNm}` : `requires ${depNm}`) : u.desc}
              </span>
            </button>
          )
        })}
      </div>

      <div className="card">
        <div className="card-title">
          <span>{zh ? '农场设施' : 'farm facilities'}</span>
          <span className="faint">{zh ? '减免灾害伤害' : 'hazard shield'}</span>
        </div>
        {FACILITIES.map((f) => {
          const lv = facilityLevel(s, f.id)
          const maxed = lv >= FACILITY_MAX
          const cost = maxed ? 0 : f.costs[lv]
          const locked = !maxed && s.level < f.unlockLevels[lv]
          const afford = s.gold >= cost
          const shield = lv * 20
          return (
            <button
              key={f.id}
              className={`upgrade ${maxed ? 'owned' : ''} ${!maxed && !locked && !afford ? 'unaffordable' : ''}`}
              onClick={() => onBuyFacility(f.id)}
              disabled={maxed || locked}
            >
              <span className="uname">
                {f.icon} {zh ? f.real : f.job}{' '}
                <span className="faint">
                  {'●'.repeat(lv)}
                  {'○'.repeat(FACILITY_MAX - lv)}
                </span>
              </span>
              <span className={`ucost ${maxed ? 'ok' : ''}`}>
                {maxed
                  ? zh
                    ? '满级'
                    : 'max'
                  : locked
                    ? zh
                      ? `${f.unlockLevels[lv]} 级`
                      : `lv${f.unlockLevels[lv]}`
                    : fmtNum(cost)}
              </span>
              <span className="udesc">
                {zh
                  ? `${f.descZh} · ${f.hazardZh}减免 ${shield}%${maxed ? '' : ` → ${shield + 20}%`}`
                  : `${f.descEn} · ${f.hazardEn} -${shield}%${maxed ? '' : ` → -${shield + 20}%`}`}
              </span>
            </button>
          )
        })}
      </div>

      <div className="card">
        <div className="card-title">
          <span>{zh ? '数据' : 'metrics'}</span>
        </div>
        {rows.map(([k, v, tone]) => (
          <div className="kv" key={k}>
            <span>{k}</span>
            <b className={tone}>{v}</b>
          </div>
        ))}
      </div>
    </div>
  )
}
