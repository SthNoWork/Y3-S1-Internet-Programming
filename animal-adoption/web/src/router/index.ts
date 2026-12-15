import AccountView from '@/views/AccountView.vue'
import HomeView from '@/views/HomeView.vue'
import LogInView from '@/views/LogInView.vue'
import ManageView from '@/views/ManageView.vue'
import MapView from '@/views/MapView.vue'
import SearchView from '@/views/SearchView.vue'
import SignUpView from '@/views/SignUpView.vue'
import { useAdoptionStore } from '@/stores/adoptionStore'

import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/home',
    },
    {
      path: '/home',
      component: HomeView,
    },
    {
      path: '/search',
      component: SearchView,
    },
    {
      path: '/map',
      component: MapView,
    },
    {
      path: '/account/:id?',
      component: AccountView,
    },
    {
      path: '/manage',
      component: ManageView,
      meta: { requiresAuth: true },
    },
    {
      path: '/signup',
      component: SignUpView,
      meta: { guestOnly: true },
    },
    {
      path: '/login',
      component: LogInView,
      meta: { guestOnly: true },
    },
  ],
})

router.beforeEach(async (to) => {
  const store = useAdoptionStore()
  await store.initAuth()

  if (to.meta.requiresAuth && !store.isAuthenticated) {
    return '/login'
  }
  if (to.meta.guestOnly && store.isAuthenticated) {
    return '/account'
  }
  return true
})

export default router
