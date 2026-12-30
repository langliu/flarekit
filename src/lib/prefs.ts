import { createServerFn } from '@tanstack/react-start'

import { getServerPrefs } from '#/lib/prefs-server'

export const fetchPrefs = createServerFn({ method: 'GET' }).handler(() => getServerPrefs())
