import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { active, computerName, computerTurn, defaultNames, lower, points, restore, result, start, startComputer, totals, upper, type Category, type Game } from './game'
import { Friend, Icon, Logo, Mark, Pips } from './Art'
import { Devices } from './Devices'
import { apply, type Action } from './match'
import { computerMove, playMove, type Move } from './strategy'
import UpdateNotice from './UpdateNotice'
import ThemePicker from './ThemePicker'

const duoKey = 'yatzy.duo.v1'
const computerKey = 'yatzy.duo.v2'

function readSave() {
  return localStorage.getItem(computerKey) ?? localStorage.getItem(duoKey)
}

type Session = { game: Game | null; notice: string; saved: string | null | undefined }

function save(game: Game, saved: Session['saved']): Session {
  try {
    if (saved !== undefined && readSave() !== saved) return load()
    const text = JSON.stringify(game)
    localStorage.setItem(game.computer ? computerKey : duoKey, text)
    if (!game.computer) localStorage.removeItem(computerKey)
    return { game, notice: '', saved: text }
  } catch (error) {
    console.warn('Kunne ikke lagre', error)
    return { game, notice: 'Spillet lagres ikke på denne enheten.', saved }
  }
}

function load(): Session {
  let text: Session['saved']
  try {
    text = readSave()
    if (text === null) return { game: null, notice: '', saved: null }
    const previous = JSON.parse(text)
    const game = restore(previous)
    if (!game) throw Error('Ugyldig spill')
    if (previous.roll === null && game.roll) return save(game, text)
    return { game, notice: '', saved: text }
  } catch (error) {
    console.warn('Kunne ikke åpne lagret spill', error)
    return { game: null, notice: 'Kunne ikke åpne lagret spill.', saved: text }
  }
}

const initialState = load()

function Setup({ game, notice, begin, cancel, devices }: {
  game: Game | null; notice: string; begin: (game: Game) => void; cancel: () => void; devices: () => void
}) {
  const [computer, setComputer] = useState(!!game?.computer)
  return <main className="setup">
    <Logo/>
    <ThemePicker/>
    <form onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const name = String(fields.get('player0'))
      begin(computer ? startComputer(name) : start([name, String(fields.get('player1'))]))
    }}>
      <h2>Hvem spiller?</h2>
      <div className="modes" role="group" aria-label="Spillemodus">
        <button type="button" aria-pressed={!computer} onClick={() => setComputer(false)}>To spillere</button>
        <button type="button" aria-pressed={computer} onClick={() => setComputer(true)}>Mot datamaskinen</button>
        <button type="button" className="devices-button" onClick={devices}><span aria-hidden="true">↔ </span>To enheter</button>
      </div>
      {defaultNames.map((label, i) => <label key={label} hidden={i === 1 && computer} className={i === 0 ? 'pink' : 'mint'}>
        <Friend player={i}/>
        <span>{computer && i === 0 ? 'Ditt navn' : label}</span>
        <input name={`player${i}`} type="text" autoComplete="off" maxLength={16}
          placeholder="Skriv navn" defaultValue={i === 1 && game?.computer ? '' : game?.names[i] ?? ''}/>
      </label>)}
      {computer && <div className="opponent mint">
        <Friend player={1} computer/>
        <strong>{computerName} <small>Vanskelig</small></strong>
        <span>Du får første kast!</span>
      </div>}
      {notice && <p role="alert">{notice}</p>}
      {game && result(game) === null && <p>Et nytt spill erstatter det du spiller nå.</p>}
      <button className="action" type="submit"><Icon name="roll"/>Start spill</button>
      {game && <button className="cancel" type="button" onClick={cancel}>Tilbake til spillet</button>}
    </form>
  </main>
}

function Dialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} aria-labelledby="title" onCancel={close}>
    <button className="round close" onClick={close} aria-label="Lukk"><Icon name="close"/></button>
    <h2 id="title">{title}</h2>
    {children}
  </dialog>
}

function Rules({ computer }: { computer?: boolean }) {
  return <>
    {computer && <p>Du starter. Pip spiller automatisk med de samme reglene og terningene som deg. Fargen viser hvilke terninger Pip beholder.</p>}
    <p>Første kast skjer automatisk hver tur. Trykk på terningene du vil beholde. Trykk igjen for å slippe dem.</p>
    <p>Velg poeng i din kolonne med én gang, eller kast igjen opptil to ganger. Du kan også velge 0. Så er det den andres tur.</p>
    <dl>
      <dt>Enere til Seksere</dt><dd>Legg sammen terningene med samme tall som raden. Minst 63 i sum gir 50 i bonus.</dd>
      <dt>Bonus</dt><dd>Det lyse tallet viser hvor mye du ligger over eller under tre av hver på radene du har fylt ut. Fire seksere gir +6. Det er ikke ekstra poeng. Ved 63 byttes tallet ut med bonusen.</dd>
      <dt>1 par, 3 like og 4 like</dt><dd>Tell bare de like terningene. Det høyeste paret teller.</dd>
      <dt>2 par</dt><dd>To ulike par. Med tre seksere og to femmere får du 22 poeng her.</dd>
      <dt>Liten og stor straight</dt><dd>1–5 gir 15 poeng. 2–6 gir 20.</dd>
      <dt>Hus</dt><dd>Tre like og et annet par. Tell alle fem. Tre seksere og to femmere gir 28 poeng.</dd>
      <dt>Sjanse</dt><dd>Legg sammen alle fem terningene.</dd>
      <dt>Yatzy</dt><dd>Fem like gir 50 poeng!</dd>
    </dl>
    <p>Etter 15 runder vinner den med flest poeng.</p>
  </>
}

function Scorecard({ game, choose, selected, locked }: { game: Game; choose: (category: Category) => void; selected?: Category; locked: boolean }) {
  const current = result(game) === null ? active(game) : null
  const sums = game.cards.map(totals)
  const round = Math.min(15, Object.keys(game.cards[1]).length + 1)

  function row(category: Category, face?: number) {
    return <tr key={category}>
      <th scope="row"><Mark label={category} face={face}/>{category}</th>
      {game.cards.map((card, player) => {
        const hand = card[category]
        if (hand) return <td key={player} className="ink">{points(category, hand)}</td>
        if (current !== player || !game.roll) return <td key={player}><span className="blank"/></td>
        const value = points(category, game.roll.dice)
        return <td key={player}>
          <button className={selected === category ? 'picked' : value ? 'offer' : 'zero'}
            disabled={locked} onClick={() => choose(category)}
            aria-label={`${category}, ${value} poeng, ${game.names[player]}`}>
            <span>{value}</span>
          </button>
        </td>
      })}
    </tr>
  }

  function summary(label: 'Sum' | 'Bonus' | 'Totalsum', field: 'sum' | 'bonus' | 'total') {
    return <tr className={`summary ${field}`}>
      <th scope="row"><Mark label={label}/>{field === 'sum' ? 'Sum (63)' : label}</th>
      {sums.map((values, i) => {
        const pace = values.pace
        return <td key={i}>
          {field === 'bonus' && pace !== null
            ? <span className="pace" title="Forskjell fra tre av hver på utfylte rader">{pace > 0 ? '+' : ''}{pace}</span>
            : values[field]}
        </td>
      })}
    </tr>
  }

  return <section className="sheet">
    <div className="rings" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i}/>)}</div>
    <table aria-label="Poengskjema">
      <colgroup><col/><col/><col/></colgroup>
      <thead><tr>
        <th scope="col"><Icon name="flag"/>Runde <b>{round}/15</b></th>
        {game.names.map((name, i) => <th scope="col" key={i} aria-current={i === current}>
          <span><Friend player={i} computer={game.computer}/><bdi title={name}>{name}</bdi></span>
        </th>)}
      </tr></thead>
      <tbody>
        {upper.map((category, i) => row(category, i + 1))}
        {summary('Sum', 'sum')}
        {summary('Bonus', 'bonus')}
        {lower.map(category => row(category))}
        {summary('Totalsum', 'total')}
      </tbody>
    </table>
  </section>
}

type Modal = 'help' | 'leave' | { zero: Category; game: Game }

function useComputer(game: Game, paused: boolean, play?: (next: Game) => void) {
  const [preview, setPreview] = useState<{ game: Game; move: Move }>()
  const execute = useEffectEvent((source: Game, move: Move) => {
    if (source === game && !paused && !document.hidden && document.hasFocus()) play?.(playMove(source, move))
  })

  useEffect(() => {
    if (paused || !computerTurn(game)) return
    let timer: number
    const schedule = () => {
      window.clearTimeout(timer)
      if (document.hidden || !document.hasFocus()) return
      timer = window.setTimeout(() => {
        const move = computerMove(game)
        if (!move) return
        setPreview({ game, move })
        timer = window.setTimeout(() => execute(game, move), 'score' in move ? 1050 : 650)
      }, 460)
    }
    schedule()
    window.addEventListener('focus', schedule)
    window.addEventListener('blur', schedule)
    document.addEventListener('visibilitychange', schedule)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focus', schedule)
      window.removeEventListener('blur', schedule)
      document.removeEventListener('visibilitychange', schedule)
    }
  }, [game, paused])
  return preview?.game === game ? preview.move : undefined
}

export default function App() {
  const [{ game, notice, saved }, setState] = useState(initialState)
  const [screen, setScreen] = useState<'local' | 'setup' | 'devices'>('local')
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== duoKey && event.key !== computerKey && event.key !== null) return
      setState(load())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function play(next: Game) {
    setState(save(next, saved))
    setScreen('local')
  }

  const setup = () => setScreen('setup')
  return <>
    {import.meta.env.PROD && <UpdateNotice unsaved={!!game && !!notice}/>}
    {screen === 'devices' ? <Devices back={setup}>{props => <Board {...props}/>}</Devices>
      : !game || screen === 'setup'
        ? <Setup game={game} notice={notice} begin={play} cancel={() => setScreen('local')} devices={() => setScreen('devices')}/>
        : <Board game={game} notice={notice} act={action => play(apply(game, action))} leave={setup} play={play}/>}
  </>
}

function Board({ game, act, leave, seat, pending, notice, play }: {
  game: Game; act: (action: Action) => void; leave: () => void; seat?: 0 | 1
  pending?: boolean; notice?: string; play?: (next: Game) => void
}) {
  const [modal, setModal] = useState<Modal | null>(null)
  const move = useComputer(game, modal === 'help', play)
  const turn = game.roll
  const count = turn?.count ?? 0
  const winner = result(game)
  const done = winner !== null
  const player = typeof winner === 'number' ? winner : active(game)
  const allHeld = turn?.held.every(Boolean)
  const mustScore = count === 3 || allHeld
  const name = game.names[player]
  const automatic = computerTurn(game)
  const remote = seat !== undefined
  const waiting = remote && player !== seat
  const locked = automatic || waiting || !!pending
  const selected = move && 'score' in move ? move.score : undefined
  const planned = move && 'held' in move ? move.held : undefined
  const kept = planned?.filter(Boolean).length
  const hint = done ? `${totals(game.cards[0]).total} – ${totals(game.cards[1]).total} poeng`
    : pending ? 'Sender trekk …'
    : waiting ? 'Vent på tur'
    : selected && turn ? `${selected}: ${points(selected, turn.dice)}`
    : planned ? kept ? `Holder ${kept} av 5` : 'Kaster alle på nytt'
    : automatic ? 'Tenker …'
    : mustScore ? 'Velg poeng i skjemaet.' : 'Hold eller velg poeng.'

  const choose = (category: Category) => {
    if (turn && points(category, turn.dice) === 0) setModal({ zero: category, game })
    else act({ type: 'score', category })
  }

  return <main className={player === 0 ? 'pink' : 'mint'}>
    <header>
      <Logo/>
      <div className="message" role="status">
        <Friend player={player} computer={game.computer}/>
        <div>
          <strong>{winner === 'draw' ? 'Uavgjort!' : <>
            <bdi title={name}>{name}</bdi>{done ? ' vant!' : ' sin tur'}
          </>}</strong>
          <span>{hint}</span>
        </div>
      </div>
      <nav>
        <ThemePicker/>
        <button className="round" aria-label="Spilleregler" onClick={() => setModal('help')}><Icon name="help"/></button>
        <button className="round" aria-label={remote ? 'Koble fra' : 'Start på nytt'}
          onClick={() => remote ? setModal('leave') : leave()}><Icon name={remote ? 'close' : 'restart'}/></button>
      </nav>
    </header>
    {done && <div className="confetti" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) =>
        <i key={i} style={{ left: `${i * 37 % 100}%`, animationDelay: `${(i * 19 % 31) / 20}s` }}/>)}
    </div>}
    {notice && <p role="alert">{notice}</p>}
    <div className="board">
      <Scorecard game={game} choose={choose} selected={selected} locked={locked}/>
      <aside aria-label="Terninger">
        <div className="counter" aria-live="polite">{done ? 'Ferdig!' : `Kast ${count}/3`}
          <div aria-hidden="true">{[1, 2, 3].map(n => <i key={n} className={count >= n ? 'used' : ''}/>)}</div>
        </div>
        <div className="dice">
          {done && game.names.map((label, i) => <div className="standing" key={i}>
            <Friend player={i} computer={game.computer}/><bdi>{label}</bdi><strong>{totals(game.cards[i]).total}</strong>
          </div>)}
          {turn?.dice.map((face, i) => {
            const held = planned?.[i] ?? turn.held[i]
            return <button key={i} className="die" aria-pressed={held}
              aria-label={`Terning ${i + 1}, ${face}${held ? ', holdt' : ''}`}
              disabled={locked || count === 3} onClick={() => act({ type: 'hold', index: i })}>
              <span className="cube" key={held ? 'held' : `${player}-${count}`}><Pips face={face}/></span>
            </button>
          })}
        </div>
        <button className="action" disabled={!done && (locked || !!mustScore)} onClick={() => done ? leave() : act({ type: 'roll' })}>
          <Icon name={done ? 'restart' : 'roll'}/>
          {done ? (remote ? 'Nytt spill' : 'Spill igjen') : pending ? 'Sender' : waiting ? 'Venter' : automatic ? `${computerName} spiller` : mustScore ? 'Velg poeng' : 'Kast igjen'}
        </button>
      </aside>
    </div>
    {modal === 'help' && <Dialog title="Slik spiller dere" close={() => setModal(null)}><Rules computer={game.computer}/></Dialog>}
    {modal === 'leave' && <Dialog title="Koble fra?" close={() => setModal(null)}>
      <p>Spillet lagres på enheten som laget det. Bruk «Fortsett spill» der for å koble til igjen.</p>
      <button className="action" onClick={leave}>Koble fra</button>
      <button className="cancel" onClick={() => setModal(null)}>Avbryt</button>
    </Dialog>}
    {modal && typeof modal === 'object' && modal.game === game && !locked && <Dialog title={`Stryk ${modal.zero}?`} close={() => setModal(null)}>
      <p>Du får 0 poeng på denne raden.</p>
      <button className="action" onClick={() => { setModal(null); act({ type: 'score', category: modal.zero }) }}>Velg 0 poeng</button>
      <button className="cancel" onClick={() => setModal(null)}>Avbryt</button>
    </Dialog>}
  </main>
}
