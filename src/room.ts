import { active, result, start } from './game'
import { advance, parseMessage, readMatch, type Action, type Match, type Message } from './match'
import { createLink } from './pairing'

const hostKey = 'yatzy.host.v1'

export function savedHost() {
  try {
    const text = localStorage.getItem(hostKey)
    if (!text) return { text, match: null }
    const match = readMatch(JSON.parse(text))
    if (match) return { text, match }
  } catch {
    return { error: 'Kan ikke lese lagringen. Tillat lokal lagring for å være vert.' }
  }
  return { error: 'Det lagrede spillet kan ikke åpnes.' }
}

export type RoomView =
  | { phase: 'busy' | 'join' | 'connecting' }
  | { phase: 'offer' | 'answer'; code: string }
  | { phase: 'failed'; error: string; retry?: Options }
  | { phase: 'playing'; match: Match; pending: boolean }

export type Options = { seat: 0 | 1; name: string; resume: boolean; saved?: ReturnType<typeof savedHost> }

export function createRoom({ seat, name, resume, saved }: Options, update: (view: RoomView) => void) {
  const host = seat === 0
  let stored = saved
  let match: Match | null = null
  let pending = false
  let closed = false
  let deadline: number | undefined
  const link = createLink({
    open() {
      timeout(12000)
      if (!host) send({ hello: name })
    },
    message(data) {
      const message = parseMessage(data)
      if (!message) return fail('Ulike spillversjoner eller ugyldige data. Oppdater begge enhetene.')
      if (host && 'hello' in message && !match) {
        if (resume && !stored?.match) return fail('Fant ikke lagret spill.')
        publish(stored?.match && resume ? stored.match : {
          game: start([name, message.hello]), revision: 0,
        })
      } else if (host && 'action' in message && match) {
        publish(advance(match, 1, message.revision, message.action))
      } else if (!host && 'state' in message) {
        if (!match || message.state.revision >= match.revision) show(message.state)
      } else {
        fail('Uventet melding. Koble til på nytt.')
      }
    },
    failed: fail,
  })

  function close() {
    if (closed) return
    closed = true
    window.clearTimeout(deadline)
    link.close()
  }

  function fail(error: string) {
    if (closed) return
    close()
    if (!match || result(match.game) === null) {
      update({ phase: 'failed', error, retry: { seat, name, resume: resume || !!match, saved: stored } })
    }
  }

  function timeout(ms: number) {
    window.clearTimeout(deadline)
    deadline = window.setTimeout(() => fail('Ingen svar. Sjekk Wi-Fi og koble til på nytt.'), ms)
  }

  function send(message: Message) {
    link.send({ version: 1, ...message })
  }

  function show(next: Match) {
    window.clearTimeout(deadline)
    match = next
    pending = false
    update({ phase: 'playing', match, pending })
  }

  function publish(next: Match) {
    if (!stored || stored.error) return fail(stored?.error ?? 'Lagring er ikke tilgjengelig.')
    try {
      if (localStorage.getItem(hostKey) !== stored.text) return fail('Spillet er endret i en annen fane. Åpne det på nytt.')
      const text = JSON.stringify(next)
      localStorage.setItem(hostKey, text)
      stored = { text, match: next }
    } catch {
      return fail('Trekket ble ikke lagret. Sjekk ledig plass og koble til på nytt.')
    }
    show(next)
    send({ state: next })
  }

  async function begin() {
    if (!host) return update({ phase: 'join' })
    try {
      const code = await link.offer()
      if (!closed) update({ phase: 'offer', code })
    } catch {
      fail('Kan ikke lage invitasjon. Sjekk at Wi-Fi er på og bruk en oppdatert nettleser.')
    }
  }

  async function accept(code: string) {
    if (closed || match) return
    update({ phase: 'busy' })
    try {
      if (host) {
        await link.connect(code)
        if (!closed && !match) update({ phase: 'connecting' })
      } else {
        const reply = await link.answer(code)
        if (!closed && !match) {
          update({ phase: 'answer', code: reply })
          timeout(120000)
        }
      }
    } catch {
      fail('Koden virker ikke. Bruk en ny invitasjon og riktig svarkode.')
    }
  }

  function act(revision: number, action: Action) {
    if (closed || pending || !match || match.revision !== revision || active(match.game) !== seat) return
    if (host) return publish(advance(match, 0, revision, action))
    pending = true
    update({ phase: 'playing', match, pending })
    timeout(10000)
    send({ revision, action })
  }

  return { begin, accept, act, close, disconnect: () => fail('Koble til på nytt for å fortsette.') }
}
