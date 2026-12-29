import { createServerFn } from '@tanstack/react-start'

import { getServerPrefs } from './prefs-server'

export const fetchPrefs = createServerFn({ method: 'GET' }).handler(() => getServerPrefs())
