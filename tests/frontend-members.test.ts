import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  deactivateChamaMembership,
  inviteChamaMember,
  listChamaMembers,
  toMember,
  toMembersSearchParams,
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

const memberDto = {
  membershipId: 'm1',
  userId: 'u1',
  name: 'Jane Wanjiru',
  email: 'jane@example.com',
  role: 'ADMIN',
  status: 'ACTIVE',
  joinedAt: '2026-01-02T03:04:05.000Z',
}

describe('frontend members api adapters', () => {
  it('maps member rows with the membership identifier, role, status, and joined date', () => {
    expect(toMember(memberDto)).toEqual({
      membershipId: 'm1',
      userId: 'u1',
      name: 'Jane Wanjiru',
      email: 'jane@example.com',
      role: 'ADMIN',
      status: 'ACTIVE',
      joinedAt: new Date('2026-01-02T03:04:05.000Z'),
    })

    expect(() => toMember({ ...memberDto, role: 'OWNER' })).toThrow(
      'Unexpected chama role',
    )
    expect(() => toMember({ ...memberDto, status: 'REMOVED' })).toThrow(
      'Unexpected membership status',
    )
  })

  it('builds members endpoint query parameters only for non-empty filters', () => {
    expect(
      toMembersSearchParams({
        search: '  jane doe  ',
        role: 'ADMIN',
      }).toString(),
    ).toBe('search=jane+doe&role=ADMIN')
    expect(toMembersSearchParams({ search: '   ' }).toString()).toBe('')
    expect(toMembersSearchParams({}).toString()).toBe('')
  })

  it('lists chama members through the filtered members endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        members: [
          memberDto,
          {
            ...memberDto,
            membershipId: 'm2',
            userId: 'u2',
            name: 'Peter Otieno',
            email: 'peter@example.com',
            role: 'MEMBER',
            status: 'DEACTIVATED',
          },
        ],
      }),
    )

    const members = await listChamaMembers('c 1', {
      search: ' jane ',
      role: 'ADMIN',
    })

    expect(members).toHaveLength(2)
    expect(members[0]).toMatchObject({
      membershipId: 'm1',
      name: 'Jane Wanjiru',
      role: 'ADMIN',
      status: 'ACTIVE',
    })
    expect(members[1]).toMatchObject({
      membershipId: 'm2',
      role: 'MEMBER',
      status: 'DEACTIVATED',
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/c%201/members?search=jane&role=ADMIN')
    expect(init?.method).toBe('GET')
  })

  it('omits the query string when no member filters are set', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ members: [] }))

    await listChamaMembers('c1')

    const [path] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/c1/members')
  })

  it('deactivates a membership by membership identifier and maps the updated record', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({
        membership: {
          id: 'm 1',
          chamaId: 'c1',
          userId: 'u1',
          role: 'ADMIN',
          status: 'DEACTIVATED',
          joinedAt: '2026-01-02T03:04:05.000Z',
        },
      }),
    )

    const membership = await deactivateChamaMembership('m 1')

    expect(membership).toEqual({
      id: 'm 1',
      chamaId: 'c1',
      userId: 'u1',
      role: 'ADMIN',
      status: 'DEACTIVATED',
      joinedAt: new Date('2026-01-02T03:04:05.000Z'),
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/chama/memberships/m%201/deactivate')
    expect(init?.method).toBe('POST')
  })

  it('sends invitations with the active chama, email, and role', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse(
        {
          invitation: {
            id: 'i1',
            chamaId: 'c1',
            email: 'new@example.com',
            role: 'TREASURER',
            status: 'PENDING',
            expiresAt: '2026-02-01T00:00:00.000Z',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        },
        201,
      ),
    )

    const invitation = await inviteChamaMember({
      chamaId: 'c1',
      email: 'new@example.com',
      role: 'TREASURER',
    })

    expect(invitation).toMatchObject({
      id: 'i1',
      chamaId: 'c1',
      email: 'new@example.com',
      role: 'TREASURER',
      status: 'PENDING',
    })

    const [path, init] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/profile/invite')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body))).toEqual({
      chamaId: 'c1',
      email: 'new@example.com',
      role: 'TREASURER',
    })
  })
})
