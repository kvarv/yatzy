import { useEffect, useState } from 'react'

export default function UpdateNotice({ unsaved }: { unsaved: boolean }) {
  const [available, setAvailable] = useState<ServiceWorkerRegistration>()
  const [confirmLoss, setConfirmLoss] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const events = new AbortController()
    const { signal } = events
    let timer: number | undefined

    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then(registration => {
        if (signal.aborted) return

        function showUpdate() {
          if (navigator.serviceWorker.controller && registration.waiting) setAvailable(registration)
        }

        function watchInstall() {
          registration.installing?.addEventListener('statechange', showUpdate, { signal })
        }

        function check() {
          if (document.hidden || !navigator.onLine || registration.installing || registration.waiting) return
          registration.update().catch(error => console.warn('Kunne ikke se etter oppdateringer', error))
        }

        function onReturn() {
          if (!document.hidden) {
            showUpdate()
            check()
          }
        }

        registration.addEventListener('updatefound', watchInstall, { signal })
        watchInstall()
        showUpdate()
        window.addEventListener('focus', onReturn, { signal })
        window.addEventListener('online', onReturn, { signal })
        document.addEventListener('visibilitychange', onReturn, { signal })
        timer = window.setInterval(check, 5 * 60 * 1000)
      })
      .catch(error => console.warn('Kunne ikke registrere frakoblet spill', error))

    return () => {
      events.abort()
      window.clearInterval(timer)
    }
  }, [])

  if (!available) return null

  function update() {
    if (unsaved && !confirmLoss) {
      setConfirmLoss(true)
      return
    }
    const worker = available?.waiting
    if (!worker) return window.location.reload()
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    worker.postMessage({ type: 'SKIP_WAITING' })
  }

  return <section className="update" aria-label="Oppdatering">
    <strong role="status">{unsaved && confirmLoss ? 'Du mister ulagrede trekk hvis du oppdaterer.' : 'Ny versjon tilgjengelig'}</strong>
    <button onClick={() => { setAvailable(undefined); setConfirmLoss(false) }}>Senere</button>
    <button onClick={update}>{unsaved && confirmLoss ? 'Oppdater likevel' : 'Oppdater'}</button>
  </section>
}
