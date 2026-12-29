import { useEffect, useSyncExternalStore } from 'react'

import { Button } from './ui/button'

type ThemeMode = 'light' | 'dark' | 'auto'

function readMode(): ThemeMode {
  const stored = window.localStorage.getItem('theme')
  return stored === 'light' || stored === 'dark' || stored === 'auto' ? stored : 'auto'
}

function subscribe(onChange: () => void) {
  window.addEventListener('theme-change', onChange)
  return () => {
    window.removeEventListener('theme-change', onChange)
  }
}

function writeMode(mode: ThemeMode) {
  window.localStorage.setItem('theme', mode)
  // localStorage has no same-tab change event, so notify subscribers ourselves
  window.dispatchEvent(new Event('theme-change'))
}

function applyThemeMode(mode: ThemeMode) {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const resolved = mode === 'auto' ? (prefersDark ? 'dark' : 'light') : mode

  document.documentElement.classList.remove('light', 'dark')
  document.documentElement.classList.add(resolved)

  if (mode === 'auto') {
    document.documentElement.removeAttribute('data-theme')
  } else {
    document.documentElement.setAttribute('data-theme', mode)
  }

  document.documentElement.style.colorScheme = resolved
}

export default function ThemeToggle() {
  const mode = useSyncExternalStore(subscribe, readMode, (): ThemeMode => 'auto')

  useEffect(() => {
    applyThemeMode(mode)

    if (mode !== 'auto') {
      return
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyThemeMode('auto')

    media.addEventListener('change', onChange)
    return () => {
      media.removeEventListener('change', onChange)
    }
  }, [mode])

  function toggleMode() {
    writeMode(mode === 'light' ? 'dark' : mode === 'dark' ? 'auto' : 'light')
  }

  const label =
    mode === 'auto'
      ? 'Theme mode: auto (system). Click to switch to light mode.'
      : `Theme mode: ${mode}. Click to switch mode.`

  return (
    <Button
      type='button'
      variant='outline'
      size='sm'
      onClick={toggleMode}
      aria-label={label}
      title={label}
      className='rounded-full border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 text-xs font-semibold text-[var(--sea-ink)] shadow-[0_8px_22px_rgba(30,90,72,0.08)] transition hover:-translate-y-0.5'
    >
      {mode === 'auto' ? 'Auto' : mode === 'dark' ? 'Dark' : 'Light'}
    </Button>
  )
}
