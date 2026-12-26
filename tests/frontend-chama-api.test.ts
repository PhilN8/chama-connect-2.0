import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  parseActiveChamaId,
  resolveActiveMembership,
} from '../src/lib/active-chama'
import {
  acceptInvitation,
  getChamaStats,
  listChamaMemberships,
  listPendingInvitations,
  toChamaStats,
  toMembership,
  toPendingInvitation,
} from '../src/lib/chama-api'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('frontend dashboard api adapters', () => {
  it('lists memberships using the nested chama shape and maps enums and dates', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        memberships: [
          {
            id: 'm1',
            chamaId: 'c1',
            userId: 'u1',
            role: 'TREASURER',
            status: 'ACTIVE',
            joinedAt: '2026-01-02T03:04:05.000Z',
            chama: {
              id: 'c1',
              name: 'Umoja Savings',
              description: 'Weekly contributions',
              type: 'MERRY_GO_ROUND',
              minContributionAmount: 500,
            },
          },
        ],
      }),
    )

    const memberships = await listChamaMemberships()

    expect(memberships).toEqual([
      {
        id: 'm1',
        chamaId: 'c1',
        userId: 'u1',
        role: 'TREASURER',
        status: 'ACTIVE',
        joinedAt: new Date('2026-01-02T03:04:05.000Z'),
        chama: {
          id: 'c1',
          name: 'Umoja Savings',
          description: 'Weekly contributions',
          type: 'MERRY_GO_ROUND',
          minContributionAmount: 500,
        },
      },
    ])

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/memberships')
    expect(init?.method).toBe('GET')
  })

  it('rejects unknown membership roles and statuses from the server', () => {
    const base = {
      id: 'm1',
      chamaId: 'c1',
      userId: 'u1',
      role: 'MEMBER',
      status: 'ACTIVE',
      joinedAt: '2026-01-02T03:04:05.000Z',
      chama: {
        id: 'c1',
        name: 'Umoja',
        description: 'Weekly',
        type: 'TABLE_BANKING',
        minContributionAmount: 500,
      },
    }

    expect(() => toMembership({ ...base, role: 'OWNER' })).toThrow(
      'Unexpected chama role',
    )
    expect(() => toMembership({ ...base, status: 'SUSPENDED' })).toThrow(
      'Unexpected membership status',
    )
  })

  it('fetches chama stats and preserves a null growth rate', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        stats: {
          activeMemberCount: 4,
          totalVerifiedContributions: 12500,
          growthRate: null,
        },
      }),
    )

    const stats = await getChamaStats('c 1')

    expect(stats).toEqual({
      activeMemberCount: 4,
      totalVerifiedContributions: 12500,
      growthRate: null,
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/c%201/stats')
    expect(init?.method).toBe('GET')
  })

  it('keeps a reported numeric growth rate and defaults a missing one to null', () => {
    expect(
      toChamaStats({
        activeMemberCount: 2,
        totalVerifiedContributions: 0,
        growthRate: 12.5,
      }),
    ).toEqual({
      activeMemberCount: 2,
      totalVerifiedContributions: 0,
      growthRate: 12.5,
    })

    expect(
      toChamaStats({
        activeMemberCount: 2,
        totalVerifiedContributions: 0,
        growthRate: null,
      }).growthRate,
    ).toBeNull()
  })

  it('lists pending invitations with nested chama details, role, and expiry', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        invitations: [
          {
            id: 'i1',
            chamaId: 'c1',
            email: 'member@example.com',
            role: 'SECRETARY',
            status: 'PENDING',
            expiresAt: '2026-02-01T00:00:00.000Z',
            createdAt: '2026-01-01T00:00:00.000Z',
            chama: {
              id: 'c1',
              name: 'Umoja Savings',
              type: 'TABLE_BANKING',
            },
          },
        ],
      }),
    )

    const invitations = await listPendingInvitations()

    expect(invitations).toEqual([
      {
        id: 'i1',
        chamaId: 'c1',
        email: 'member@example.com',
        role: 'SECRETARY',
        status: 'PENDING',
        expiresAt: new Date('2026-02-01T00:00:00.000Z'),
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        chama: {
          id: 'c1',
          name: 'Umoja Savings',
          type: 'TABLE_BANKING',
        },
      },
    ])

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/invitations')
    expect(init?.method).toBe('GET')

    expect(() =>
      toPendingInvitation({
        id: 'i1',
        chamaId: 'c1',
        email: 'member@example.com',
        role: 'MEMBER',
        status: 'PENDING',
        expiresAt: '2026-02-01T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        chama: { id: 'c1', name: 'Umoja', type: 'SACCO' },
      }),
    ).toThrow('Unexpected chama type')
  })

  it('accepts an invitation with the backend payload and maps invitation and membership', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        invitation: {
          id: 'i1',
          chamaId: 'c1',
          email: 'member@example.com',
          role: 'ADMIN',
          status: 'ACCEPTED',
          expiresAt: '2026-02-01T00:00:00.000Z',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        membership: {
          id: 'm1',
          chamaId: 'c1',
          userId: 'u1',
          role: 'ADMIN',
          status: 'ACTIVE',
          joinedAt: '2026-01-03T00:00:00.000Z',
        },
      }),
    )

    const result = await acceptInvitation('i1')

    expect(result).toEqual({
      invitation: {
        id: 'i1',
        chamaId: 'c1',
        email: 'member@example.com',
        role: 'ADMIN',
        status: 'ACCEPTED',
        expiresAt: new Date('2026-02-01T00:00:00.000Z'),
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      membership: {
        id: 'm1',
        chamaId: 'c1',
        userId: 'u1',
        role: 'ADMIN',
        status: 'ACTIVE',
        joinedAt: new Date('2026-01-03T00:00:00.000Z'),
      },
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/accept-invitation')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({ invitationId: 'i1' })
  })
})

describe('active chama cookie helpers', () => {
  const memberships = [{ chamaId: 'c1' }, { chamaId: 'c2' }]

  it('resolves a preferred active membership or defaults to the first', () => {
    expect(resolveActiveMembership(memberships, 'c2')).toEqual({
      chamaId: 'c2',
    })
    expect(resolveActiveMembership(memberships, 'missing')).toEqual({
      chamaId: 'c1',
    })
    expect(resolveActiveMembership(memberships, null)).toEqual({
      chamaId: 'c1',
    })
    expect(resolveActiveMembership([], 'c1')).toBeNull()
  })

  it('parses the active chama cookie from a cookie header', () => {
    expect(parseActiveChamaId('theme=dark; activeChamaId=c%201; other=1')).toBe(
      'c 1',
    )
    expect(parseActiveChamaId('theme=dark')).toBeNull()
    expect(parseActiveChamaId('activeChamaId=')).toBeNull()
    expect(parseActiveChamaId(undefined)).toBeNull()
  })
})
