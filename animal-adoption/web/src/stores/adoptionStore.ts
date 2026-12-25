import {
  adoptionService,
  type AnimalMutationPayload,
  getStoredToken,
  setStoredToken,
} from '@/services/adoptionService'
import type { Account } from '@/types/account'
import type { Animal, AnimalSearchQuery, Page } from '@/types/animal'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useAdoptionStore = defineStore(`adoption`, () => {
  const animals = ref<Animal[]>([])
  const accounts = ref<Account[]>([])
  const publicAccount = ref<Account | null>(null)
  const currentAccountId = ref<number | null>(null)

  const searchPage = ref<Page<Animal>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10,
  })
  const searchLoading = ref(false)
  const searchError = ref<string | null>(null)
  let latestSearchRequest = 0

  const token = ref<string | null>(getStoredToken())
  const privateAccount = ref<Account | null>(null)
  const authInitialized = ref(false)

  const speciesById = ref<Record<number, string>>({})
  const categoryNamesById = ref<Record<number, string>>({})

  const LOGGED_IN_ACCOUNT_ID = computed(() => privateAccount.value?.id ?? null)
  const isAuthenticated = computed(() => Boolean(token.value && privateAccount.value))
  const isAdmin = computed(() => privateAccount.value?.role === 'ADMIN')
  const myAnimals = computed(() => {
    return animals.value.filter((a) => a.accountId === privateAccount.value?.id)
  })

  const loading = ref(false)
  const error = ref<string | null>(null)

  async function initAuth() {
    if (authInitialized.value) return
    if (token.value) {
      try {
        privateAccount.value = await adoptionService.getMe()
      } catch {
        setStoredToken(null)
        token.value = null
        privateAccount.value = null
      }
    }
    authInitialized.value = true
  }

  async function login(email: string, password: string) {
    const res = await adoptionService.login({ email, password })
    setStoredToken(res.accessToken)
    token.value = res.accessToken
    privateAccount.value = res.account
    authInitialized.value = true
    return res.account
  }

  async function register(name: string, email: string, password: string) {
    const res = await adoptionService.register({ name, email, password })
    setStoredToken(res.accessToken)
    token.value = res.accessToken
    privateAccount.value = res.account
    authInitialized.value = true
    return res.account
  }

  async function logout() {
    await adoptionService.logout()
    setStoredToken(null)
    token.value = null
    privateAccount.value = null
  }

  async function loadLookups(force = false) {
    if (
      !force &&
      Object.keys(speciesById.value).length > 0 &&
      Object.keys(categoryNamesById.value).length > 0
    ) {
      return
    }
    const [species, categories] = await Promise.all([
      adoptionService.getSpecies(),
      adoptionService.getCategories(),
    ])
    speciesById.value = Object.fromEntries(species.map((s) => [s.id, s.name]))
    categoryNamesById.value = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  }

  async function fetchAnimalsPage(query: AnimalSearchQuery = {}) {
    const requestId = ++latestSearchRequest
    searchLoading.value = true
    searchError.value = null

    try {
      const [page] = await Promise.all([
        adoptionService.getAnimalsPage({ page: 1, pageSize: 10, ...query }),
        loadLookups(),
      ])
      if (requestId !== latestSearchRequest) return
      searchPage.value = page
    } catch (err) {
      if (requestId !== latestSearchRequest) return
      searchError.value = err instanceof Error ? err.message : 'Failed to search animals'
      searchPage.value = {
        items: [],
        total: 0,
        page: query.page ?? 1,
        pageSize: query.pageSize ?? 10,
      }
    } finally {
      if (requestId === latestSearchRequest) {
        searchLoading.value = false
      }
    }
  }

  async function loadAnimals(forceReload = false) {
    if (animals.value.length > 0 && !forceReload) {
      await loadLookups()
      return
    }

    loading.value = true
    error.value = null

    try {
      const [loadedAnimals] = await Promise.all([
        adoptionService.getAnimals(),
        loadLookups(forceReload),
      ])
      animals.value = loadedAnimals
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : 'Failed to load animals from API'
      animals.value = []
    } finally {
      loading.value = false
    }
  }

  async function loadAccounts(forceReload = false) {
    if (accounts.value.length > 0 && !forceReload) {
      return
    }
    loading.value = true
    error.value = null
    try {
      accounts.value = await adoptionService.getAccounts()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load accounts from API'
    } finally {
      loading.value = false
    }
  }

  async function loadAccount(accountId: number, forceReload = false) {
    if (publicAccount.value && !forceReload && currentAccountId.value === accountId) {
      return
    }
    loading.value = true
    error.value = null

    try {
      publicAccount.value = await adoptionService.getAccountById(accountId)
      currentAccountId.value = accountId
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load account'
    } finally {
      loading.value = false
    }
  }

  async function saveAnimal(payload: AnimalMutationPayload, id?: number): Promise<Animal> {
    if (id) {
      const updated = await adoptionService.updateAnimal(id, payload)
      const index = animals.value.findIndex((a) => a.id === id)
      if (index !== -1) {
        animals.value[index] = updated
      }
      return updated
    }
    const created = await adoptionService.createAnimal(payload)
    animals.value.unshift(created)
    return created
  }

  async function deleteAnimal(id: number): Promise<void> {
    await adoptionService.deleteAnimal(id)
    const index = animals.value.findIndex((a) => a.id === id)
    if (index !== -1) {
      animals.value.splice(index, 1)
    }
  }

  async function updateProfile(payload: Partial<Account>): Promise<Account> {
    if (!privateAccount.value) {
      throw new Error('Not authenticated')
    }
    const updated = await adoptionService.updateAccount(privateAccount.value.id, payload)
    privateAccount.value = updated
    const idx = accounts.value.findIndex((a) => a.id === updated.id)
    if (idx !== -1) {
      accounts.value[idx] = updated
    }
    return updated
  }

  async function createCategory(name: string) {
    const created = await adoptionService.createCategory(name)
    categoryNamesById.value[created.id] = created.name
    return created
  }

  async function deleteCategory(id: number) {
    await adoptionService.deleteCategory(id)
    delete categoryNamesById.value[id]
  }

  return {
    animals,
    accounts,
    publicAccount,
    privateAccount,
    searchPage,
    searchLoading,
    searchError,
    token,
    isAuthenticated,
    isAdmin,
    myAnimals,
    LOGGED_IN_ACCOUNT_ID,
    speciesById,
    categoryNamesById,
    loading,
    error,
    initAuth,
    login,
    register,
    logout,
    loadLookups,
    fetchAnimalsPage,
    loadAnimals,
    loadAccounts,
    loadAccount,
    saveAnimal,
    deleteAnimal,
    updateProfile,
    createCategory,
    deleteCategory,
  }
})
