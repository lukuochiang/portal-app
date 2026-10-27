import { useCallback, useEffect, useRef, useState } from 'react'

export type CopyState = 'idle' | 'copied' | 'error'

/** 复制文本到剪贴板，并在非安全上下文下回退到 execCommand */
export function useCopy(resetAfter = 2400) {
  const [state, setState] = useState<CopyState>('idle')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = useCallback(
    async (text: string) => {
      let ok = false
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text)
          ok = true
        }
      } catch {
        ok = false
      }
      if (!ok) {
        try {
          const el = document.createElement('textarea')
          el.value = text
          el.setAttribute('readonly', '')
          el.style.position = 'fixed'
          el.style.opacity = '0'
          document.body.appendChild(el)
          el.select()
          ok = document.execCommand('copy')
          document.body.removeChild(el)
        } catch {
          ok = false
        }
      }
      setState(ok ? 'copied' : 'error')
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setState('idle'), resetAfter)
      return ok
    },
    [resetAfter],
  )

  return { copy, state }
}

/** 补全协议前缀，避免用户只填域名导致目标服务无法识别 */
export function normalizeUrl(input: string): string {
  const value = input.trim()
  if (!value) return ''
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value) ? value : `https://${value}`
}
