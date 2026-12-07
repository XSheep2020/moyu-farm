import { CROP_MAP, SEASONS, cropsOfSeason, type CropId } from '../game/data'
import { fmtDuration, fmtNum } from '../game/format'
import { growMsOf, priceOf, seasonLeft, setAutoSeed, type GameState } from '../game/state'

interface Props {
  s: GameState
  selected: CropId
  onSelect: (id: CropId) => void
}

export default function SeedList({ s, selected, onSelect }: Props) {
  const zh = s.lang === 'zh'
  const season = SEASONS[s.season]
  const nextIdx = (s.season + 1) % 4
  const next = SEASONS[nextIdx]
  const crops = cropsOfSeason(s.season)
  const auto = s.autoSeed[s.season]

  return (
    <div className="col">
      <div className="col-head">
        <span>
          {season.icon} {zh ? `${season.zh}季作物` : `${season.en} crops`}
        </span>
        <span className="faint">{fmtDuration(seasonLeft(s, Date.now()))}</span>
      </div>
      {s.upgrades.autoseed && (
        <div className="autoseed">
          <span className="faint">
            {zh ? '自动播种' : 'auto-seed'}：
            {auto
              ? `${CROP_MAP[auto].icon} ${zh ? CROP_MAP[auto].real : CROP_MAP[auto].job}`
              : zh
                ? '未设置'
                : 'off'}
          </span>
          <button className="btn" onClick={() => setAutoSeed(auto === selected ? null : selected)}>
            {auto === selected
              ? zh
                ? '关闭'
                : 'off'
              : zh
                ? `设为 ${CROP_MAP[selected].real}`
                : `set ${CROP_MAP[selected].job}`}
          </button>
        </div>
      )}
      <div className="seeds">
        {crops.map((c) => {
          const locked = s.level < c.unlockLevel
          const affordable = s.gold >= c.cost
          return (
            <button
              key={c.id}
              className={`seed ${selected === c.id ? 'sel' : ''} ${locked ? 'locked' : ''}`}
              style={{ borderLeftColor: locked ? 'var(--border)' : `hsl(${c.hue} 48% 58%)` }}
              onClick={() => !locked && onSelect(c.id)}
              disabled={locked}
            >
              <span className="seed-icon">{c.icon}</span>
              <span className="name">{zh ? c.real : c.job}</span>
              <span className={`cost ${affordable || locked ? undefined : 'err'}`}>
                {locked ? (zh ? `${c.unlockLevel} 级` : `lv${c.unlockLevel}`) : fmtNum(c.cost)}
              </span>
              <span className="meta">
                <span>⏱ {fmtDuration(growMsOf(s, c.id))}</span>
                <span className="ok">≈{fmtNum(priceOf(s, c.id, Date.now()))}</span>
              </span>
            </button>
          )
        })}
      </div>
      <div className="season-next">
        {zh
          ? `下一季 ${next.icon}${next.zh}：${cropsOfSeason(nextIdx)
              .map((c) => c.icon)
              .join(' ')}`
          : `next ${next.en}: ${cropsOfSeason(nextIdx)
              .map((c) => c.icon)
              .join(' ')}`}
      </div>
    </div>
  )
}
