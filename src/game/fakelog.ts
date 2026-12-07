const MODULES = [
  'src/game/state.ts',
  'src/game/data.ts',
  'src/ui/Farm.tsx',
  'src/ui/Hud.tsx',
  'src/render/scheduler.ts',
  'src/render/pipeline.ts',
  'src/net/metrics.ts',
  'src/net/heartbeat.ts',
  'src/workers/harvest.ts',
  'src/workers/queue.ts',
  'vendor/react-dom.js',
  'vendor/scheduler.js',
]

const HASH = () => Math.random().toString(16).slice(2, 10)
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)]
const n = (min: number, max: number) => (min + Math.random() * (max - min)).toFixed(2)

/** 空转时也要有输出，界面才像真的在跑东西 */
export const AMBIENT_LINES: (() => string)[] = [
  () => `[poll] cluster heartbeat ok · ${n(8, 40)}ms · nodes 12/12`,
  () => `[queue] scheduler tick · pending ${Math.floor(Math.random() * 5)} · running ${Math.floor(Math.random() * 9)}`,
  () => `[cache] build cache hit ratio ${n(0.62, 0.97)} · keys ${Math.floor(Math.random() * 900 + 100)}`,
  () => `[gc] heap ${(Math.random() * 200 + 80).toFixed(1)}MB / 512MB · pause ${n(0.4, 4.2)}ms`,
  () => `[metric] p95 latency ${n(12, 180)}ms · err 0.0${Math.floor(Math.random() * 9)}%`,
  () => `[sync] git fetch origin --prune · ${HASH()}..${HASH()}`,
  () => `[audit] dependency scan clean · ${Math.floor(Math.random() * 400 + 120)} packages`,
  () => `[worker] job ${HASH()} dequeued · priority normal`,
  () => `[tls] cert valid for ${Math.floor(Math.random() * 60 + 20)} days`,
  () => `[log] compacted ${Math.floor(Math.random() * 40 + 5)} segments`,
]

export function buildLines(phase: 'start' | 'watch'): string[] {
  if (phase === 'start') {
    const mods = Math.floor(Math.random() * 90 + 180)
    return [
      '',
      '> pipeline-monitor@0.1.0 build',
      '> tsc --noEmit && vite build',
      '',
      `vite v6.0.3 building client environment for production...`,
      `transforming (${Math.floor(mods / 2)}) ${pick(MODULES)}`,
      `✓ ${mods} modules transformed.`,
      `rendering chunks...`,
      `computing gzip size...`,
      `dist/index.html                     0.46 kB │ gzip:   0.31 kB`,
      `dist/assets/index-${HASH()}.css      ${(Math.random() * 8 + 9).toFixed(2)} kB │ gzip:   3.42 kB`,
      `dist/assets/vendor-${HASH()}.js    ${(Math.random() * 40 + 140).toFixed(2)} kB │ gzip:  ${(Math.random() * 10 + 44).toFixed(2)} kB`,
      `dist/assets/index-${HASH()}.js      ${(Math.random() * 20 + 22).toFixed(2)} kB │ gzip:   ${(Math.random() * 3 + 6).toFixed(2)} kB`,
      `✓ built in ${(Math.random() * 3 + 1.4).toFixed(2)}s`,
      '',
    ]
  }
  const ms = (Math.random() * 900 + 120).toFixed(0)
  return [
    `${new Date().toLocaleTimeString('en-GB')} [vite] page reload ${pick(MODULES)}`,
    `${new Date().toLocaleTimeString('en-GB')} [vite] hmr update /${pick(MODULES)} (rebuild ${ms}ms)`,
  ]
}

export function ambientLine(): string {
  return pick(AMBIENT_LINES)()
}
