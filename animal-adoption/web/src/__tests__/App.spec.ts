import { adoptionService, toAnimalQueryParams } from '@/services/adoptionService'
import { useAdoptionStore } from '@/stores/adoptionStore'
import { formatAge } from '@/utils/date'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('formatAge', () => {
  it('returns Age unknown when missing', () => {
    expect(formatAge()).toBe('Age unknown')
  })

  it('formats a date in years', () => {
    const twoYearsAgo = new Date()
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2)
    expect(formatAge(twoYearsAgo.toISOString().slice(0, 10))).toContain('year')
  })
})

describe('toAnimalQueryParams', () => {
  it('omits empty values and serializes multi-select filters and pagination', () => {
    expect(toAnimalQueryParams({ q: '  ', speciesIds: [] })).toBe('')
    expect(
      toAnimalQueryParams({
        q: ' bella ',
        location: 'happy',
        speciesIds: [1, 2],
        categoryIds: [3, 4],
        matchAllCategories: false,
        sort: 'name',
        order: 'asc',
        page: 2,
        pageSize: 10,
      }),
    ).toBe(
      '?q=bella&location=happy&speciesIds=1%2C2&categoryIds=3%2C4&matchAllCategories=false&sort=name&order=asc&page=2&pageSize=10',
    )
  })
})

describe('adoptionService.getAnimalsPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('normalizes categories and ISO birthDate on paginated items', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({
        items: [
          {
            id: 1,
            accountId: 1,
            name: 'Bella',
            birthDate: '2023-05-01T00:00:00.000Z',
            gender: 'female',
            speciesId: 1,
            status: 'available',
            description: 'Sweet',
            requirement: 'Yard',
            thumbnailUrl: null,
            imageUrls: null,
            isVaccinated: true,
            isNeutered: true,
            categories: [{ id: 1, name: 'Active' }],
          },
        ],
        total: 1,
        page: 1,
        pageSize: 10,
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = await adoptionService.getAnimalsPage({ q: 'bella', page: 1, pageSize: 10 })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/animals?q=bella&page=1&pageSize=10')
    expect(result.total).toBe(1)
    expect(result.items[0]?.birthDate).toBe('2023-05-01')
    expect(result.items[0]?.categoryIds).toEqual([1])
    expect(result.items[0]?.thumbnailUrl).toBe('')
    expect(result.items[0]?.imageUrls).toEqual([])
  })
})

describe('useAdoptionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('ignores stale out-of-order search responses', async () => {
    let resolveFirst!: (val: { items: never[]; total: number; page: number; pageSize: number }) => void
    const firstPromise = new Promise<{
      items: never[]
      total: number
      page: number
      pageSize: number
    }>((resolve) => {
      resolveFirst = resolve
    })

    const store = useAdoptionStore()
    vi.spyOn(adoptionService, 'getSpecies').mockResolvedValue([{ id: 1, name: 'Dog' }])
    vi.spyOn(adoptionService, 'getCategories').mockResolvedValue([{ id: 1, name: 'Active' }])
    const spy = vi
      .spyOn(adoptionService, 'getAnimalsPage')
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce({
        items: [
          {
            id: 2,
            accountId: 1,
            name: 'Bella',
            birthDate: '2023-05-01',
            gender: 'female',
            speciesId: 1,
            status: 'available',
            description: 'Sweet',
            requirement: 'Yard',
            thumbnailUrl: '',
            imageUrls: [],
            categoryIds: [1],
            isVaccinated: true,
            isNeutered: true,
          },
        ],
        total: 1,
        page: 1,
        pageSize: 10,
      })

    const req1 = store.fetchAnimalsPage({ q: 'b' })
    const req2 = store.fetchAnimalsPage({ q: 'bella' })
    await req2

    resolveFirst({ items: [], total: 99, page: 1, pageSize: 10 })
    await req1

    expect(spy).toHaveBeenCalledTimes(2)
    expect(store.searchPage.total).toBe(1)
    expect(store.searchPage.items[0]?.name).toBe('Bella')
  })

  it('login stores session token and logout clears it', async () => {
    const store = useAdoptionStore()
    vi.spyOn(adoptionService, 'login').mockResolvedValue({
      accessToken: 'jwt-123',
      account: {
        id: 1,
        name: 'Happy Paws',
        email: 'contact@happypaws.org',
        role: 'USER',
        banned: false,
      },
    })
    vi.spyOn(adoptionService, 'logout').mockResolvedValue()

    await store.login('contact@happypaws.org', 'password123')
    expect(store.isAuthenticated).toBe(true)
    expect(store.token).toBe('jwt-123')

    await store.logout()
    expect(store.isAuthenticated).toBe(false)
    expect(store.token).toBeNull()
  })
})
