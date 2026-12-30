import { Link } from '@tanstack/react-router'

import { useLocalized, useT } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

const year = new Date().getFullYear()

export type FooterPage = { slug: string; titleEn: string; titleZh: string }

export default function Footer({ pages }: { pages: FooterPage[] }) {
  const t = useT()
  const localized = useLocalized()

  return (
    <footer className='border-line border-t'>
      <div className='page-wrap flex flex-col gap-6 py-12 text-sm md:flex-row md:items-center md:justify-between'>
        <p className='text-ink-soft m-0'>
          &copy; {year} {SITE_NAME}. {t('footer.rights')}
        </p>
        {pages.length > 0 && (
          <nav className='flex flex-wrap gap-x-6 gap-y-2'>
            {pages.map((item) => (
              <Link
                key={item.slug}
                to='/pages/$slug'
                params={{ slug: item.slug }}
                className='text-link text-ink-soft'
              >
                {localized({ en: item.titleEn, zh: item.titleZh })}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </footer>
  )
}
