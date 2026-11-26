import { useCallback, useEffect, useState } from 'react'
import { health } from './api.js'

const CHECK_WHEN_UP = 15000
const CHECK_WHEN_DOWN = 3000

export function useBackendStatus() {
  const [status, setStatus] = useState('checking')

  const check = useCallback(async () => {
    try {
      const data = await health()
      setStatus(data?.status === 'ok' ? 'up' : 'down')
    } catch {
      setStatus('down')
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let timer

    async function loop() {
      let next = CHECK_WHEN_DOWN
      try {
        const data = await health()
        if (cancelled) return
        const up = data?.status === 'ok'
        setStatus(up ? 'up' : 'down')
        next = up ? CHECK_WHEN_UP : CHECK_WHEN_DOWN
      } catch {
        if (cancelled) return
        setStatus('down')
      }
      timer = setTimeout(loop, next)
    }

    loop()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return { status, check }
}
