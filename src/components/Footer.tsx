import { Link } from '@tanstack/react-router'

import { useLocalized, useT } from '../lib/prefs-context'
import { SITE_NAME } from '../lib/site'

const year = new Date().getFullYear()

export type FooterPage = { slug: string; titleEn: string; titleZh: string }

export default function Footer({ pages }: { pages: FooterPage[] }) {
  const t = useT()
  const localized = useLocalized()

  return (
    <footer className='mt-20 border-t border-[var(--line)] px-4 pt-10 pb-14 text-center text-sm text-[var(--sea-ink-soft)]'>
      {pages.length > 0 && (
        <nav className='mb-4 flex flex-wrap justify-center gap-x-5 gap-y-2'>
          {pages.map((item) => (
            <Link
              key={item.slug}
              to='/pages/$slug'
              params={{ slug: item.slug }}
              className='underline-offset-4 hover:underline'
            >
              {localized({ en: item.titleEn, zh: item.titleZh })}
            </Link>
          ))}
        </nav>
      )}
      <p className='m-0'>
        &copy; {year} {SITE_NAME}. {t('footer.rights')}
      </p>
    </footer>
  )
}
