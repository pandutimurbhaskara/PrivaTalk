import { Translations } from "./en"

const id: Translations = {
  common: {
    ok: "Oke",
    cancel: "Batal",
    delete: "Hapus",
    back: "Kembali",
    learnMore: "Pelajari lebih lanjut",
  },
  tabs: {
    home: "Beranda",
    speech: "Suara",
    chat: "Obrolan",
    explore: "Jelajahi",
    settings: "Pengaturan",
    resources: "Sumber Daya",
  },
  speechScreen: {
    title: "Suara",
    subtitle: "AI suara lokal",
    tts: "Teks ke Suara",
    ttsDescription: "Ubah teks menjadi ucapan natural menggunakan Kokoro",
    stt: "Suara ke Teks",
    sttDescription: "Transkripsi audio menggunakan Whisper",
    comingSoon: "Segera hadir",
  },
  speechTtsScreen: {
    title: "Teks ke Suara",
    modelLabel: "Model",
    voiceLabel: "Suara",
    inputLabel: "Teks untuk disintesis",
    inputPlaceholder: "Ketik sesuatu untuk diucapkan...",
    generateBtn: "Hasilkan & Putar",
    playingBtn: "Memutar...",
    generatingBtn: "Menghasilkan...",
    statusReady: "Siap",
    statusLoading: "Memuat model...",
  },
  chatScreen: {
    title: "Obrolan",
    newChat: "Baru",
    newChatTitle: "Obrolan Baru",
    emptyTitle: "Belum ada percakapan",
    emptySubtitle: "Mulai obrolan baru untuk mencoba model AI lokal Anda",
    emptyChat: "Ada yang bisa saya bantu?",
    noPreview: "Tidak ada pesan",
    deleteTitle: "Hapus percakapan",
    deleteMessage: "Hapus \"{{title}}\"?",
    loadingModel: "Memuat model",
    noModelsTitle: "Tidak ada model",
    noModelsMessage: "Unduh model LLM dari tab Sumber Daya terlebih dahulu.",
    noModelsInline: "Tidak ada model LLM yang diunduh.",
    goToResources: "Ke Sumber Daya",
    inputPlaceholder: "Pesan...",
  },
  resourcesScreen: {
    title: "Sumber Daya",
    subtitle: "Model AI lokal",
    textToSpeech: "Teks ke Suara",
    textToSpeechDescription: "Model Kokoro TTS untuk sintesis suara offline",
    languageModel: "Model Bahasa",
    languageModelDescription: "LLM lokal untuk chat AI privat",
  },
  llmScreen: {
    title: "Model Bahasa",
    modelLabel: "Pilih Model",
    statusReady: "Siap",
    download: "Unduh",
    modelSmolLM135M: "SmolLM2 135M",
    modelSmolLM135MSize: "~535 MB",
    modelSmolLM360M: "SmolLM2 360M",
    modelSmolLM360MSize: "~1.3 GB",
    modelQwen3_06B: "Qwen3 0.6B",
    modelQwen3_06BSize: "~900 MB",
    modelLlama1B: "Llama 3.2 1B",
    modelLlama1BSize: "~1.1 GB",
  },
  ttsScreen: {
    title: "Teks ke Suara",
    modelLabel: "Pilih Model",
    downloadProgress: "Progres Unduhan",
    statusReady: "Siap",
    statusDownloading: "Mengunduh",
    statusError: "Error",
    download: "Unduh",
    modelSmall: "Kokoro Kecil",
    modelMedium: "Kokoro Sedang",
    modelSmallSize: "~60 MB",
    modelMediumSize: "~120 MB",
  },
  settingsScreen: {
    title: "Pengaturan",
    language: "Bahasa",
    languageEn: "Inggris",
    languageId: "Indonesia",
  },
  homeScreen: {
    welcome: "Selamat datang!",
    step1Title: "Langkah 1: Coba",
    step1Description:
      "Edit app/(tabs)/index.tsx untuk melihat perubahan. Tekan {{devKey}} untuk membuka alat pengembang.",
    step2Title: "Langkah 2: Jelajahi",
    step2Description:
      "Ketuk tab Jelajahi untuk mempelajari lebih lanjut tentang apa yang ada di aplikasi awal ini.",
    step3Title: "Langkah 3: Mulai dari awal",
    step3Description:
      "Saat siap, jalankan npm run reset-project untuk mendapatkan direktori app yang baru. Ini akan memindahkan app saat ini ke app-example.",
  },
  exploreScreen: {
    title: "Jelajahi",
    subtitle: "Aplikasi ini menyertakan contoh kode untuk membantu Anda memulai.",
    fileBasedRouting: "Perutean berbasis file",
    fileBasedRoutingDescription:
      "Aplikasi ini memiliki dua layar: app/(tabs)/index.tsx dan app/(tabs)/explore.tsx",
    fileBasedRoutingLayout:
      "File layout di app/(tabs)/_layout.tsx menyiapkan navigator tab.",
    multiPlatform: "Dukungan Android, iOS, dan web",
    multiPlatformDescription:
      "Anda dapat membuka proyek ini di Android, iOS, dan web. Untuk membuka versi web, tekan w di terminal yang menjalankan proyek ini.",
    images: "Gambar",
    imagesDescription:
      "Untuk gambar statis, Anda dapat menggunakan sufiks @2x dan @3x untuk menyediakan file untuk kepadatan layar yang berbeda",
    lightDarkMode: "Komponen mode terang dan gelap",
    lightDarkModeDescription:
      "Template ini memiliki dukungan mode terang dan gelap. Hook useColorScheme() memungkinkan Anda memeriksa skema warna pengguna saat ini dan menyesuaikan warna UI.",
    animations: "Animasi",
    animationsDescription:
      "Template ini menyertakan contoh komponen animasi. Komponen components/hello-wave.tsx menggunakan library react-native-reanimated yang powerful untuk membuat animasi lambaian tangan.",
    animationsIosDescription:
      "Komponen components/parallax-scroll-view.tsx memberikan efek paralaks untuk gambar header.",
  },
}

export default id
