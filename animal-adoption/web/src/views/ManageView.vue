<script setup lang="ts">
import AnimalCard from '@/components/AnimalCard.vue';
import ProfileCard from '@/components/ProfileCard.vue';
import router from '@/router';
import type { AnimalMutationPayload } from '@/services/adoptionService';
import { useAdoptionStore } from '@/stores/adoptionStore';
import type { Account } from '@/types/account';
import type { Animal } from '@/types/animal';
import { formatAge } from '@/utils/date';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';

const store = useAdoptionStore()
const isEditing = ref(false)
const showMapPicker = ref(false)
const pickerMapEl = ref<HTMLElement | null>(null)
let pickerMap: L.Map | null = null
let pickerMarker: L.Marker | null = null

const pinIcon = L.divIcon({
  className: 'picker-pin',
  html: '<span style="font-size:24px;line-height:1;display:block;">📍</span>',
  iconSize: [24, 24],
  iconAnchor: [12, 24],
})

const managedAnimals = computed(() => (store.isAdmin ? store.animals : store.myAnimals))
const newCategoryName = ref('')
const categoryError = ref('')

async function handleCreateCategory() {
  categoryError.value = ''
  const name = newCategoryName.value.trim()
  if (!name) {
    categoryError.value = 'Category name is required'
    return
  }
  try {
    await store.createCategory(name)
    newCategoryName.value = ''
  } catch (err) {
    categoryError.value = err instanceof Error ? err.message : 'Failed to create category'
  }
}

async function handleDeleteCategory(id: number) {
  categoryError.value = ''
  try {
    await store.deleteCategory(id)
  } catch (err) {
    categoryError.value = err instanceof Error ? err.message : 'Failed to delete category'
  }
}

function toggleMapPicker() {
  showMapPicker.value = !showMapPicker.value
}

watch(showMapPicker, async (shown) => {
  if (shown) {
    await nextTick()
    if (!pickerMapEl.value) return
    const defaultLat = editForm.latitude || 11.5761
    const defaultLng = editForm.longitude || 104.923
    if (!pickerMap) {
      pickerMap = L.map(pickerMapEl.value).setView([defaultLat, defaultLng], 12)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(pickerMap)
      pickerMap.on('click', (e: L.LeafletMouseEvent) => {
        const lat = Number(e.latlng.lat.toFixed(6))
        const lng = Number(e.latlng.lng.toFixed(6))
        editForm.latitude = lat
        editForm.longitude = lng
        if (pickerMarker) {
          pickerMarker.setLatLng(e.latlng)
        } else if (pickerMap) {
          pickerMarker = L.marker(e.latlng, { icon: pinIcon }).addTo(pickerMap)
        }
      })
    } else {
      pickerMap.invalidateSize()
      pickerMap.setView([defaultLat, defaultLng])
    }
    if (editForm.latitude && editForm.longitude) {
      if (pickerMarker) {
        pickerMarker.setLatLng([editForm.latitude, editForm.longitude])
      } else {
        pickerMarker = L.marker([editForm.latitude, editForm.longitude], { icon: pinIcon }).addTo(pickerMap)
      }
    }
  }
})

onMounted(async () => {
  await store.initAuth()
  if (!store.privateAccount) {
    router.push('/login')
    return
  }
  Object.assign(editForm, store.privateAccount)
  await store.loadAnimals()
})

const editForm = reactive<Partial<Account>>({ ...store.privateAccount })
const profileErrors = reactive({
  name: '',
  email: '',
  password: '',
  general: ''
})

watch(isEditing, (editing) => {
  if (editing && store.privateAccount) {
    Object.assign(editForm, store.privateAccount)
    editForm.password = ''
    profileErrors.name = ''
    profileErrors.email = ''
    profileErrors.password = ''
    profileErrors.general = ''
  }
})

function validateProfile(): boolean {
  profileErrors.name = ''
  profileErrors.email = ''
  profileErrors.password = ''
  profileErrors.general = ''

  let isValid = true
  if (!editForm.name?.trim()) {
    profileErrors.name = 'Name is required'
    isValid = false
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!editForm.email || !emailRegex.test(editForm.email)) {
    profileErrors.email = 'Please provide a valid email'
    isValid = false
  }
  if (editForm.password && editForm.password.length < 6) {
    profileErrors.password = 'Password must be at least 6 characters'
    isValid = false
  }
  return isValid
}

async function saveProfile() {
  if (!validateProfile() || !store.privateAccount) return

  const payload: Partial<Account> = {
    name: editForm.name?.trim(),
    email: editForm.email?.trim(),
    description: editForm.description?.trim() || undefined,
    phone: editForm.phone?.trim() || undefined,
    notes: editForm.notes?.trim() || undefined,
    profileImageUrl: editForm.profileImageUrl?.trim() || undefined,
    coverImageUrl: editForm.coverImageUrl?.trim() || undefined,
    latitude: editForm.latitude,
    longitude: editForm.longitude,
  }
  if (editForm.password?.trim()) {
    payload.password = editForm.password
  }

  try {
    await store.updateProfile(payload)
    isEditing.value = false
  } catch (err) {
    profileErrors.general = err instanceof Error ? err.message : 'Failed to update profile'
  }
}

function createBlankAnimal(): Partial<Animal> {
  return {
    name: '',
    birthDate: '',
    gender: 'male',
    speciesId: 1,
    status: 'available',
    description: '',
    requirement: '',
    thumbnailUrl: '',
    imageUrls: [],
    categoryIds: [],
    isVaccinated: false,
    isNeutered: false,
  }
}

const animalForm = reactive<Partial<Animal>>(createBlankAnimal())
const ageText = computed(() => formatAge(animalForm.birthDate))
const todayDate = new Date().toISOString().split('T')[0]
const isEditingAnimal = ref(false)
const animalErrors = reactive({
  name: '',
  birthDate: '',
  description: '',
  requirement: '',
  general: '',
})

function validateAnimal(): boolean {
  animalErrors.name = ''
  animalErrors.birthDate = ''
  animalErrors.description = ''
  animalErrors.requirement = ''
  animalErrors.general = ''

  let isValid = true
  if (!animalForm.name?.trim()) {
    animalErrors.name = 'Animal name is required'
    isValid = false
  }
  if (!animalForm.birthDate) {
    animalErrors.birthDate = 'Please select a birth date'
    isValid = false
  } else {
    const birth = new Date(animalForm.birthDate)
    if (birth > new Date()) {
      animalErrors.birthDate = 'Birth date cannot be in the future'
      isValid = false
    }
  }
  if (!animalForm.description?.trim()) {
    animalErrors.description = 'Description is required'
    isValid = false
  }
  if (!animalForm.requirement?.trim() || animalForm.requirement.length < 5) {
    animalErrors.requirement = 'Please specify requirements (at least 5 characters)'
    isValid = false
  }
  return isValid
}

function startEditAnimal(animal: Animal) {
  isEditingAnimal.value = true
  Object.assign(animalForm, animal)
  animalErrors.name = ''
  animalErrors.birthDate = ''
  animalErrors.description = ''
  animalErrors.requirement = ''
  animalErrors.general = ''
}

function resetAnimalForm() {
  isEditingAnimal.value = false
  const blank = createBlankAnimal()
  Object.assign(animalForm, blank)
  delete animalForm.id
  delete animalForm.accountId
  animalErrors.name = ''
  animalErrors.birthDate = ''
  animalErrors.description = ''
  animalErrors.requirement = ''
  animalErrors.general = ''
}

async function saveAnimal() {
  if (!validateAnimal()) return
  if (!store.privateAccount) return

  const payload: AnimalMutationPayload = {
    name: animalForm.name!.trim(),
    birthDate: animalForm.birthDate!,
    gender: (animalForm.gender ?? 'male') as 'male' | 'female',
    status: (animalForm.status ?? 'available') as 'available' | 'pending' | 'adopted',
    description: animalForm.description!.trim(),
    requirement: animalForm.requirement!.trim(),
    speciesId: Number(animalForm.speciesId ?? 1),
    thumbnailUrl:
      animalForm.thumbnailUrl?.trim() ||
      'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=400',
    imageUrls: animalForm.imageUrls ?? [],
    categoryIds: animalForm.categoryIds ?? [],
    isVaccinated: Boolean(animalForm.isVaccinated),
    isNeutered: Boolean(animalForm.isNeutered),
  }

  try {
    await store.saveAnimal(payload, animalForm.id)
    resetAnimalForm()
  } catch (err) {
    animalErrors.general = err instanceof Error ? err.message : 'Failed to save animal'
  }
}

async function deleteAnimal(id: number) {
  try {
    await store.deleteAnimal(id)
    if (animalForm.id === id) {
      resetAnimalForm()
    }
  } catch (err) {
    animalErrors.general = err instanceof Error ? err.message : 'Failed to delete animal'
  }
}
</script>

<template>
  <main class="manage-page">
    <h2>Welcome to manage page</h2>
    <ProfileCard v-if="store.privateAccount" :account="store.privateAccount" :enableEditBtn="true" v-model="isEditing">
    </ProfileCard>
    <form v-if="isEditing" @submit.prevent="saveProfile" novalidate>
      <div class="field">
        <input v-model="editForm.name" type="text" placeholder="Name">
        <span v-if="profileErrors.name" class="error-text">{{ profileErrors.name }}</span>
      </div>
      <div class="field">
        <input v-model="editForm.email" type="email" placeholder="Email">
        <span v-if="profileErrors.email" class="error-text">{{ profileErrors.email }}</span>
      </div>
      <div class="field">
        <input v-model="editForm.password" type="password" placeholder="Password">
        <span v-if="profileErrors.password" class="error-text">{{ profileErrors.password }}</span>
      </div>
      <input v-model="editForm.phone" type="tel" placeholder="Phone">
      <input v-model="editForm.profileImageUrl" type="url" placeholder="Profile Image URL">
      <input v-model="editForm.coverImageUrl" type="url" placeholder="Cover Image URL">
      <textarea v-model="editForm.description" placeholder="Description"></textarea>
      <textarea v-model="editForm.notes" placeholder="Notes"></textarea>
      <div class="location-picker">
        <span>Location: {{ editForm.latitude && editForm.longitude ? `${editForm.latitude}, ${editForm.longitude}` :
          'Not set' }}</span>
        <button type="button" @click="toggleMapPicker">{{ showMapPicker ? 'Close Map' : 'Pick on Map' }}</button>
      </div>
      <div v-if="showMapPicker" ref="pickerMapEl" class="picker-map"></div>
      <span v-if="profileErrors.general" class="error-text">{{ profileErrors.general }}</span>
      <button type="submit">Save</button>
    </form>

    <div></div>
    <section class="animal-section">
      <h3>{{ isEditingAnimal ? `Edit Animal: ${animalForm.name || ''}` : 'Post an Animal' }}</h3>
      <form @submit.prevent="saveAnimal" class="animal-form" novalidate>
        <div class="field">
          <input v-model="animalForm.name" type="text" placeholder="Animal Name">
          <span v-if="animalErrors.name" class="error-text">{{ animalErrors.name }}</span>
        </div>
        <div class="field">
          <label>Birth Date:</label>
          <input v-model="animalForm.birthDate" type="date" :max="todayDate">
          <span v-if="animalErrors.birthDate" class="error-text">{{ animalErrors.birthDate }}</span>
          <span v-if="animalForm.birthDate" class="age-hint">Calculated Age: {{ ageText }}</span>
        </div>

        <div class="row">
          <label>Gender:</label>
          <select v-model="animalForm.gender">
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>

          <label>Species:</label>
          <select v-model.number="animalForm.speciesId">
            <option v-for="(name, id) in store.speciesById" :key="id" :value="Number(id)">{{ name }}</option>
          </select>

          <label>Status:</label>
          <select v-model="animalForm.status">
            <option value="available">Available</option>
            <option value="pending">Pending</option>
            <option value="adopted">Adopted</option>
          </select>
        </div>

        <input v-model="animalForm.thumbnailUrl" type="url" placeholder="Photo URL">
        <div class="field">
          <textarea v-model="animalForm.description" placeholder="Description"></textarea>
          <span v-if="animalErrors.description" class="error-text">{{ animalErrors.description }}</span>
        </div>
        <div class="field">
          <input v-model="animalForm.requirement" type="text" placeholder="Special Requirements (e.g. Needs a yard)">
          <span v-if="animalErrors.requirement" class="error-text">{{ animalErrors.requirement }}</span>
        </div>

        <div class="field">
          <label>Categories / Traits:</label>
          <div class="categories-grid">
            <label v-for="(name, id) in store.categoryNamesById" :key="id" class="category-item">
              <input type="checkbox" :value="Number(id)" v-model="animalForm.categoryIds">
              {{ name }}
            </label>
          </div>
        </div>

        <div class="checkbox-row">
          <label><input type="checkbox" v-model="animalForm.isVaccinated"> Vaccinated</label>
          <label><input type="checkbox" v-model="animalForm.isNeutered"> Neutered</label>
        </div>

        <span v-if="animalErrors.general" class="error-text">{{ animalErrors.general }}</span>
        <div class="form-buttons">
          <button type="submit">{{ isEditingAnimal ? 'Update Animal' : 'Post Animal' }}</button>
          <button v-if="isEditingAnimal" type="button" @click="resetAnimalForm">Cancel</button>
          <button v-if="isEditingAnimal && animalForm.id" type="button" class="delete-btn"
            @click="deleteAnimal(animalForm.id)">Delete</button>
        </div>
      </form>
    </section>

    <section v-if="store.isAdmin" class="animal-section">
      <h3>Admin: Manage Categories</h3>
      <form @submit.prevent="handleCreateCategory" class="row">
        <input v-model="newCategoryName" type="text" placeholder="New tag name">
        <button type="submit">Add Tag</button>
      </form>
      <span v-if="categoryError" class="error-text">{{ categoryError }}</span>
      <div class="categories-grid">
        <span v-for="(name, id) in store.categoryNamesById" :key="id" class="category-item">
          {{ name }}
          <button type="button" @click="handleDeleteCategory(Number(id))">✕</button>
        </span>
      </div>
    </section>

    <div v-if="store.loading" class="state-box">
      <p>⏳ Loading your animals...</p>
    </div>

    <div v-else-if="store.error" class="state-box error-box">
      <p>⚠️ {{ store.error }}</p>
      <button type="button" class="state-retry-btn" @click="store.loadAnimals(true)">Try Again</button>
    </div>

    <div v-else-if="managedAnimals.length === 0" class="state-box">
      <p>You haven't posted any animals yet.</p>
      <p style="font-size: 0.875rem;">Use the form above to post your first rescue!</p>
    </div>

    <div v-else class="animal-grid">
      <AnimalCard v-for="x in managedAnimals" :key="x.id" :animal="x" :enableEditBtn="true"
        @edit="startEditAnimal(x)" />
    </div>
  </main>
</template>

<style scoped>
.manage-page {
  display: flex;
  flex-direction: column;
  padding: 1rem;
}

h2 {
  align-self: center;
}

form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

form input,
form textarea {
  padding: 0.5rem;
  border-radius: 0.5rem;
  border: none;
  outline: none;
}

.location-picker {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.picker-map {
  width: 100%;
  height: 240px;
  border-radius: 0.5rem;
  border: 1px solid #d1d5db;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.error-text {
  color: #dc2626;
  font-size: 0.85rem;
}

.age-hint {
  font-size: 0.85rem;
  color: #059669;
  font-weight: 500;
}

.categories-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 0.5rem;
  background: #f9fafb;
  padding: 0.75rem;
  border-radius: 0.5rem;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.9rem;
  cursor: pointer;
}

.animal-section {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin: 1.5rem 0;
  padding: 1rem;
  border-radius: 0.5rem;
}

.animal-form {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.row,
.checkbox-row,
.form-buttons {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.delete-btn {
  background-color: #ff4d4f;
  color: #fff;
  border: none;
  border-radius: 0.25rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
}

.animal-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}
</style>
