import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

import { parseActiveChamaId } from '#/lib/active-chama'

/** Read the active chama cookie for SSR so the initial render matches the cookie. */
export const getActiveChamaIdFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<string | null> => {
    return parseActiveChamaId(getRequestHeaders().get('cookie'))
  },
)
