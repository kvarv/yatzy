import type { Category } from './game'

function Robot() {
  return <svg className="friend" viewBox="0 0 72 70" aria-hidden="true" stroke="#402452" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <path d="M36 17V8M14 55l-3 8m47-8 3 8" strokeWidth="6"/>
    <circle cx="36" cy="7" r="5" fill="#ff89ba"/>
    <rect className="ears" x="2" y="28" width="68" height="20" rx="5" fill="#ffdc4e"/>
    <rect x="8" y="15" width="56" height="46" rx="11" fill="#42bcac"/>
    <rect className="case" x="8" y="14" width="56" height="43" rx="11" fill="#8df6dc"/>
    <path d="M14 24Q14 19 21 19h9" fill="none" stroke="#fff"/>
    <rect className="screen" x="15" y="24" width="42" height="25" rx="7" fill="#4f396e"/>
    <path d="M26 32v6m20-6v6" stroke="#a2ffdb" strokeWidth="5"/>
    <path d="M32 39v2h8v-2" fill="none" stroke="#fff4ab" strokeWidth="2.5"/>
    <path d="M21 42h4m22 0h4" stroke="#ff9ebe"/>
    <path d="M22 53h8m4 0h3" strokeWidth="2"/>
    <path d="M51 17v4m-2-2h4" stroke="#fff" strokeWidth="2"/>
  </svg>
}

export function Friend({ player, computer }: { player: number; computer?: boolean }) {
  if (player === 1 && computer) return <Robot/>
  return (
    <svg className="friend" viewBox="0 0 72 70" aria-hidden="true" fill="none" stroke="#412257" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
      {player === 0 ? <>
        <path className="face" fill="#fffdf1" d="M7 34Q4 9 10 8Q14 6 26 18Q36 15 46 18Q58 6 62 8Q68 10 65 35C77 73-5 73 7 34Z"/>
        <path fill="#ff9cb9" stroke="none" d="M12 16L13 28L21 22ZM60 16L51 22L59 28Z"/>
        <path d="M8 39L2 37M8 45L2 47M64 39L70 37M64 45L70 47"/>
        <path className="star" fill="#ffda51" strokeWidth="2.2" d="M51 14L54 20L61 21L56 26L57 33L51 29L45 32L46 25L41 20L48 20Z"/>
      </> : <>
        <path className="face" fill="#fffdf5" d="M18 28C-1 3 21-10 30 24L41 24C50-10 71 2 54 28C77 54 52 65 36 65S-5 55 18 28Z"/>
        <path stroke="#ffa7c2" strokeWidth="5" d="M18 11L24 24M54 11L48 24"/>
        <path className="bow" fill="#68ebcd" strokeWidth="2.2" d="M38 24Q19 10 24 31L37 27Q53 37 51 19Z"/>
      </>}
      <g transform={`translate(0 ${player ? 6 : 0})`}>
        {[22, 50].map(x => <g key={x}>
          <ellipse className="eye" cx={x} cy="37" rx="3.1" ry="4.4" fill="#412257" stroke="none"/>
          <ellipse cx={x === 22 ? 17 : 55} cy="44" rx="5.5" ry="3" fill="#ffabc0" stroke="none"/>
        </g>)}
        <path strokeWidth="2.7" d="M30 43Q33 48 36 42Q39 48 42 43"/>
      </g>
    </svg>
  )
}

export function Logo() {
  return (
    <h1 aria-label="Yatzy">
      <svg viewBox="0 0 270 108" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <g id="letters" strokeWidth="4.5">
            <path fill="#ff79ae" d="M31 65L10 44Q2 33 13 27Q22 21 30 30L42 44L49 24Q54 13 66 19Q74 23 69 35L54 61L57 78Q58 89 47 91Q34 93 33 81Z"/>
            <path fill="#ffda54" fillRule="evenodd" d="M61 71L77 26Q82 14 96 16Q108 16 112 28L126 69Q130 82 117 84Q106 86 104 74L85 75Q82 89 68 86Q57 83 61 71ZM90 56L99 55L94 40Z"/>
            <path fill="#85efce" d="M126 35L116 36Q105 36 105 24Q105 13 116 13L158 12Q171 12 171 23Q172 34 159 35L150 35L151 69Q152 81 139 81Q126 81 126 69Z"/>
            <path fill="#c09aff" d="M173 40Q161 39 163 27Q164 18 175 18L211 21Q227 24 217 39L190 65L208 66Q219 68 217 79Q216 89 205 88L166 85Q149 83 158 68L186 41Z"/>
            <path fill="#ff82b3" d="M221 67L209 41Q204 30 215 26Q225 22 230 33L237 49L251 34Q260 26 266 36Q271 43 263 51L244 71L241 87Q238 99 226 96Q215 94 218 82Z"/>
          </g>
        </defs>
        <g stroke="#fff" style={{ strokeWidth: 14 }} className="outline">
          <use href="#letters" y="5"/><use href="#letters"/>
        </g>
        <use href="#letters" y="5" stroke="#462460" className="depth"/>
        <use href="#letters" stroke="#462460"/>
        <path d="M15 36Q16 31 21 32M85 29Q86 24 91 24M113 24Q113 20 119 20H127M172 30Q172 25 178 26L186 27M216 37Q216 33 220 33" stroke="#fff" strokeWidth="5" fill="none" opacity=".8"/>
      </svg>
    </h1>
  )
}

export function Icon({ name }: { name: 'restart' | 'help' | 'close' | 'roll' | 'flag' }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'restart' && <path d="M4 4v6h6M4 10a8.5 8.5 0 1 1 1 8"/>}
      {name === 'help' && <path strokeWidth="3" d="M7 8a5 4.7 0 1 1 8 3.3c-2 1.2-3 1.4-3 4M12 20v.1"/>}
      {name === 'close' && <path d="M6 6l12 12M18 6L6 18"/>}
      {name === 'flag' && <path fill="#ff86b6" d="M5 21V4q4-3 8 0t7 0v10q-4 3-8 0t-7 0"/>}
      {name === 'roll' && <g transform="rotate(15 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path strokeWidth="3.3" d="M8 8h.01M12 12h.01M16 16h.01"/></g>}
    </svg>
  )
}

const symbols = {
  '1 par': <path fill="#ff8db3" d="M12 21C-10 7 9-2 12 8C16-2 34 7 12 21Z"/>,
  '2 par': <><path fill="#ff8db3" d="M9 17C-7 7 6-1 9 6C13-1 25 7 9 17Z"/><path fill="#c8a3ff" d="M16 22C1 12 13 6 16 12C19 6 31 12 16 22Z"/></>,
  '3 like': <path fill="#84e9d5" d="M2 9L7 4H17L22 9L12 21ZM2 9H22M8 9L12 21L16 9L12 4Z"/>,
  '4 like': <path fill="#ffcf50" d="M3 6L8 11L12 4L16 11L21 6L19 19H5ZM5 16H19"/>,
  'Liten straight': <path fill="#98caff" d="M2 19V14H8V9H14V5H21V19Z"/>,
  'Stor straight': <path fill="#c598ff" d="M2 20V16H7V12H12V7H17V3H22V20Z"/>,
  Hus: <><path fill="#ffdf86" d="M5 10H19V21H5Z"/><path fill="#ff849d" d="M2 11L12 2L22 11H17L12 7L7 11Z"/><path d="M10 20V15H14V20"/></>,
  Sjanse: <path fill="#7be5b9" d="M12 12C-2 13 3-2 10 4C16-2 23 12 12 12C22 5 25 20 17 18C13 25 6 18 12 12C5 23-3 12 5 10M12 12Q9 18 4 21"/>,
  Yatzy: <path fill="#ffda48" d="M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z"/>,
  Bonus: <><path fill="#ff87b3" d="M4 11H20V21H4ZM3 7H21V12H3Z"/><path fill="#ffda54" d="M10 7H14V21H10ZM12 7C0 7 7-4 12 7C17-4 24 7 12 7Z"/></>,
  Totalsum: <><path fill="#ffdc54" d="M6 6H2Q2 14 9 13H15Q22 14 22 6H18M6 3H18Q18 16 12 16Q6 16 6 3ZM12 16V20M7 21H17"/></>,
  Sum: <path d="M18 5H6L13 12L6 19H18" strokeWidth="3"/>,
}

const pips = [[4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]]

export function Pips({ face }: { face: number }) {
  return <svg viewBox="0 0 36 36" aria-hidden="true" fill="currentColor">
    {pips[face - 1].map(i => <circle key={i} cx={8 + i % 3 * 10} cy={8 + Math.floor(i / 3) * 10} r={face === 1 ? 4.6 : 3.6}/>)}
  </svg>
}

export function Mark({ label, face }: { label: Category | keyof typeof symbols; face?: number }) {
  return face ? <span className="mini"><Pips face={face}/></span> :
    <svg className="mark" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {symbols[label as keyof typeof symbols]}
    </svg>
}
