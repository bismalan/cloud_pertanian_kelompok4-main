import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  { path: '/', component: () => import('./pages/LandingPage.vue') },
  { path: '/masuk', component: () => import('./pages/LoginPage.vue') },
  { path: '/daftar', component: () => import('./pages/RegisterPage.vue') },
  { path: '/lupa-sandi', component: () => import('./pages/ForgotPage.vue') },
  { path: '/dashboard', component: () => import('./pages/DashboardPage.vue') },
  { path: '/deteksi', component: () => import('./pages/DetectPage.vue') },
  { path: '/hasil/terbaru', component: () => import('./pages/LiveResultPage.vue') },
  { path: '/hasil/:id', component: () => import('./pages/ResultPage.vue') },
  { path: '/riwayat', component: () => import('./pages/HistoryPage.vue') },
  { path: '/riwayat/:id', component: () => import('./pages/LiveResultPage.vue') },
  { path: '/penyakit', component: () => import('./pages/DiseasesPage.vue') },
  { path: '/penyakit/:slug', component: () => import('./pages/DiseaseDetailPage.vue') },
  { path: '/profil', component: () => import('./pages/ProfilePage.vue') },
  // shortcut: no auth guard (the app has no auth yet); add a role check here once login hits the API.
  { path: '/admin', component: () => import('./pages/admin/AdminDashboardPage.vue') },
  { path: '/admin/pengguna', component: () => import('./pages/admin/AdminUsersPage.vue') },
  { path: '/admin/penyakit', component: () => import('./pages/admin/AdminDiseasesPage.vue') },
  { path: '/admin/penyakit/baru', component: () => import('./pages/admin/AdminDiseaseFormPage.vue') },
  { path: '/admin/penyakit/:slug', component: () => import('./pages/admin/AdminDiseaseFormPage.vue') },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export default createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: (to) => (to.hash ? { el: to.hash, behavior: 'smooth' } : { top: 0 }),
})
