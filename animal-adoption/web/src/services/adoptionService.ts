import type { Account } from '@/types/account'
import type { Animal, AnimalSearchQuery, Page } from '@/types/animal'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
const TOKEN_KEY = 'pawfinder_token'

let memoryToken: string | null = null

function hasLocalStorage(): boolean {
  return typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function'
}

export function getStoredToken(): string | null {
  if (hasLocalStorage()) {
    return localStorage.getItem(TOKEN_KEY)
  }
  return memoryToken
}

export function setStoredToken(token: string | null): void {
  if (hasLocalStorage()) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
    return
  }
  memoryToken = token
}

interface LookupItem {
  id: number
  name: string
}

interface ApiAnimal extends Omit<Animal, 'categoryIds' | 'thumbnailUrl' | 'imageUrls'> {
  thumbnailUrl?: string | null
  imageUrls?: string[] | null
  categoryIds?: number[]
  categories?: LookupItem[]
}

export interface AuthResponse {
  accessToken: string
  account: Account
}

export interface AnimalMutationPayload {
  name: string
  birthDate: string
  gender: 'male' | 'female'
  status?: 'available' | 'pending' | 'adopted'
  description: string
  requirement: string
  speciesId: number
  thumbnailUrl?: string
  imageUrls?: string[]
  categoryIds?: number[]
  isVaccinated?: boolean
  isNeutered?: boolean
}

export function toAnimalQueryParams(params: AnimalSearchQuery = {}): string {
  const sp = new URLSearchParams()
  const q = params.q?.trim()
  if (q) sp.set('q', q)

  const location = params.location?.trim()
  if (location) sp.set('location', location)

  if (params.speciesId !== undefined) sp.set('speciesId', String(params.speciesId))
  if (params.speciesIds && params.speciesIds.length > 0) {
    sp.set('speciesIds', params.speciesIds.join(','))
  }

  if (params.categoryId !== undefined) sp.set('categoryId', String(params.categoryId))
  if (params.categoryIds && params.categoryIds.length > 0) {
    sp.set('categoryIds', params.categoryIds.join(','))
    if (params.matchAllCategories === false) {
      sp.set('matchAllCategories', 'false')
    } else if (params.matchAllCategories === true) {
      sp.set('matchAllCategories', 'true')
    }
  } else if (params.matchAllCategories === false) {
    sp.set('matchAllCategories', 'false')
  }

  if (params.accountId !== undefined) sp.set('accountId', String(params.accountId))
  if (params.status) sp.set('status', params.status)
  if (params.sort) sp.set('sort', params.sort)
  if (params.order) sp.set('order', params.order)
  if (params.page !== undefined) sp.set('page', String(params.page))
  if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize))

  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

function normalizeAnimal(raw: ApiAnimal): Animal {
  return {
    ...raw,
    birthDate: String(raw.birthDate).slice(0, 10),
    thumbnailUrl: raw.thumbnailUrl ?? '',
    imageUrls: raw.imageUrls ?? [],
    categoryIds: raw.categories ? raw.categories.map((c) => c.id) : (raw.categoryIds ?? []),
  }
}

async function request<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (auth) {
    const token = getStoredToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (!res.ok) {
    let message = `Request failed (${res.status})`
    try {
      const errBody = (await res.json()) as { message?: string[] | string }
      if (Array.isArray(errBody.message)) {
        message = errBody.message.join(', ')
      } else if (typeof errBody.message === 'string') {
        message = errBody.message
      }
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message)
  }

  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

export const adoptionService = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  async logout(): Promise<void> {
    try {
      await request<void>('/auth/logout', { method: 'POST' }, true)
    } catch {
      // stateless logout cleanup proceeds even if server is unreachable
    }
  },

  getMe(): Promise<Account> {
    return request<Account>('/auth/me', {}, true)
  },

  async getAnimalsPage(params: AnimalSearchQuery = {}): Promise<Page<Animal>> {
    const page = await request<Page<ApiAnimal>>(`/animals${toAnimalQueryParams(params)}`)
    return {
      ...page,
      items: page.items.map(normalizeAnimal),
    }
  },

  async getAnimals(params: AnimalSearchQuery = {}): Promise<Animal[]> {
    const page = await this.getAnimalsPage({ pageSize: 50, ...params })
    return page.items
  },

  async createAnimal(payload: AnimalMutationPayload): Promise<Animal> {
    const created = await request<ApiAnimal>(
      '/animals',
      { method: 'POST', body: JSON.stringify(payload) },
      true,
    )
    return normalizeAnimal(created)
  },

  async updateAnimal(id: number, payload: Partial<AnimalMutationPayload>): Promise<Animal> {
    const updated = await request<ApiAnimal>(
      `/animals/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    )
    return normalizeAnimal(updated)
  },

  deleteAnimal(id: number): Promise<void> {
    return request<void>(`/animals/${id}`, { method: 'DELETE' }, true)
  },

  async getAccountsPage(params: { q?: string; page?: number; pageSize?: number } = {}): Promise<Page<Account>> {
    const sp = new URLSearchParams()
    const q = params.q?.trim()
    if (q) sp.set('q', q)
    if (params.page !== undefined) sp.set('page', String(params.page))
    if (params.pageSize !== undefined) sp.set('pageSize', String(params.pageSize))
    const qs = sp.toString()
    return request<Page<Account>>(`/accounts${qs ? `?${qs}` : ''}`)
  },

  async getAccounts(): Promise<Account[]> {
    const page = await this.getAccountsPage({ pageSize: 50 })
    return page.items
  },

  async getAccountById(accountId: number): Promise<Account | null> {
    try {
      return await request<Account>(`/accounts/${accountId}`)
    } catch (err) {
      if (err instanceof Error && err.message.toLowerCase().includes('not found')) {
        return null
      }
      throw err
    }
  },

  updateAccount(id: number, payload: Partial<Account>): Promise<Account> {
    return request<Account>(
      `/accounts/${id}`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      true,
    )
  },

  getSpecies(): Promise<LookupItem[]> {
    return request<LookupItem[]>('/species')
  },

  getCategories(): Promise<LookupItem[]> {
    return request<LookupItem[]>('/categories')
  },

  createCategory(name: string): Promise<LookupItem> {
    return request<LookupItem>(
      '/categories',
      { method: 'POST', body: JSON.stringify({ name }) },
      true,
    )
  },

  deleteCategory(id: number): Promise<void> {
    return request<void>(`/categories/${id}`, { method: 'DELETE' }, true)
  },
}
