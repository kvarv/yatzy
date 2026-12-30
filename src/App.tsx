import { useEffect, useRef, useState, type ReactNode } from 'react'
import { active, hold, lower, points, restore, result, roll, score, start, totals, upper, type Category, type Game } from './game'
import { Friend, Icon, Logo, Mark, Pips } from './Art'

const key = 'yatzy.duo.v1'

function load() {
  try {
    const text = localStorage.getItem(key)
    if (text === null) return { game: start(), notice: '', saved: null }
    const game = restore(JSON.parse(text))
    if (!game) throw Error('Ugyldig spill')
    return { game, notice: '', saved: text }
  } catch (error) {
    console.warn('Kunne ikke åpne lagret spill', error)
    return { game: start(), notice: 'Kunne ikke åpne lagret spill. Et nytt spill er klart.', saved: undefined }
  }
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
    <p>Spill annenhver tur. Kast opptil tre ganger. Trykk på terningene du vil beholde. Trykk igjen for å slippe dem.</p>
    <p>Velg et poengfelt i din kolonne etter et kast. Du kan også velge 0. Så er det den andres tur.</p>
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
            aria-label={`${category}, ${value} poeng, spiller ${player + 1}`}>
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
        {game.cards.map((_, i) => <th scope="col" key={i} aria-current={i === current}>
          <span><Friend player={i}/>Spiller {i + 1}</span>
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

type Modal = 'help' | 'restart' | { zero: Category }

export default function App() {
  const [{ game, notice, saved }, setState] = useState(load)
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
  const turn = game.roll
  const count = turn?.count ?? 0
  const winner = result(game)
  const done = winner !== null
  const player = typeof winner === 'number' ? winner : active(game)
  const allHeld = turn?.held.every(Boolean)
  const mustScore = count === 3 || allHeld
  const title = winner === 'draw' ? 'Uavgjort!' : done ? `Spiller ${player + 1} vant!` : `Spiller ${player + 1} sin tur`
  const hint = done ? `${totals(game.cards[0]).total} – ${totals(game.cards[1]).total} poeng`
    : !turn ? 'Kast terningene!' : mustScore ? 'Velg poeng i skjemaet.' : 'Hold terninger eller velg poeng.'

  function play(next: Game) {
    try {
      if (saved !== undefined && localStorage.getItem(key) !== saved) {
        setState(load())
      } else {
        const text = JSON.stringify(next)
        localStorage.setItem(key, text)
        setState({ game: next, notice: '', saved: text })
      }
    } catch (error) {
      console.warn('Kunne ikke lagre', error)
      setState({ game: next, notice: 'Spillet lagres ikke på denne enheten.', saved })
    }
    setModal(null)
  }

  function choose(category: Category) {
    if (turn && points(category, turn.dice) === 0) setModal({ zero: category })
    else play(score(game, category))
  }

  return <main className={player === 0 ? 'pink' : 'mint'}>
    <header>
      <Logo/>
      <div className="message" role="status">
        <Friend player={player}/>
        <div><strong>{title}</strong><span>{hint}</span></div>
      </div>
      <nav>
        <button className="round" aria-label="Spilleregler" onClick={() => setModal('help')}><Icon name="help"/></button>
        <button className="round" aria-label="Start på nytt" onClick={() => setModal('restart')}><Icon name="restart"/></button>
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
          {(turn?.dice ?? [5, 2, 6, 3, 4]).map((face, i) => {
            const held = turn?.held[i] ?? false
            return <button key={i} className="die" aria-pressed={held}
              aria-label={`Terning ${i + 1}, ${turn ? face : 'ikke kastet'}${held ? ', holdt' : ''}`}
              disabled={!turn || count === 3} onClick={() => play(hold(game, i))}>
              <span className="cube" key={held ? 'held' : count}><Pips face={face}/></span>
              {held && <span className="badge"><Icon name="lock"/></span>}
            </button>
          })}
        </div>
        <button className="action" disabled={!!mustScore} onClick={() => play(done ? start() : roll(game))}>
          <Icon name={done ? 'restart' : 'roll'}/>
          {done ? 'Spill igjen' : mustScore ? 'Velg poeng' : turn ? 'Kast igjen' : 'Kast'}
        </button>
      </aside>
    </div>
    {modal === 'help' && <Dialog title="Slik spiller dere" close={() => setModal(null)}><Rules/></Dialog>}
    {modal === 'restart' && <Dialog title="Nytt spill?" close={() => setModal(null)}>
      <p>Begge poengkolonnene blir tømt.</p>
      <button className="action" onClick={() => play(start())}>Start på nytt</button>
      <button className="cancel" onClick={() => setModal(null)}>Avbryt</button>
    </Dialog>}
    {modal && typeof modal === 'object' && <Dialog title={`Stryk ${modal.zero}?`} close={() => setModal(null)}>
      <p>Du får 0 poeng på denne raden.</p>
      <button className="action" onClick={() => play(score(game, modal.zero))}>Velg 0 poeng</button>
      <button className="cancel" onClick={() => setModal(null)}>Avbryt</button>
    </Dialog>}
  </main>
}
