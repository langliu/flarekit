import { useEffect, useSyncExternalStore } from 'react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { useT } from '#/lib/prefs-context'

type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'theme'

function readMode(): ThemeMode {
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return stored === 'dark' || stored === 'system' ? stored : 'light'
}

function subscribe(onChange: () => void) {
  window.addEventListener('theme-change', onChange)
  return () => {
    window.removeEventListener('theme-change', onChange)
  }
}

function writeMode(mode: ThemeMode) {
  window.localStorage.setItem(STORAGE_KEY, mode)
  // localStorage has no same-tab change event, so notify subscribers ourselves
  window.dispatchEvent(new Event('theme-change'))
}

export function initTheme() {
  const mode = readMode()
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode
  const root = document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(resolved)
  root.setAttribute('data-theme', resolved)
  root.style.colorScheme = resolved
}

export default function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, readMode, (): ThemeMode => 'light')
  const t = useT()

  useEffect(() => {
    initTheme()
    if (mode !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', initTheme)
    return () => media.removeEventListener('change', initTheme)
  }, [mode])

  const options = [
    { value: 'light', label: t('theme.light') },
    { value: 'dark', label: t('theme.dark') },
    { value: 'system', label: t('theme.system') },
  ]

  return (
    <Select
      items={options}
      value={mode}
      onValueChange={(value) => value && writeMode(value as ThemeMode)}
    >
      <SelectTrigger
        aria-label={t('theme.label')}
        title={t('theme.label')}
        size='sm'
        className='border-transparent bg-transparent'
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align='end'>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
