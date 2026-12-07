import { useEffect, useRef } from 'react'

export interface LogLine {
  id: number
  ts: string
  text: string
  tone: 'dim' | 'ok' | 'warn' | 'err' | 'accent' | 'normal'
}

export function toneOf(text: string): LogLine['tone'] {
  if (text.startsWith('[ok]') || text.startsWith('[done]')) return 'ok'
  if (text.startsWith('[warn]')) return 'warn'
  if (text.startsWith('[err]') || text.startsWith('[alert]')) return 'err'
  if (text.startsWith('[start]')) return 'accent'
  if (text.startsWith('[poll]') || text.startsWith('[gc]') || text.startsWith('[tls]')) return 'dim'
  return 'normal'
}

export default function Console({ lines, zh }: { lines: LogLine[]; zh: boolean }) {
  const bodyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])

  return (
    <div className="console">
      <div className="col-head">
        <span>{zh ? '构建输出' : 'build output'}</span>
        <span className="faint">{zh ? 'tail -f · 生产集群-03' : 'tail -f · prod-cluster-03'}</span>
      </div>
      <div className="console-body" ref={bodyRef}>
        {lines.map((l) => (
          <div className="line" key={l.id}>
            <span className="ts">{l.ts}</span>
            <span className={l.tone === 'normal' ? undefined : l.tone}>{l.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
