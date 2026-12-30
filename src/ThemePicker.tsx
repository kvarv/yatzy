import { useEffect, useLayoutEffect, useState } from 'react'
import './themes.css'

const key = 'yatzy.theme'
const root = document.documentElement

export default function ThemePicker() {
  const [theme, setTheme] = useState(root.dataset.theme ?? 'original')

  useLayoutEffect(() => {
    if (theme === 'original') delete root.dataset.theme
    else root.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(root).backgroundColor)
  }, [theme])

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key !== key && event.key !== null) return
      const value = event.newValue
      setTheme(value === 'latte' || value === 'mocha' ? value : 'original')
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  return <span className="round theme-picker" title="Velg tema">
    <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2.2" d="M12 2a10 10 0 1 0 0 20c4 0 1-4 2-6s8 1 8-5c0-5-5-9-10-9Z"/>
      <circle cx="7" cy="14" r="1.6"/><circle cx="8" cy="9" r="1.6"/>
      <circle cx="13" cy="7" r="1.6"/><circle cx="17" cy="10.5" r="1.6"/>
    </svg>
    <select aria-label="Tema" value={theme} onChange={event => {
      const value = event.target.value
      setTheme(value)
      try {
        localStorage.setItem(key, value)
      } catch {
        // The current page still works when browser storage is unavailable.
      }
    }}>
      <option value="original">Original</option>
      <option value="latte">Lys (Catppuccin Latte)</option>
      <option value="mocha">Mørk (Catppuccin Mocha)</option>
    </select>
  </span>
}
