/// <reference types="vite/client" />

interface PipelineBridge {
  onToggleDisguise: (cb: () => void) => () => void
  setTitle: (title: string) => void
  ping: (payload?: unknown) => void
}

declare global {
  interface Window {
    pipeline?: PipelineBridge
  }
}

export {}
