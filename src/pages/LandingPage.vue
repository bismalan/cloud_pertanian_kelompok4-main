<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import Icon from '../components/Icon.vue'
import Logo from '../components/Logo.vue'
import LeafArt from '../components/LeafArt.vue'
import { detections } from '../data'
import { scroll } from 'motion-v'
import { reduce } from '../motion'

const links = [['Fitur', '#fitur'], ['Cara Kerja', '#cara-kerja'], ['Deteksi', '#deteksi'], ['Cloud', '#cloud'], ['Riwayat', '#riwayat']]
const stats = [['< 5 dtk', 'Waktu analisis per foto'], ['Laptop & HP', 'Akses lewat browser'], ['0 instalasi', 'Model AI berjalan di cloud'], ['Tersimpan', 'Riwayat deteksi per akun']]
const features = [
  ['upload', 'Deteksi Tanaman', 'Unggah foto daun dari galeri atau kamera untuk dianalisis.'],
  ['cpu', 'Model AI', 'Image classification mengenali tanaman sehat atau jenis penyakitnya, lengkap dengan confidence score.'],
  ['book', 'Informasi Penyakit', 'Gejala, penyebab, dan karakteristik penyakit dari basis pengetahuan.'],
  ['bulb', 'Rekomendasi', 'Saran pencegahan dan penanganan awal yang sesuai hasil klasifikasi.'],
]
const steps = [
  ['Buka Website', 'Akses PlantCare AI dari laptop atau smartphone.'],
  ['Login / Registrasi', 'Buat akun agar hasil deteksi tersimpan.'],
  ['Unggah Foto Daun', 'Gambar dikirim ke server melalui website.'],
  ['Diproses di Cloud', 'Cloud server menjalankan image classification.'],
  ['Hasil Deteksi', 'Prediksi penyakit, informasi, dan rekomendasi.'],
  ['Tersimpan di Riwayat', 'Lihat kembali pemeriksaan sebelumnya kapan saja.'],
]
const cloud = [
  ['globe', 'Cloud Hosting', 'Menjalankan dan menampilkan website.'],
  ['server', 'Cloud Server', 'Memproses permintaan dan menghubungkan frontend dengan model AI.'],
  ['db', 'Cloud Database', 'Data akun, informasi penyakit, dan riwayat deteksi.'],
  ['cloud', 'Cloud Storage', 'Menyimpan gambar daun yang diunggah.'],
  ['cpu', 'Cloud AI Processing', 'Menjalankan model untuk menghasilkan prediksi.'],
]
const orbit = [
  ['upload', 'Unggah', 'right-[2%] top-[6%]', 'bg-dark text-white'],
  ['cpu', 'Analisis AI', 'right-[-2%] top-[34%]', 'bg-lime text-dark'],
  ['book', 'Informasi', 'right-[4%] top-[60%]', 'bg-dark text-white'],
  ['bulb', 'Rekomendasi', 'left-[24%] bottom-[2%]', 'bg-lime text-dark'],
]

// Landing demo: preview only, the result shown is a fixed sample.
const preview = ref('')
const showResult = ref(false)
function pick(e) {
  const f = e.target.files?.[0]
  if (!f || !f.type.startsWith('image/')) return
  if (preview.value) URL.revokeObjectURL(preview.value)
  preview.value = URL.createObjectURL(f)
  showResult.value = true
}
// Scroll-linked (Motion): progress bar, header shadow and hero parallax.
const bar = ref(), header = ref(), hero = ref()
let stopScroll

// Scrollspy: highlight the nav link of the section in view.
const active = ref('')
let spy
onMounted(() => {
  spy = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && (active.value = '#' + e.target.id)), { rootMargin: '-45% 0px -50% 0px' })
  links.forEach(([, href]) => spy.observe(document.querySelector(href)))
  if (reduce) return
  stopScroll = scroll((_, { y }) => {
    const h = Math.min(y.current / 120, 1), p = Math.min(y.current / 700, 1)
    bar.value.style.transform = `scaleX(${y.progress})`
    header.value.style.boxShadow = `0 8px 24px -16px rgba(13,31,21,${0.35 * h})`
    hero.value.style.transform = `translateY(${-60 * p}px) rotate(${-3 * p}deg)`
  })
})
onBeforeUnmount(() => {
  stopScroll?.()
  spy?.disconnect()
  if (preview.value) URL.revokeObjectURL(preview.value)
})
</script>

<template>
  <header ref="header" class="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
    <div ref="bar" class="absolute inset-x-0 bottom-[-1px] h-0.5 origin-left bg-lime" style="transform: scaleX(0)" aria-hidden="true" />
    <nav class="mx-auto flex h-18 max-w-[1160px] items-center justify-between gap-4 px-4" aria-label="Utama">
      <Logo />
      <div class="hidden gap-9 text-[15px] font-medium md:flex">
        <a v-for="[label, href] in links" :key="href" :href="href" class="transition-colors hover:text-leaf" :class="active === href && 'text-leaf'" :aria-current="active === href ? 'location' : undefined">{{ label }}</a>
      </div>
      <RouterLink to="/masuk" class="btn-dark !pr-2.5">Masuk <span class="grid size-7 place-items-center rounded-full bg-lime text-dark"><Icon name="chevron" :size="14" /></span></RouterLink>
    </nav>
  </header>

  <main>
    <!-- Hero -->
    <section class="mx-auto grid max-w-[1160px] items-center gap-10 px-4 pt-14 pb-10 lg:grid-cols-[600px_1fr]">
      <div v-reveal class="flex flex-col gap-6">
        <span class="tag w-fit rounded-lg border border-lime-border bg-lime-soft px-3 py-1">Deteksi penyakit tanaman berbasis AI</span>
        <h1 class="text-[clamp(36px,5vw,56px)] leading-[1.14] font-bold tracking-tight">Kenali Penyakit<br />Tanaman dari<br /><span class="text-leaf">Foto Daun</span></h1>
        <span class="h-1.5 w-72 rounded bg-lime/60" />
        <p class="max-w-[520px] text-[17px] leading-7 text-muted">Unggah foto daun, dan model AI di server cloud menganalisis bercak, warna, dan bentuknya. Kamu mendapat nama penyakit, tingkat keyakinan, dan saran penanganan awal dalam hitungan detik.</p>
        <div class="flex flex-wrap gap-3">
          <RouterLink to="/deteksi" class="btn-dark !h-[52px] !pr-3">Coba Deteksi <span class="grid size-7 place-items-center rounded-full bg-lime text-dark"><Icon name="chevron" :size="14" /></span></RouterLink>
          <a href="#cara-kerja" class="btn-ghost !h-[52px] !pr-3">Lihat Cara Kerja <span class="grid size-7 place-items-center rounded-full border-[1.5px] border-lime text-leaf"><Icon name="chevron" :size="14" /></span></a>
        </div>
      </div>
      <div v-reveal="150" class="relative mx-auto aspect-square w-full max-w-[500px]" aria-hidden="true">
        <div class="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#E6F3D3,#CFE6AE)]" />
        <div class="absolute inset-[2%] rounded-full border-[1.5px] border-dashed border-[#B9D98F]" />
        <div ref="hero" class="absolute top-[18%] left-[14%] w-[58%] rounded-[20px] bg-white p-3.5 shadow-[0_30px_60px_-20px_rgba(13,31,21,.35)]">
          <div class="aspect-[4/3] overflow-hidden rounded-[14px]"><LeafArt scan /></div>
          <div class="mt-3 flex items-center justify-between text-[13px]"><span class="text-muted">Tomat</span><span class="rounded-full bg-lime px-2.5 font-bold text-dark">94%</span></div>
          <div class="mt-1 flex items-center justify-between text-[13px]"><strong class="text-[15px]">Early Blight</strong><span class="text-muted">Terdeteksi</span></div>
        </div>
        <div v-for="[icon, label, pos, color] in orbit" :key="label" class="absolute flex items-center gap-2.5 text-sm font-semibold" :class="pos">
          <span class="grid size-13 place-items-center rounded-full shadow-[0_10px_24px_-8px_rgba(13,31,21,.5)]" :class="color"><Icon :name="icon" /></span>
          <span class="hidden sm:inline">{{ label }}</span>
        </div>
      </div>
    </section>

    <div class="mx-auto max-w-[1160px] px-4">
      <div v-reveal="250" class="card grid grid-cols-2 shadow-[0_10px_30px_-18px_rgba(13,31,21,.25)] md:grid-cols-4">
        <div v-for="([v, l], i) in stats" :key="v" class="px-6 py-5" :class="i && 'md:border-l md:border-line'">
          <strong class="block text-[26px] leading-tight">{{ v }}</strong>
          <small class="text-[13px] text-muted">{{ l }}</small>
        </div>
      </div>
    </div>

    <!-- Fitur -->
    <section id="fitur" class="mx-auto max-w-[1160px] scroll-mt-20 px-4 py-20 text-center">
      <div v-reveal>
      <span class="tag">Fitur</span>
      <h2 class="mt-2 text-[clamp(28px,3.4vw,38px)] font-bold">Semua yang Dibutuhkan Petani</h2>
      <p class="mx-auto mt-3 max-w-[560px] text-muted">Dari foto daun sampai langkah penanganan, tanpa perlu keahlian khusus.</p>
      </div>
      <div class="mt-11 grid gap-5 text-left sm:grid-cols-2 lg:grid-cols-4">
        <article v-for="([icon, title, text], i) in features" :key="title" v-reveal="i * 90" class="card flex flex-col gap-2.5 bg-gradient-to-b from-white to-[#F8FBF3] p-6">
          <span class="mb-2 grid size-14 place-items-center rounded-2xl bg-lime-soft text-leaf"><Icon :name="icon" :size="26" /></span>
          <h3 class="text-lg font-semibold">{{ title }}</h3>
          <p class="text-sm leading-[22px] text-muted">{{ text }}</p>
        </article>
      </div>
    </section>

    <!-- Cara kerja -->
    <section id="cara-kerja" class="mx-auto max-w-[1160px] scroll-mt-20 px-4 pb-20 text-center">
      <div v-reveal>
      <span class="tag">Cara Kerja</span>
      <h2 class="mt-2 text-[clamp(28px,3.4vw,38px)] font-bold">Dari Foto ke Diagnosis</h2>
      <p class="mx-auto mt-3 max-w-[560px] text-muted">Enam langkah, semua pemrosesan berat terjadi di server cloud.</p>
      </div>
      <ol class="mt-11 grid gap-5 text-left md:grid-cols-3">
        <li v-for="([title, text], i) in steps" :key="title" v-reveal="(i % 3) * 90" class="flex gap-4 rounded-[18px] p-6" :class="i === 3 ? 'bg-dark text-white' : 'card'">
          <span class="grid size-10 shrink-0 place-items-center rounded-full font-bold" :class="i === 3 ? 'bg-lime text-dark' : 'bg-dark text-lime'">{{ i + 1 }}</span>
          <span>
            <span class="block text-lg font-semibold">{{ title }}</span>
            <span class="mt-1 block text-sm leading-[22px]" :class="i === 3 ? 'text-[#B8C9BD]' : 'text-muted'">{{ text }}</span>
          </span>
        </li>
      </ol>
    </section>

    <!-- Demo deteksi -->
    <section id="deteksi" class="mx-auto max-w-[1160px] scroll-mt-20 px-4 pb-18">
      <div v-reveal class="text-center">
        <span class="tag">Halaman Deteksi</span>
        <h2 class="mt-2 text-[clamp(28px,3.4vw,38px)] font-bold">Coba Sekarang</h2>
        <p class="mx-auto mt-3 max-w-[560px] text-muted">Pilih foto daun untuk melihat tampilan hasil. Ini pratinjau, hasilnya contoh.</p>
      </div>
      <div class="mt-11 grid gap-6 md:grid-cols-2">
        <div v-reveal class="card flex flex-col gap-3 p-6">
          <label class="relative grid min-h-[320px] flex-1 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#C6DDA6] bg-lime-soft text-center">
            <input type="file" accept="image/*" class="absolute inset-0 cursor-pointer opacity-0" aria-label="Pilih foto daun" @change="pick" />
            <img v-if="preview" :src="preview" alt="Foto daun yang diunggah" class="absolute inset-0 size-full object-cover" />
            <span v-else class="flex flex-col items-center gap-2.5 p-6">
              <span class="grid size-15 place-items-center rounded-full bg-dark text-lime"><Icon name="upload" :size="22" /></span>
              <strong>Klik atau tarik foto daun ke sini</strong>
              <span class="text-sm text-muted">JPG atau PNG, maks. 5 MB</span>
            </span>
          </label>
          <p class="text-[13px] text-muted">Tips: foto satu daun, cahaya terang, latar polos.</p>
        </div>
        <div v-reveal="120" class="card p-7" aria-live="polite">
          <div v-if="!showResult" class="flex h-full flex-col items-center justify-center gap-3 py-16 text-muted">
            <Icon name="leaf" :size="40" class="text-lime" /> Hasil analisis akan muncul di sini.
          </div>
          <div v-else class="flex flex-col gap-3.5">
            <span class="pill-sick w-fit">Penyakit terdeteksi</span>
            <h3 class="text-2xl font-bold">Early Blight (Bercak Kering)</h3>
            <dl class="grid grid-cols-[110px_1fr] gap-x-3 gap-y-2 text-[15px]">
              <dt class="text-muted">Tanaman</dt><dd class="font-semibold">Tomat</dd>
              <dt class="text-muted">Penyebab</dt><dd class="font-semibold">Jamur <em>Alternaria solani</em></dd>
              <dt class="text-muted">Gejala</dt><dd class="font-semibold">Bercak cokelat bercincin konsentris, daun menguning</dd>
            </dl>
            <div class="flex justify-between text-sm"><span class="text-muted">Confidence</span><strong>94%</strong></div>
            <div class="h-2.5 rounded-full bg-lime-soft"><div class="h-full w-[94%] rounded-full bg-lime" /></div>
            <div class="flex gap-3 rounded-[14px] bg-lime-soft p-4 text-sm">
              <span class="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-dark"><Icon name="bulb" :size="18" /></span>
              <p><strong>Rekomendasi awal</strong><br />Pangkas daun yang terinfeksi, hindari menyiram dari atas daun, dan jaga jarak tanam agar sirkulasi udara baik.</p>
            </div>
            <RouterLink to="/daftar" class="btn-dark w-fit">Daftar untuk menyimpan hasil</RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- Banner -->
    <div class="mx-auto max-w-[1160px] px-4">
      <div v-reveal class="flex items-center justify-between gap-6 overflow-hidden rounded-3xl bg-gradient-to-r from-dark via-[#173A22] to-dark-2 px-6 py-10 md:px-14 md:py-12">
        <div class="max-w-[640px]">
          <h2 class="text-[clamp(26px,3vw,34px)] font-bold text-white">Tanpa Install, Tanpa Spek Tinggi</h2>
          <p class="mt-3 mb-6 leading-[26px] text-[#C4D4C8]">Model AI butuh komputasi besar. Dengan cloud, semua pemrosesan pindah ke server, jadi HP biasa pun cukup.</p>
          <a href="#cloud" class="btn-lime !pr-2.5">Lihat Arsitektur Cloud <span class="grid size-7 place-items-center rounded-full bg-dark text-lime"><Icon name="chevron" :size="14" /></span></a>
        </div>
        <Icon name="cloud" :size="180" class="hidden shrink-0 text-lime md:block" />
      </div>
    </div>

    <!-- Cloud -->
    <section id="cloud" class="mx-auto max-w-[1160px] scroll-mt-20 px-4 py-20">
      <div v-reveal>
      <span class="tag">Penerapan Cloud Computing</span>
      <div class="flex flex-wrap items-end justify-between gap-6">
        <h2 class="mt-2 text-[clamp(28px,3.4vw,38px)] font-bold">Lima Komponen Cloud</h2>
        <p class="max-w-[380px] leading-[26px] text-muted">Pengolahan gambar, penyimpanan data, dan akun berjalan online.</p>
      </div>
      </div>
      <div v-reveal="100" class="mt-8 grid overflow-hidden rounded-[22px] bg-dark text-white sm:grid-cols-2 lg:grid-cols-5">
        <div v-for="([icon, title, text], i) in cloud" :key="title" class="border-[#24402E] px-6 py-7" :class="i && 'border-t lg:border-t-0 lg:border-l'">
          <Icon :name="icon" :size="30" class="mb-3.5 text-lime" />
          <h3 class="font-semibold">{{ title }}</h3>
          <p class="mt-1.5 text-[13px] leading-5 text-sage">{{ text }}</p>
        </div>
      </div>
    </section>

    <!-- Riwayat -->
    <section id="riwayat" class="mx-auto max-w-[1160px] scroll-mt-20 px-4 pb-16">
      <div v-reveal>
      <span class="tag">Riwayat Deteksi</span>
      <h2 class="mt-2 text-[clamp(28px,3.4vw,38px)] font-bold">Pemeriksaan Sebelumnya</h2>
      </div>
      <div v-reveal="100" class="card mt-6 overflow-x-auto px-3 py-2 sm:px-6">
        <table class="w-full text-left text-sm sm:min-w-[560px]">
          <thead><tr class="border-b border-line text-muted"><th class="hidden px-3 py-3 font-semibold sm:table-cell">Tanggal</th><th class="px-3 py-3 font-semibold">Tanaman</th><th class="px-3 font-semibold">Hasil</th><th class="hidden px-3 font-semibold sm:table-cell">Confidence</th><th class="px-3 font-semibold">Status</th></tr></thead>
          <tbody>
            <tr v-for="d in detections.slice(0, 4)" :key="d.id" class="border-b border-line last:border-0">
              <td class="hidden px-3 py-3.5 sm:table-cell">{{ d.date.split(',')[0] }}</td><td class="px-3 py-3.5">{{ d.plant }}<span class="block text-xs text-faint sm:hidden">{{ d.date.split(',')[0] }}</span></td><td class="px-3">{{ d.result }}</td><td class="hidden px-3 sm:table-cell">{{ d.confidence }}%</td>
              <td class="px-3"><span :class="d.healthy ? 'pill-ok' : 'pill-sick'">{{ d.healthy ? 'Sehat' : 'Sakit' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="mx-auto max-w-[1160px] px-4">
      <div v-reveal class="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-lime-border bg-lime-soft px-6 py-5">
        <div class="flex items-center gap-3.5">
          <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-lime text-dark"><Icon name="shield" :size="22" /></span>
          <div><strong>Siap memeriksa kesehatan tanamanmu?</strong><br /><span class="text-sm text-muted">Daftar gratis dan simpan semua hasil deteksi.</span></div>
        </div>
        <RouterLink to="/daftar" class="btn-dark !pr-2.5">Daftar Sekarang <span class="grid size-7 place-items-center rounded-full bg-lime text-dark"><Icon name="chevron" :size="14" /></span></RouterLink>
      </div>
    </div>
  </main>

  <footer class="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-4 pt-8 pb-12 text-sm">
    <Logo />
    <div class="flex gap-6 font-medium"><a v-for="[label, href] in links.slice(0, 4)" :key="href" :href="href">{{ label }}</a></div>
    <span class="text-muted">Kelompok 4 · Teknologi Pertanian</span>
  </footer>
</template>
