import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', component: () => import('./pages/LandingPage.vue') },
  { path: '/masuk', redirect: '/dashboard' },
  { path: '/daftar', redirect: '/dashboard' },
  { path: '/lupa-sandi', redirect: '/dashboard' },
  { path: '/dashboard', component: () => import('./pages/DashboardPage.vue') },
  { path: '/deteksi', component: () => import('./pages/DetectPage.vue') },
  { path: '/hasil/terbaru', component: () => import('./pages/LiveResultPage.vue') },
  { path: '/hasil/:id', component: () => import('./pages/ResultPage.vue') },
  { path: '/riwayat', component: () => import('./pages/HistoryPage.vue') },
  { path: '/riwayat/:id', component: () => import('./pages/LiveResultPage.vue') },
  { path: '/penyakit', component: () => import('./pages/DiseasesPage.vue') },
  { path: '/penyakit/:slug', component: () => import('./pages/DiseaseDetailPage.vue') },
  { path: '/profil', redirect: '/dashboard' },
  // There is no account or admin authorization in guest mode.
  { path: '/admin/:pathMatch(.*)*', redirect: '/dashboard' },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (to) => (to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }),
})
