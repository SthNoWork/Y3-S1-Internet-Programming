<script setup lang="ts">
import router from '@/router';
import { useAdoptionStore } from '@/stores/adoptionStore';
import { reactive } from 'vue';

const store = useAdoptionStore()

const form = reactive({
  username: '',
  email: '',
  password: '',
  retypePassword: ''
})

const errors = reactive({
  username: '',
  email: '',
  password: '',
  retypePassword: '',
  general: ''
})

function validate(): boolean {
  errors.username = ''
  errors.email = ''
  errors.password = ''
  errors.retypePassword = ''
  errors.general = ''

  let isValid = true
  if (!form.username.trim() || form.username.length < 3) {
    errors.username = 'Username must be at least 3 characters'
    isValid = false
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!form.email || !emailRegex.test(form.email)) {
    errors.email = 'Please provide a valid email'
    isValid = false
  }
  if (!form.password || form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    isValid = false
  }
  if (form.password !== form.retypePassword) {
    errors.retypePassword = "Passwords don't match"
    isValid = false
  }
  return isValid
}

async function handleSignUp() {
  if (!validate()) return

  try {
    await store.register(form.username.trim(), form.email.trim(), form.password)
    router.push('/account')
  } catch (err) {
    errors.general = err instanceof Error ? err.message : 'Registration failed'
  }
}

</script>

<template>
  <main class="Signup-page">
    <h2>Find their forever home!</h2>
    <form @submit.prevent="handleSignUp()" class="create-form" novalidate>
      <div class="field">
        <input v-model="form.username" type="text" placeholder="Enter your username">
        <span v-if="errors.username" class="error-text">{{ errors.username }}</span>
      </div>
      <div class="field">
        <input v-model="form.email" type="email" placeholder="Enter your email">
        <span v-if="errors.email" class="error-text">{{ errors.email }}</span>
      </div>
      <div class="field">
        <input v-model="form.password" type="password" placeholder="Enter your password">
        <span v-if="errors.password" class="error-text">{{ errors.password }}</span>
      </div>
      <div class="field">
        <input v-model="form.retypePassword" type="password" placeholder="Retype your password">
        <span v-if="errors.retypePassword" class="error-text">{{ errors.retypePassword }}</span>
      </div>
      <span v-if="errors.general" class="error-text">{{ errors.general }}</span>
      <button type="submit">Create</button>
    </form>
    <p>Already have an account?</p>
    <RouterLink to="/login">Log In</RouterLink>
  </main>
</template>


<style scoped>
.Signup-page {
  display: flex;
  flex-direction: column;
  justify-items: center;
  align-items: center;
  min-height: 100vh;
}

.create-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.create-form input {
  padding: 0.5rem;
  border-radius: 0.5rem;
  border: none;
  outline: none;
}

.error-text {
  color: #dc2626;
  font-size: 0.85rem;
}
</style>
