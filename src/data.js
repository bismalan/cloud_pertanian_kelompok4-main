import { reactive } from 'vue'

// Sample data matching the design. Replace with API calls to the cloud server.

export const user = {
  name: 'Budi Santoso',
  initials: 'BS',
  email: 'budi.santoso@email.com',
  phone: '0812-3456-7890',
  location: 'Malang, Jawa Timur',
  joined: 'Okt 2026',
}

export const detections = [
  { id: 24, plant: 'Tomat', result: 'Early Blight', slug: 'early-blight', healthy: false, confidence: 94, date: '20 Nov 2026, 09.14', leaf: '#7A6A2A', duration: '3,2 detik', others: [['Late Blight', 4], ['Septoria Leaf Spot', 2]] },
  { id: 23, plant: 'Cabai', result: 'Sehat', healthy: true, confidence: 97, date: '18 Nov 2026, 16.40', leaf: '#5F9E33', duration: '2,8 detik', others: [['Bercak Daun Cercospora', 2], ['Virus Kuning', 1]] },
  { id: 22, plant: 'Kentang', result: 'Late Blight', slug: 'late-blight', healthy: false, confidence: 88, date: '15 Nov 2026, 07.55', leaf: '#6B5A2E', duration: '3,5 detik', others: [['Early Blight', 9], ['Sehat', 3]] },
  { id: 21, plant: 'Jagung', result: 'Karat Daun', slug: 'karat-daun', healthy: false, confidence: 91, date: '12 Nov 2026, 10.02', leaf: '#A0782A', duration: '3,0 detik', others: [['Hawar Daun', 6], ['Sehat', 3]] },
  { id: 20, plant: 'Tomat', result: 'Sehat', healthy: true, confidence: 95, date: '10 Nov 2026, 08.30', leaf: '#5F9E33', duration: '2,9 detik', others: [['Early Blight', 3], ['Septoria Leaf Spot', 2]] },
  { id: 19, plant: 'Padi', result: 'Blas Daun', slug: 'blas-daun', healthy: false, confidence: 86, date: '7 Nov 2026, 15.12', leaf: '#8A7A3A', duration: '3,4 detik', others: [['Hawar Daun Bakteri', 10], ['Sehat', 4]] },
  { id: 18, plant: 'Cabai', result: 'Sehat', healthy: true, confidence: 93, date: '3 Nov 2026, 11.47', leaf: '#5F9E33', duration: '2,7 detik', others: [['Virus Kuning', 5], ['Bercak Daun Cercospora', 2]] },
]

export const findDetection = (id) => detections.find((d) => d.id === Number(id))

// Shown on the result page when the plant is healthy.
export const healthyInfo = {
  info: [
    ['Warna', 'Hijau merata dari pangkal sampai ujung daun, tanpa bercak atau perubahan warna.'],
    ['Bentuk', 'Daun utuh, tidak keriting, tidak berlubang, dan tepinya rata.'],
    ['Permukaan', 'Tidak ada serbuk, lapisan jamur, atau bintik serangga.'],
  ],
  treatment: ['Siram pagi atau sore di pangkal batang.', 'Beri pupuk sesuai fase tumbuh, jangan berlebihan nitrogen.', 'Periksa ulang tiap 1–2 minggu, terutama saat musim hujan.'],
  prevention: ['Daun yang mulai menguning dari tepi.', 'Kutu daun atau thrips di balik daun.', 'Tanaman tetangga yang sudah bergejala.'],
}

// reactive so admin edits (/admin/penyakit) show up on the user pages right away.
// shortcut: lives in memory only, edits vanish on reload; save to the cloud API once it exists.
export const diseases = reactive([
  {
    slug: 'early-blight', name: 'Early Blight', alias: 'Bercak Kering', latin: 'Alternaria solani', plant: 'Tomat', type: 'Jamur', severity: 'Sedang',
    leaf: '#7A6A2A', band: '#E6F0D6',
    short: 'Bercak cokelat bercincin konsentris pada daun tua.',
    about: 'Penyakit jamur yang umum pada tomat dan kentang. Menyerang daun tua lebih dulu, lalu naik ke daun muda, batang, dan buah bila tidak ditangani.',
    symptoms: ['Bercak cokelat bulat dengan cincin konsentris.', 'Jaringan di sekitar bercak menguning.', 'Muncul dulu di daun tua bagian bawah.', 'Daun parah mengering lalu gugur.'],
    cause: 'Spora jamur Alternaria solani bertahan di sisa tanaman dan tanah. Spora terbawa percikan air hujan, angin, alat pertanian, dan tangan.',
    triggers: ['Suhu 24–29°C', 'Kelembapan tinggi', 'Daun basah lama'],
    info: [
      ['Gejala', 'Bercak cokelat dengan cincin konsentris seperti papan target, mulai dari daun tua di bagian bawah. Daun di sekitar bercak menguning lalu gugur.'],
      ['Penyebab', 'Jamur Alternaria solani. Menyebar lewat percikan air, angin, dan sisa tanaman yang terinfeksi di tanah.'],
      ['Karakteristik', 'Berkembang cepat saat cuaca hangat dan lembap (24–29°C). Bisa menyerang batang dan buah bila dibiarkan.'],
    ],
    treatment: ['Pangkas dan buang daun yang bergejala, jangan dikompos.', 'Semprot fungisida berbahan aktif mankozeb atau klorotalonil sesuai dosis label.', 'Ulangi pemeriksaan 5–7 hari lagi.'],
    prevention: ['Siram di pangkal batang, bukan dari atas daun.', 'Beri jarak tanam agar sirkulasi udara baik.', 'Rotasi tanaman, hindari menanam tomat di lahan yang sama tiap musim.'],
    similar: ['late-blight', 'septoria'],
  },
  {
    slug: 'late-blight', name: 'Late Blight', alias: 'Busuk Daun', latin: 'Phytophthora infestans', plant: 'Kentang', type: 'Jamur air', severity: 'Tinggi',
    leaf: '#6B5A2E', band: '#E3EBDD',
    short: 'Bercak basah gelap yang meluas cepat saat cuaca lembap.',
    about: 'Penyakit paling merusak pada kentang dan tomat. Dalam cuaca sejuk dan lembap, satu lahan bisa rusak dalam hitungan hari.',
    symptoms: ['Bercak hijau gelap kebasahan di tepi atau ujung daun.', 'Bercak cepat meluas menjadi cokelat kehitaman.', 'Lapisan putih seperti beludru di balik daun saat lembap.', 'Batang dan umbi ikut membusuk.'],
    cause: 'Organisme mirip jamur Phytophthora infestans. Spora menyebar lewat angin, percikan air, dan umbi bibit yang sudah terinfeksi.',
    triggers: ['Suhu 15–22°C', 'Kelembapan > 90%', 'Kabut dan embun'],
    info: [
      ['Gejala', 'Bercak basah hijau gelap yang cepat berubah cokelat kehitaman. Muncul lapisan putih di balik daun saat lembap.'],
      ['Penyebab', 'Phytophthora infestans. Menyebar lewat angin, percikan air, dan umbi bibit yang terinfeksi.'],
      ['Karakteristik', 'Paling ganas saat cuaca sejuk dan sangat lembap. Bisa merusak seluruh tanaman dalam beberapa hari.'],
    ],
    treatment: ['Cabut dan musnahkan tanaman yang parah, jauhkan dari lahan.', 'Semprot fungisida berbahan aktif mankozeb atau metalaksil sesuai dosis label.', 'Periksa tanaman sekitar setiap 2–3 hari.'],
    prevention: ['Gunakan umbi bibit bersertifikat.', 'Atur jarak tanam dan buat bedengan agar air tidak menggenang.', 'Hindari penyiraman dari atas saat sore hari.'],
    similar: ['early-blight', 'septoria'],
  },
  {
    slug: 'karat-daun', name: 'Karat Daun', alias: 'Karat Jagung', latin: 'Puccinia spp.', plant: 'Jagung', type: 'Jamur', severity: 'Sedang',
    leaf: '#A0782A', band: '#F3EBD8',
    short: 'Bintik oranye kecokelatan seperti serbuk karat di permukaan daun.',
    about: 'Penyakit jamur pada jagung yang mengurangi luas daun hijau sehingga pengisian tongkol tidak maksimal.',
    symptoms: ['Bintik kecil menonjol berwarna oranye sampai cokelat.', 'Serbuk seperti karat menempel di jari saat diusap.', 'Muncul di kedua sisi daun.', 'Daun menguning dan mengering lebih cepat.'],
    cause: 'Jamur Puccinia. Spora sangat ringan dan terbawa angin hingga jarak jauh.',
    triggers: ['Cuaca hangat', 'Embun pagi', 'Kelembapan tinggi'],
    info: [
      ['Gejala', 'Bintik oranye kecokelatan menonjol di kedua sisi daun, meninggalkan serbuk saat diusap.'],
      ['Penyebab', 'Jamur Puccinia yang sporanya terbawa angin.'],
      ['Karakteristik', 'Berkembang saat hangat dan lembap. Serangan berat menurunkan hasil tongkol.'],
    ],
    treatment: ['Buang daun bawah yang terserang berat.', 'Semprot fungisida berbahan aktif mankozeb atau azoksistrobin sesuai label.', 'Pantau perkembangan bintik setiap minggu.'],
    prevention: ['Tanam varietas tahan karat.', 'Tanam serempak dengan lahan sekitar.', 'Rotasi dengan tanaman bukan serealia.'],
    similar: ['blas-daun'],
  },
  {
    slug: 'blas-daun', name: 'Blas Daun', alias: 'Blast', latin: 'Pyricularia oryzae', plant: 'Padi', type: 'Jamur', severity: 'Tinggi',
    leaf: '#8A7A3A', band: '#E6F0D6',
    short: 'Bercak belah ketupat abu-abu dengan tepi cokelat.',
    about: 'Penyakit utama padi di Indonesia. Bisa menyerang daun, buku batang, dan leher malai sehingga gabah hampa.',
    symptoms: ['Bercak belah ketupat dengan pusat abu-abu.', 'Tepi bercak cokelat kemerahan.', 'Bercak menyatu sehingga daun mengering.', 'Leher malai busuk dan patah (blas leher).'],
    cause: 'Jamur Pyricularia oryzae. Spora terbawa angin dan bertahan di jerami serta benih.',
    triggers: ['Kelembapan tinggi', 'Pupuk nitrogen berlebih', 'Embun lama'],
    info: [
      ['Gejala', 'Bercak belah ketupat abu-abu bertepi cokelat pada daun padi.'],
      ['Penyebab', 'Jamur Pyricularia oryzae dari jerami, benih, dan angin.'],
      ['Karakteristik', 'Diperparah pupuk nitrogen berlebih dan embun lama.'],
    ],
    treatment: ['Kurangi pupuk nitrogen selama serangan.', 'Semprot fungisida berbahan aktif trisiklazol sesuai label.', 'Ulangi pemantauan menjelang keluar malai.'],
    prevention: ['Tanam varietas tahan blas.', 'Pemupukan nitrogen berimbang.', 'Benamkan atau musnahkan jerami terinfeksi.'],
    similar: ['karat-daun'],
  },
  {
    slug: 'septoria', name: 'Septoria Leaf Spot', alias: 'Bercak Septoria', latin: 'Septoria lycopersici', plant: 'Tomat', type: 'Jamur', severity: 'Sedang',
    leaf: '#7F6B35', band: '#E6F0D6',
    short: 'Bintik kecil abu-abu bertepi gelap di daun bagian bawah.',
    about: 'Penyakit daun tomat yang menyebabkan daun bawah rontok sehingga buah terpapar sinar matahari langsung.',
    symptoms: ['Bintik bulat kecil berpusat abu-abu.', 'Tepi bintik cokelat gelap.', 'Titik hitam kecil di tengah bintik.', 'Daun bawah menguning dan rontok.'],
    cause: 'Jamur Septoria lycopersici dari sisa tanaman. Menyebar lewat percikan air dan alat kerja.',
    triggers: ['Cuaca hangat', 'Hujan sering', 'Daun basah lama'],
    info: [
      ['Gejala', 'Bintik kecil abu-abu bertepi gelap, mulai dari daun bawah.'],
      ['Penyebab', 'Jamur Septoria lycopersici yang menyebar lewat percikan air.'],
      ['Karakteristik', 'Berkembang saat hangat dan sering hujan. Daun bawah cepat rontok.'],
    ],
    treatment: ['Pangkas daun bawah yang bergejala.', 'Semprot fungisida berbahan aktif klorotalonil atau mankozeb sesuai label.', 'Bersihkan alat setelah dipakai.'],
    prevention: ['Pasang mulsa untuk mencegah percikan tanah.', 'Rotasi tanaman 2–3 musim.', 'Hindari membasahi daun saat menyiram.'],
    similar: ['early-blight', 'late-blight'],
  },
  {
    slug: 'virus-kuning', name: 'Virus Kuning', alias: 'Gemini', latin: 'Begomovirus', plant: 'Cabai', type: 'Virus', severity: 'Tinggi',
    leaf: '#C9B53B', band: '#F5F1D8',
    short: 'Daun menguning, keriting, dan tanaman tumbuh kerdil.',
    about: 'Penyakit virus pada cabai yang ditularkan kutu kebul. Tanaman yang terinfeksi tidak bisa disembuhkan.',
    symptoms: ['Daun muda menguning terang.', 'Daun keriting dan mengecil.', 'Tanaman kerdil.', 'Bunga rontok, buah sedikit.'],
    cause: 'Begomovirus yang ditularkan kutu kebul (Bemisia tabaci) dari tanaman sakit ke tanaman sehat.',
    triggers: ['Populasi kutu kebul tinggi', 'Musim kemarau', 'Gulma inang di sekitar'],
    info: [
      ['Gejala', 'Daun muda menguning, keriting, dan tanaman kerdil.'],
      ['Penyebab', 'Begomovirus yang dibawa kutu kebul.'],
      ['Karakteristik', 'Tidak bisa disembuhkan. Pengendalian berfokus pada kutu kebul.'],
    ],
    treatment: ['Cabut dan musnahkan tanaman bergejala.', 'Pasang perangkap kuning untuk kutu kebul.', 'Gunakan insektisida sesuai anjuran bila populasi tinggi.'],
    prevention: ['Gunakan bibit sehat dari persemaian berkelambu.', 'Tanam jagung sebagai tanaman pembatas.', 'Bersihkan gulma di sekitar lahan.'],
    similar: [],
  },
])

export const findDisease = (slug) => diseases.find((d) => d.slug === slug)

export const notifications = [
  { id: 1, unread: true, kind: 'alert', title: 'Hasil deteksi siap', body: 'Tomat terdeteksi Early Blight (94%). Lihat rekomendasi penanganan.', time: '2 menit lalu', to: '/hasil/24' },
  { id: 2, unread: true, kind: 'clock', title: 'Waktunya periksa ulang', body: 'Sudah 7 hari sejak kentang terdeteksi Late Blight. Foto lagi daunnya.', time: '1 jam lalu', to: '/deteksi' },
  { id: 3, unread: false, kind: 'check', title: 'Tanaman sehat', body: 'Cabai dinyatakan sehat dengan confidence 97%.', time: '3 hari lalu', to: '/riwayat/23' },
  { id: 4, unread: false, kind: 'book', title: 'Info baru: Blas Daun', body: 'Panduan penanganan blas pada padi sudah tersedia.', time: '5 hari lalu', to: '/penyakit/blas-daun' },
]

// Admin sample data.
export const adminStats = [
  { label: 'Total pengguna', value: 1284, note: '+48 minggu ini', tone: 'text-leaf' },
  { label: 'Total deteksi', value: 8912, note: '+612 minggu ini', tone: 'text-leaf' },
  { label: 'Terindikasi penyakit', value: 3297, note: '37% dari deteksi', tone: 'text-danger' },
]

export const weeklyDetections = [
  ['Sen', 82, 31], ['Sel', 96, 40], ['Rab', 74, 22], ['Kam', 118, 47], ['Jum', 103, 35], ['Sab', 61, 19], ['Min', 78, 26],
] // [hari, total, sakit]

export const adminUsers = [
  { id: 1, name: 'Budi Santoso', email: 'budi.santoso@email.com', location: 'Malang', detections: 24, joined: 'Okt 2026', active: true },
  { id: 2, name: 'Siti Rahma', email: 'siti.rahma@email.com', location: 'Bogor', detections: 57, joined: 'Agu 2026', active: true },
  { id: 3, name: 'Agus Wijaya', email: 'agus.w@email.com', location: 'Brebes', detections: 112, joined: 'Mei 2026', active: true },
  { id: 4, name: 'Dewi Lestari', email: 'dewi.lestari@email.com', location: 'Lembang', detections: 9, joined: 'Nov 2026', active: true },
  { id: 5, name: 'Rudi Hartono', email: 'rudi.h@email.com', location: 'Karawang', detections: 0, joined: 'Nov 2026', active: false },
  { id: 6, name: 'Nur Aini', email: 'nuraini@email.com', location: 'Jember', detections: 38, joined: 'Jul 2026', active: true },
  { id: 7, name: 'Hendra Saputra', email: 'hendra.s@email.com', location: 'Garut', detections: 3, joined: 'Sep 2026', active: false },
]
