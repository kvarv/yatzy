import { useEffect, useRef, useState, type ReactNode } from 'react'
import { active, defaultNames, hold, lower, points, restore, result, roll, score, start, totals, upper, type Category, type Game, type Names } from './game'
import { Friend, Icon, Logo, Mark, Pips } from './Art'
import UpdateNotice from './UpdateNotice'

const key = 'yatzy.duo.v1'

type Session = { game: Game | null; notice: string; saved: string | null | undefined }

function save(game: Game, saved: Session['saved']): Session {
  try {
    if (saved !== undefined && localStorage.getItem(key) !== saved) return load()
    const text = JSON.stringify(game)
    localStorage.setItem(key, text)
    return { game, notice: '', saved: text }
  } catch (error) {
    console.warn('Kunne ikke lagre', error)
    return { game, notice: 'Spillet lagres ikke på denne enheten.', saved }
  }
}

function load(): Session {
  let text: Session['saved']
  try {
    text = localStorage.getItem(key)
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

function Setup({ game, notice, begin, cancel }: {
  game: Game | null; notice: string; begin: (names: Names) => void; cancel: () => void
}) {
  return <main className="setup">
    <Logo/>
    <form onSubmit={event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      begin([String(fields.get('player0')), String(fields.get('player1'))])
    }}>
      <h2>Hvem spiller?</h2>
      {defaultNames.map((label, i) => <label key={label} className={i === 0 ? 'pink' : 'mint'}>
        <Friend player={i}/>
        <span>{label}</span>
        <input name={`player${i}`} type="text" autoComplete="off" maxLength={16}
          placeholder="Skriv navn" defaultValue={game?.names[i] ?? ''}/>
      </label>)}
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

function Rules() {
  return <>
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

function Scorecard({ game, choose }: { game: Game; choose: (category: Category) => void }) {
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
          <button className={value ? 'offer' : 'zero'} onClick={() => choose(category)}
            aria-label={`${category}, ${value} poeng, ${game.names[player]}`}>
            <span>{value ? `+${value}` : '0'}</span>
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
          <span><Friend player={i}/><bdi title={name}>{name}</bdi></span>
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

type Modal = 'help' | 'setup' | { zero: Category }

export default function App() {
  const [{ game, notice, saved }, setState] = useState(initialState)
  const [modal, setModal] = useState<Modal | null>(null)
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      setState(load())
      setModal(null)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function play(next: Game) {
    setState(save(next, saved))
    setModal(null)
  }

  const update = import.meta.env.PROD && <UpdateNotice unsaved={!!game && !!notice}/>
  if (!game || modal === 'setup') {
    return <>{update}<Setup game={game} notice={notice} begin={names => play(start(names))} cancel={() => setModal(null)}/></>
  }

  const turn = game.roll
  const count = turn?.count ?? 0
  const winner = result(game)
  const done = winner !== null
  const player = typeof winner === 'number' ? winner : active(game)
  const allHeld = turn?.held.every(Boolean)
  const mustScore = count === 3 || allHeld
  const name = game.names[player]
  const hint = done ? `${totals(game.cards[0]).total} – ${totals(game.cards[1]).total} poeng`
    : mustScore ? 'Velg poeng i skjemaet.' : 'Hold eller velg poeng.'

  const choose = (category: Category) => {
    if (turn && points(category, turn.dice) === 0) setModal({ zero: category })
    else play(score(game, category))
  }

  return <>{update}<main className={player === 0 ? 'pink' : 'mint'}>
    <header>
      <Logo/>
      <div className="message" role="status">
        <Friend player={player}/>
        <div>
          <strong>{winner === 'draw' ? 'Uavgjort!' : <>
            <bdi title={name}>{name}</bdi>{done ? ' vant!' : ' sin tur'}
          </>}</strong>
          <span>{hint}</span>
        </div>
      </div>
      <nav>
        <button className="round" aria-label="Spilleregler" onClick={() => setModal('help')}><Icon name="help"/></button>
        <button className="round" aria-label="Start på nytt" onClick={() => setModal('setup')}><Icon name="restart"/></button>
      </nav>
    </header>
    {done && <div className="confetti" aria-hidden="true">
      {Array.from({ length: 48 }, (_, i) =>
        <i key={i} style={{ left: `${i * 37 % 100}%`, animationDelay: `${(i * 19 % 31) / 20}s` }}/>)}
    </div>}
    {notice && <p role="alert">{notice}</p>}
    <div className="board">
      <Scorecard game={game} choose={choose}/>
      <aside aria-label="Terninger">
        <div className="counter" aria-live="polite">{done ? 'Ferdig!' : `Kast ${count}/3`}
          <div aria-hidden="true">{[1, 2, 3].map(n => <i key={n} className={count >= n ? 'used' : ''}/>)}</div>
        </div>
        <div className="dice">
          {done && game.names.map((label, i) => <div className="standing" key={i}>
            <Friend player={i}/><bdi>{label}</bdi><strong>{totals(game.cards[i]).total}</strong>
          </div>)}
          {turn?.dice.map((face, i) => {
            const held = turn.held[i]
            return <button key={i} className="die" aria-pressed={held}
              aria-label={`Terning ${i + 1}, ${face}${held ? ', holdt' : ''}`}
              disabled={count === 3} onClick={() => play(hold(game, i))}>
              <span className="cube" key={held ? 'held' : `${player}-${count}`}><Pips face={face}/></span>
              {held && <span className="badge"><Icon name="lock"/></span>}
            </button>
          })}
        </div>
        <button className="action" disabled={!!mustScore} onClick={() => done ? setModal('setup') : play(roll(game))}>
          <Icon name={done ? 'restart' : 'roll'}/>
          {done ? 'Spill igjen' : mustScore ? 'Velg poeng' : 'Kast igjen'}
        </button>
      </aside>
    </div>
    {modal === 'help' && <Dialog title="Slik spiller dere" close={() => setModal(null)}><Rules/></Dialog>}
    {modal && typeof modal === 'object' && <Dialog title={`Stryk ${modal.zero}?`} close={() => setModal(null)}>
      <p>Du får 0 poeng på denne raden.</p>
      <button className="action" onClick={() => play(score(game, modal.zero))}>Velg 0 poeng</button>
      <button className="cancel" onClick={() => setModal(null)}>Avbryt</button>
    </Dialog>}
  </main></>
}
