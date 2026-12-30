import { useEffect, useRef, useState, type ReactNode } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Friend, Logo } from './Art'
import { result, type Game } from './game'
import type { Action } from './match'
import { createRoom, savedHost, type Options, type RoomView } from './room'
import ThemePicker from './ThemePicker'

function Scanner({ accept, stop }: { accept: (code: string) => void; stop: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let stream: MediaStream | undefined
    let timer: number | undefined
    const player = video.current!
    function release() {
      active = false
      window.clearTimeout(timer)
      stream?.getTracks().forEach(track => track.stop())
      player.srcObject = null
    }
    function hide() {
      if (document.hidden) {
        release()
        stop()
      }
    }

    async function scan() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        })
        if (!active) return release()
        player.srcObject = stream
        await player.play()
        const { default: jsQR } = await import('jsqr')
        if (!active) return
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { willReadFrequently: true })
        if (!context) throw Error('Kameraet er ikke tilgjengelig.')
        function frame() {
          if (!active || !context) return
          const side = Math.min(player.videoWidth, player.videoHeight)
          if (side && player.readyState >= 2) {
            const size = Math.min(side, 900)
            canvas.width = canvas.height = size
            context.drawImage(player, (player.videoWidth - side) / 2, (player.videoHeight - side) / 2, side, side, 0, 0, size, size)
            const image = context.getImageData(0, 0, size, size)
            const read = jsQR(image.data, size, size, { inversionAttempts: 'dontInvert' })
            if (read) {
              release()
              accept(read.data)
              return
            }
          }
          timer = window.setTimeout(frame, 180)
        }
        frame()
      } catch {
        if (active) setError('Får ikke tilgang til kameraet. Tillat kamera eller lim inn koden.')
        release()
      }
    }

    document.addEventListener('visibilitychange', hide)
    void scan()
    return () => {
      document.removeEventListener('visibilitychange', hide)
      release()
    }
  }, [accept, stop])

  return <>
    {error ? <p role="alert">{error}</p> : <>
      <video ref={video} muted playsInline aria-label="Skann QR-kode"/>
      <p>Hold hele QR-koden midt i bildet.</p>
    </>}
    <button className="secondary" onClick={stop}>{error ? 'Lukk kamera' : 'Stopp kamera'}</button>
  </>
}

function ShareCode({ code }: { code: string }) {
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setStatus('Kopiert!')
    } catch {
      setStatus('Merk koden i feltet og kopier den selv.')
    }
  }
  return <>
    {code.length <= 2300
      ? <QRCodeSVG className="pair-code" value={code} marginSize={4} size={320} level="M" aria-label="QR-kode for spillet"/>
      : <p>Koden er for lang for QR. Kopier teksten i stedet.</p>}
    <details>
      <summary>Vis tekstkode</summary>
      <textarea readOnly aria-label="Din kode" value={code} onFocus={e => e.target.select()}/>
      <button className="secondary" onClick={copy}>Kopier kode</button>
      <p role="status">{status}</p>
    </details>
  </>
}

function ReceiveCode({ accept, host }: { accept: (code: string) => void; host: boolean }) {
  const [scanning, setScanning] = useState(false)
  const [text, setText] = useState('')
  if (scanning) return <Scanner accept={accept} stop={() => setScanning(false)}/>
  return <>
    <button className="action" onClick={() => setScanning(true)}>
      {host ? 'Skann svarkoden' : 'Skann invitasjonen'}
    </button>
    <details>
      <summary>Lim inn kode</summary>
      <textarea placeholder="Lim inn her" aria-label="Kode fra den andre" autoComplete="off" spellCheck={false}
        maxLength={16000} value={text} onChange={e => setText(e.target.value)}/>
      <button className="secondary" disabled={!text.trim()} onClick={() => accept(text)}>Bruk kode</button>
    </details>
  </>
}

export type PeerBoard = {
  game: Game
  seat: 0 | 1
  pending: boolean
  act: (action: Action) => void
  leave: () => void
}

export function Devices({ back, children }: { back: () => void; children: (board: PeerBoard) => ReactNode }) {
  const [name, setName] = useState('')
  const [view, setView] = useState<RoomView>()
  const [options, setOptions] = useState<Options>()
  const [replace, setReplace] = useState(false)
  const [changed, setChanged] = useState(false)
  const [room, setRoom] = useState<ReturnType<typeof createRoom>>()
  const [saved, setSaved] = useState(savedHost)

  function leave() {
    room?.close()
    setRoom(undefined)
    setView(undefined)
    setReplace(false)
    setChanged(false)
    setSaved(savedHost())
  }

  useEffect(() => {
    const close = () => room?.disconnect()
    window.addEventListener('pagehide', close)
    return () => {
      window.removeEventListener('pagehide', close)
      room?.close()
    }
  }, [room])

  function begin(seat: 0 | 1, resume = false, expected = saved) {
    room?.close()
    if (seat === 0 && savedHost().text !== expected.text) {
      leave()
      setChanged(true)
      return
    }
    const next = { seat, name, resume, saved: seat === 0 ? expected : undefined }
    setOptions(next)
    setView({ phase: 'busy' })
    try {
      const connection = createRoom(next, setView)
      setRoom(connection)
      void connection.begin()
    } catch {
      setView({ phase: 'failed', error: 'Denne nettleseren støtter ikke direkte spill. Prøv en oppdatert nettleser.' })
    }
  }

  if (view?.phase === 'playing' && options && room) {
    const { match, pending } = view
    return children({
      game: match.game, seat: options.seat, pending, leave,
      act: action => room.act(match.revision, action),
    })
  }

  const host = options?.seat === 0
  const accept = (code: string) => { void room?.accept(code) }
  return <main className="setup devices">
    <Logo/>
    <ThemePicker/>
    <section className="pair-panel">
      {!view && <>
        <h2>To enheter</h2>
        <p>Koble begge enhetene til samme Wi-Fi. Én lager spillet, den andre blir med.</p>
        {changed && <p role="alert">Spillet ble endret i en annen fane. Velg på nytt.</p>}
        {saved.match && <button className="resume" onClick={() => begin(0, true)}>
          {result(saved.match.game) === null ? 'Fortsett spill' : 'Del sluttresultat'}
          <span>{saved.match.game.names.join(' og ')}</span>
        </button>}
        <label className="pink"><Friend player={0}/><span>Ditt navn</span>
          <input maxLength={16} placeholder="Skriv navn" autoComplete="off" value={name} onChange={e => setName(e.target.value)}/>
        </label>
        {saved.error ? <p role="alert">{saved.error}</p> : <>
          {replace && <p>Det lagrede spillet for to enheter erstattes når dere kobles til.</p>}
          <button className="action" onClick={() => saved.match && !replace ? setReplace(true) : begin(0)}>
            {replace ? 'Lag nytt spill' : 'Lag spill'}
          </button>
        </>}
        <button className="secondary" onClick={() => begin(1)}>Bli med</button>
      </>}
      {view?.phase === 'busy' && <h2 role="status">Gjør klar …</h2>}
      {view?.phase === 'offer' && <>
        <h2>Din invitasjon</h2>
        <p>Den andre velger «Bli med» og skanner her. Skann deretter svarkoden.</p>
        <ShareCode code={view.code}/>
        <ReceiveCode accept={accept} host/>
      </>}
      {view?.phase === 'join' && <>
        <h2>Bli med</h2>
        <p>Skann QR-koden på enheten som laget spillet.</p>
        <ReceiveCode accept={accept} host={false}/>
      </>}
      {view?.phase === 'answer' && <>
        <h2>Din svarkode</h2>
        <p>Vis denne koden til den som laget spillet. Hold begge skjermene åpne.</p>
        <ShareCode code={view.code}/>
        <p role="status">Venter på den andre …</p>
      </>}
      {view?.phase === 'connecting' && <h2 role="status">Kobler til …</h2>}
      {view?.phase === 'failed' && <>
        <h2>Ikke tilkoblet</h2>
        <p role="alert">{view.error}</p>
        <p>Bruk samme Wi-Fi. Noen gjestenett blokkerer direkte kontakt.</p>
        <button className="action" onClick={() => begin(host ? 0 : 1, view.retry?.resume, view.retry?.saved)}>
          {host ? 'Ny invitasjon' : 'Prøv igjen'}
        </button>
      </>}
      {view && view.phase !== 'failed' && <small>Del bare koden med den du spiller med.</small>}
      <button className="cancel" onClick={view ? leave : back}>Tilbake</button>
    </section>
  </main>
}
