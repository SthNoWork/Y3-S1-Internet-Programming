import type { Account } from '@/types/account'
import type { Animal } from '@/types/animal'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '')
const TOKEN_KEY = 'pawfinder_token'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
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

  async getAnimals(params?: { q?: string }): Promise<Animal[]> {
    const query = params?.q?.trim() ? `?q=${encodeURIComponent(params.q.trim())}` : ''
    const list = await request<ApiAnimal[]>(`/animals${query}`)
    return list.map(normalizeAnimal)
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

  getAccounts(): Promise<Account[]> {
    return request<Account[]>('/accounts')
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
