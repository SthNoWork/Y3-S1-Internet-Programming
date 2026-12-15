<script setup lang="ts">
import { useAdoptionStore } from '@/stores/adoptionStore';
import type { Animal } from '@/types/animal';
import { formatAge } from '@/utils/date';
import { computed } from 'vue';

const props = defineProps<{
  animal: Animal
  enableEditBtn?: boolean
}>()

const emit = defineEmits<{
  (e: 'edit', animal: Animal): void
}>()

const store = useAdoptionStore()

const isMyShelter = computed(() => {
  return props.animal.accountId === store.LOGGED_IN_ACCOUNT_ID
})

const canManage = computed(() => {
  return store.isAuthenticated && (isMyShelter.value || store.isAdmin)
})

const accountUrl = computed(() => {
  return isMyShelter.value ?
    `/account` :
    `/account/${props.animal.accountId}`

})

</script>
<template>
  <div class="animal-card">
    <img :src="animal.thumbnailUrl" :alt="animal.name" class="thumbnail" />

    <div class="card-content">
      <!-- 🏷️ Heading -->
      <h2>{{ animal.name }}</h2>

      <!-- 🐾 Quick Stats Row -->
      <div class="stats-row">
        <span>Species ID: {{ store.speciesById[animal.speciesId] }} | </span>
        <span>{{ formatAge(animal.birthDate) }} | </span>
        <span>{{ animal.gender }}</span>
      </div>

      <!-- 📖 Bio -->
      <p class="description">{{ animal.description }}</p>

      <!-- 📌 Highlighted Requirement -->
      <div v-if="animal.requirement" class="requirement-box">
        <strong>Requirement:</strong> {{ animal.requirement }}
      </div>

      <!-- 🏷️ Categories Loop -->
      <div class="category-list">
        <span>Categories: </span>
        <span v-for="id in animal.categoryIds" :key="id" class="category-badge">{{ store.categoryNamesById[id] }}</span>
      </div>

      <div class="card-footer">
        <RouterLink :to="accountUrl" class="routerlink">{{ isMyShelter ? `My Shelter` : `Go to Shelter` }}</RouterLink>
        <button v-if="enableEditBtn && canManage" type="button" class="edit-btn" @click="emit('edit', animal)">Edit</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.animal-card {
  border-radius: 5%;
  overflow: hidden;
  background-color: #ffffff;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1)
}

.category-badge {
  padding: 0rem 1rem
}

.card-content {
  display: flex;
  padding: 1rem;
  flex-direction: column;
}

.thumbnail {
  display: block;
  aspect-ratio: 4/3;
  object-fit: cover;
  width: 100%;
  background-color: #f3f4f6;
  gap: 1.5rem;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 0.5rem;
}

.edit-btn {
  padding: 0.25rem 0.75rem;
  border-radius: 0.25rem;
  cursor: pointer;
}

.routerlink {
  align-self: flex-end;
}
</style>
