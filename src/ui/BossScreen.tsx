import { useEffect, useRef, useState } from 'react'
import { ambientLine, buildLines } from '../game/fakelog'

interface Entry {
  id: number
  text: string
}

function classFor(t: string): string | undefined {
  if (t.startsWith('> ')) return 'b'
  if (t.startsWith('✓')) return 'g'
  if (/error|ERR!|failed/i.test(t)) return 'y'
  if (/^\d\d:\d\d:\d\d/.test(t)) return 'c'
  if (t.startsWith('vite v')) return 'b'
  return undefined
}

/** 老板键视图：一份永远在跑的 vite build --watch */
export default function BossScreen({ onExit }: { onExit: () => void }) {
  const [lines, setLines] = useState<Entry[]>([])
  const bodyRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(0)
  const timerRef = useRef(0)

  useEffect(() => {
    const push = (texts: string[]) => {
      const entries = texts.map((text) => ({ id: idRef.current++, text }))
      setLines((prev) => {
        const next = prev.concat(entries)
        return next.length > 400 ? next.slice(next.length - 400) : next
      })
    }

    const intro = buildLines('start')
    let i = 0

    const watch = () => {
      timerRef.current = window.setTimeout(() => {
        push(Math.random() < 0.45 ? buildLines('watch') : [ambientLine()])
        watch()
      }, 1800 + Math.random() * 5200)
    }

    const intro_step = () => {
      if (i >= intro.length) {
        watch()
        return
      }
      push([intro[i++]])
      timerRef.current = window.setTimeout(intro_step, 30 + Math.random() * 130)
    }

    intro_step()
    return () => window.clearTimeout(timerRef.current)
  }, [])

  useEffect(() => {
    const el = bodyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])

  return (
    <div className="boss">
      <div className="boss-body" ref={bodyRef}>
        {lines.map((l) => (
          <div key={l.id} className={classFor(l.text)}>
            {l.text || '\u00a0'}
          </div>
        ))}
        <span className="cursor" />
      </div>
      <div className="boss-hint">[process running — press Esc to terminate]</div>
    </div>
  )
}
