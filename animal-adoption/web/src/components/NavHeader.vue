<!-- src/components/NavHeader.vue -->
<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router';
import { useAdoptionStore } from '@/stores/adoptionStore';
import PawIcon from '@/components/icons/PawIcon.vue';

const store = useAdoptionStore();
const router = useRouter();

async function handleLogout() {
  await store.logout();
  router.push('/login');
}
</script>

<template>
  <nav class="nav-header">
    <div class="logo">
      <PawIcon type="cat" :size="26" color="#ea580c" />
      <h2>Paw Finder</h2>
    </div>

    <div class="nav-links">
      <RouterLink to="/home" class="nav-btn">Home</RouterLink>
      <RouterLink to="/search" class="nav-btn">Search</RouterLink>
      <RouterLink to="/map" class="nav-btn">Map</RouterLink>
      <template v-if="store.isAuthenticated">
        <RouterLink to="/account" class="nav-btn">Account</RouterLink>
        <RouterLink to="/manage" class="nav-btn">Manage</RouterLink>
        <span v-if="store.isAdmin" class="role-badge">Admin</span>
        <button type="button" class="nav-btn logout-btn" @click="handleLogout">Log Out</button>
      </template>
      <template v-else>
        <RouterLink to="/login" class="nav-btn">Log In</RouterLink>
        <RouterLink to="/signup" class="nav-btn">Sign Up</RouterLink>
      </template>
    </div>
  </nav>
</template>

<style scoped>
.nav-header {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding: 0rem 1rem;
}

.logo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.nav-btn {
  text-decoration: none;
  padding: 0.25rem 0.75rem;
}

.logout-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: inherit;
}

.role-badge {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  background-color: #fed7aa;
  color: #9a3412;
}

.nav-btn.router-link-exact-active {
  font-weight: bold;
  background-color: bisque;
}
</style>
