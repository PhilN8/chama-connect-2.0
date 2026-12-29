import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  listContributions,
  recordContribution,
  toContribution,
  toContributionsSearchParams,
  verifyContribution,
} from '../src/lib/chama-api'
import { recordContributionSchema } from '../src/lib/validation'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

const contributionDto = {
  id: 'c-1',
  chamaId: 'chama-1',
  userId: 'user-1',
  amount: 2500,
  paymentMethod: 'MPESA',
  status: 'PENDING',
  createdAt: '2026-01-02T03:04:05.000Z',
  updatedAt: '2026-01-02T03:04:05.000Z',
}

describe('frontend contributions api adapters', () => {
  it('maps contribution rows with enum and date conversions', () => {
    expect(toContribution(contributionDto)).toEqual({
      id: 'c-1',
      chamaId: 'chama-1',
      userId: 'user-1',
      amount: 2500,
      paymentMethod: 'MPESA',
      status: 'PENDING',
      createdAt: new Date('2026-01-02T03:04:05.000Z'),
      updatedAt: new Date('2026-01-02T03:04:05.000Z'),
    })

    expect(() =>
      toContribution({ ...contributionDto, paymentMethod: 'CARD' }),
    ).toThrow('Unexpected payment method')
    expect(() =>
      toContribution({ ...contributionDto, status: 'CANCELLED' }),
    ).toThrow('Unexpected contribution status')
  })

  it('builds contribution query parameters for every supported filter', () => {
    const search = toContributionsSearchParams('chama 1', {
      memberId: 'user-1',
      status: 'VERIFIED',
      minAmount: 100,
      maxAmount: 5000,
      from: new Date('2026-01-01T00:00:00.000Z'),
      to: new Date('2026-01-31T23:59:59.999Z'),
    })

    expect(search.get('chamaId')).toBe('chama 1')
    expect(search.get('memberId')).toBe('user-1')
    expect(search.get('status')).toBe('VERIFIED')
    expect(search.get('minAmount')).toBe('100')
    expect(search.get('maxAmount')).toBe('5000')
    expect(search.get('from')).toBe('2026-01-01T00:00:00.000Z')
    expect(search.get('to')).toBe('2026-01-31T23:59:59.999Z')
  })

  it('sends only chamaId when no contribution filters are set', () => {
    const search = toContributionsSearchParams('chama-1', {})
    expect([...search.keys()]).toEqual(['chamaId'])
  })

  it('lists contributions through the filtered endpoint', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ contributions: [contributionDto] }))

    const contributions = await listContributions('chama-1', {
      memberId: 'user-1',
      status: 'PENDING',
      minAmount: 100,
      maxAmount: 5000,
    })

    expect(contributions).toHaveLength(1)
    expect(contributions[0]).toMatchObject({
      id: 'c-1',
      paymentMethod: 'MPESA',
      status: 'PENDING',
      amount: 2500,
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe(
      '/api/contributions?chamaId=chama-1&memberId=user-1&status=PENDING&minAmount=100&maxAmount=5000',
    )
    expect(init?.method).toBe('GET')
  })

  it('records a pending contribution for the active chama', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          contribution: {
            ...contributionDto,
            amount: 3000,
            paymentMethod: 'CASH',
          },
        },
        201,
      ),
    )

    const contribution = await recordContribution({
      chamaId: 'chama-1',
      amount: 3000,
      paymentMethod: 'CASH',
    })

    expect(contribution).toMatchObject({
      amount: 3000,
      paymentMethod: 'CASH',
      status: 'PENDING',
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/contributions')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      chamaId: 'chama-1',
      amount: 3000,
      paymentMethod: 'CASH',
    })
  })

  it.each(['VERIFIED', 'REJECTED'] as const)(
    'submits a %s decision for a contribution',
    async (action) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        jsonResponse({
          contribution: { ...contributionDto, status: action },
        }),
      )

      const contribution = await verifyContribution('c 1', action)

      expect(contribution.status).toBe(action)

      const [path, init] = fetchSpy.mock.calls[0]
      expect(path).toBe('/api/contributions/c%201/verify')
      expect(init?.method).toBe('POST')
      expect(JSON.parse(String(init?.body))).toEqual({ action })
    },
  )
})

describe('record contribution validation', () => {
  const schema = recordContributionSchema(1000)

  it('accepts a whole amount at or above the chama minimum and a valid method', () => {
    expect(schema.parse({ amount: ' 1000 ', paymentMethod: 'MPESA' })).toEqual({
      amount: 1000,
      paymentMethod: 'MPESA',
    })
  })

  it('rejects amounts below the minimum, non-integers, and invalid methods', () => {
    expect(
      schema.safeParse({ amount: '999', paymentMethod: 'CASH' }).success,
    ).toBe(false)
    expect(
      schema.safeParse({ amount: '1000.5', paymentMethod: 'CASH' }).success,
    ).toBe(false)
    expect(
      schema.safeParse({ amount: '1000', paymentMethod: 'CARD' }).success,
    ).toBe(false)
  })
})
