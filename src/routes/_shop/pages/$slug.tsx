import { createFileRoute, notFound } from '@tanstack/react-router'

import { fetchPublicPage } from '#/lib/pages'
import { useLocalized } from '#/lib/prefs-context'
import { SITE_NAME } from '#/lib/site'

export const Route = createFileRoute('/_shop/pages/$slug')({
  loader: async ({ params }) => {
    const page = await fetchPublicPage({ data: { slug: params.slug } })
    if (!page) throw notFound()
    return page
  },
  head: ({ loaderData }) => {
    const title = `${loaderData?.titleEn ?? 'Page'} · ${SITE_NAME}`
    const description = loaderData?.bodyEn.slice(0, 160)
    return {
      meta: [
        { title },
        ...(description
          ? [
              { name: 'description', content: description },
              { property: 'og:title', content: title },
              { property: 'og:description', content: description },
            ]
          : []),
      ],
    }
  },
  component: PublicPage,
})

function PublicPage() {
  const page = Route.useLoaderData()
  const localized = useLocalized()

  return (
    <article className='page-wrap max-w-2xl py-12'>
      <h1 className='page-title m-0'>{localized({ en: page.titleEn, zh: page.titleZh })}</h1>
      <p className='text-ink-soft mt-6 leading-7 whitespace-pre-line'>
        {localized({ en: page.bodyEn, zh: page.bodyZh })}
      </p>
    </article>
  )
}
