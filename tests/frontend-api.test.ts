import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiGet, apiPost } from '../src/lib/api'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('frontend api client', () => {
  it('parses a successful JSON GET response', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ memberships: [] }))

    const result = await apiGet<{ memberships: Array<unknown> }>(
      '/api/chama/memberships',
    )

    expect(result).toEqual({ memberships: [] })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/memberships')
    expect(init?.method).toBe('GET')
    expect(init?.credentials).toBe('same-origin')
    expect(new Headers(init?.headers).get('accept')).toBe('application/json')
  })

  it('serializes JSON request bodies for POST', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ chama: { id: 'c1' } }, 201))

    await apiPost('/api/chama/create', {
      name: 'Umoja',
      type: 'TABLE_BANKING',
    })

    const [, init] = fetchSpy.mock.calls[0]
    expect(init?.method).toBe('POST')
    expect(new Headers(init?.headers).get('content-type')).toBe(
      'application/json',
    )
    expect(JSON.parse(String(init?.body))).toEqual({
      name: 'Umoja',
      type: 'TABLE_BANKING',
    })
  })

  it('normalizes an { error } body with its HTTP status into ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'User is already a member of this chama' }, 409),
    )

    const error = await apiGet('/api/profile/invite').catch((err) => err)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: 'ApiError',
      status: 409,
      message: 'User is already a member of this chama',
    })
  })

  it('falls back to a useful message for non-JSON failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('upstream unavailable', {
        status: 503,
        statusText: 'Service Unavailable',
      }),
    )

    const error = await apiGet('/api/chama/memberships').catch((err) => err)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 503,
      message: 'upstream unavailable',
    })
  })

  it('returns undefined for an empty successful response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 204 }),
    )

    await expect(apiGet('/api/empty')).resolves.toBeUndefined()
  })

  it('wraps network failures in a status-0 ApiError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('Failed to fetch'),
    )

    const error = await apiGet('/api/chama/memberships').catch((err) => err)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 0,
      message: 'Network error. Please check your connection and try again.',
    })
  })
})
