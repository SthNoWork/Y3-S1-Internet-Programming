export interface AnimalAccountSummary {
  id: number
  name: string
  description?: string | null
  notes?: string | null
}

export interface Animal {
  id: number
  accountId: number
  name: string
  birthDate: string
  gender: 'male' | 'female'
  speciesId: number
  status: 'available' | 'pending' | 'adopted'
  description: string
  requirement: string
  thumbnailUrl: string
  imageUrls: string[]
  categoryIds: number[]
  isVaccinated: boolean
  isNeutered: boolean
  account?: AnimalAccountSummary
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export type AnimalSortField = 'id' | 'name' | 'birthDate'

export interface AnimalSearchQuery {
  q?: string
  speciesId?: number
  speciesIds?: number[]
  categoryId?: number
  categoryIds?: number[]
  matchAllCategories?: boolean
  location?: string
  accountId?: number
  status?: 'available' | 'pending' | 'adopted'
  sort?: AnimalSortField
  order?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}
