import { Check, MonitorSmartphone } from 'lucide-react'
import { useState } from 'react'
import { getTheme, setTheme, THEMES } from '../theme'

export function ThemePicker() {
  const [chosen, choose] = useState(getTheme)
  const pick = (id: string) => {
    setTheme(id)
    choose(id)
  }
  return (
    <div className="themes" role="radiogroup" aria-label="Theme">
      {THEMES.map(({ id, name, preview: [ground, panel, accent] }) => (
        <button key={id} role="radio" aria-checked={chosen === id} onClick={() => pick(id)}>
          <span className="swatch" style={{ background: ground }}>
            <i style={{ background: panel }} />
            <i style={{ background: accent }} />
          </span>
          {name} {chosen === id && <Check />}
        </button>
      ))}
      <button className="system" role="radio" aria-checked={chosen === 'system'} onClick={() => pick('system')}>
        <MonitorSmartphone /> Match my device {chosen === 'system' && <Check />}
      </button>
    </div>
  )
}
