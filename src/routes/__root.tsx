import { TanStackDevtools } from '@tanstack/react-devtools'
import { HeadContent, Link, Scripts, createRootRoute } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import { CartProvider } from '../lib/cart-store'
import { fetchPrefs } from '../lib/prefs'
import { PrefsProvider, useT } from '../lib/prefs-context'
import { SITE_NAME } from '../lib/site'

import appCss from '../styles.css?url'

const THEME_INIT_SCRIPT = `(function(){try{var stored=window.localStorage.getItem('theme');var mode=(stored==='light'||stored==='dark'||stored==='auto')?stored:'auto';var prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches;var resolved=mode==='auto'?(prefersDark?'dark':'light'):mode;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}root.style.colorScheme=resolved;}catch(e){}})();`

export const Route = createRootRoute({
  loader: () => fetchPrefs(),
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: SITE_NAME,
      },
      {
        name: 'description',
        content:
          'Flarekit — a multi-currency online store with English and Chinese support, secure PayPal checkout, and a merchant admin.',
      },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:type', content: 'website' },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  // Bare document on purpose: each layout (_shop, account, admin) renders its own chrome.
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  const prefs = Route.useLoaderData()
  return (
    <html lang={prefs.locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className='font-sans [overflow-wrap:anywhere] antialiased selection:bg-[rgba(79,184,178,0.24)]'>
        <PrefsProvider value={prefs}>
          <CartProvider>{children}</CartProvider>
        </PrefsProvider>
        <TanStackDevtools
          config={{
            position: 'bottom-right',
          }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  const t = useT()
  return (
    <main className='page-wrap px-4 py-24 text-center'>
      <h1 className='m-0 text-2xl font-bold tracking-tight'>{t('notFound.title')}</h1>
      <p className='mt-2 text-[var(--sea-ink-soft)]'>
        <Link to='/' className='underline'>
          {t('notFound.back')}
        </Link>
      </p>
    </main>
  )
}
