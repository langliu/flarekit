import { SITE_NAME } from '../lib/site'

const year = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className='mt-20 border-t border-[var(--line)] px-4 pt-10 pb-14 text-center text-sm text-[var(--sea-ink-soft)]'>
      <p className='m-0'>
        &copy; {year} {SITE_NAME}. All rights reserved.
      </p>
    </footer>
  )
}
