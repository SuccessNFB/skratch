import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Prospeksi untuk firma rekrutmen dan headhunter"),
    description:
      "Kampanye email, LinkedIn, dan WhatsApp, tindak lanjut, serta balasan tersortir untuk firma rekrutmen dan headhunter.",
    ogAlt: "Tampilan Analytics ICEKEY: prospek, kampanye, balasan, janji temu, dan tindak lanjut.",
  },
  schema: {
    serviceName: "Prospeksi penjualan dan tindak lanjut mandat untuk firma rekrutmen dan headhunter",
    serviceType: "Prospeksi penjualan dan tindak lanjut mandat",
    serviceDescription:
      "ICEKEY mengelola prospeksi firma rekrutmen dan headhunter: kampanye email, LinkedIn, dan WhatsApp, tindak lanjut, pemantauan janji temu, serta balasan yang sudah disortir. Prospeksi menambah pengambil keputusan terverifikasi sesuai permintaan.",
    audience: "Firma rekrutmen dan headhunter",
    offerMonthly: "Langganan bulanan",
    offerQuarterly: "Langganan triwulanan (−30%)",
    offerSetup: "Penyiapan",
    home: "Beranda",
    pricing: "Harga",
  },
  selectorLabel: "Ganti bahasa",
  selectorClose: "Tutup",
  languagePalette: {
    searchPlaceholder: "Cari bahasa…",
    regionsLabel: "Wilayah",
    languagesLabel: "Bahasa",
    all: "Semua",
    regions: { Europe: "Eropa", Americas: "Amerika", Asia: "Asia" },
    noResults: "Bahasa tidak ditemukan",
    noResultsHint: "Coba nama atau kode lain, misalnya ID.",
    clear: "Hapus pencarian",
    countOne: "{n} bahasa",
    countMany: "{n} bahasa",
  },
  hero: {
    titleLine1: "Prospeksi Anda berjalan.",
    titleLine2: "Konsultan Anda menempatkan kandidat.",
    subtitle:
      "ICEKEY menjalankan kampanye Anda, menyortir balasan, dan menyiapkan tindak lanjut.\nUntuk firma rekrutmen dan headhunter yang mengembangkan basis kliennya.",
    primaryCta: "Pesan ruang kerja Anda",
    secondaryCta: "Lihat demo tanpa akun",
    priceCta: "Lihat harga",
    appLabel: "Lihat harga",
    navLabel: "Bagian",
    nav: ["Ringkasan", "Pengelolaan harian", "Prospeksi", "Harga & penawaran"],
    badge: "PENGELOLAAN + PROSPEKSI",
    cardLeft: { title: "Balasan masuk.", line: "Catatan, riwayat,\ndan draf siap." },
    cardRight: { title: "Kampanye Anda.", line: "Email, LinkedIn,\nWhatsApp, tindak lanjut." },
    trusted: "Satu ruang\nper firma.",
    calm: "Balasan disortir\nsetiap pagi.",
    panels: {
      prospects: { title: "Prospek", note: "basis Anda" },
      email: { title: "Email", note: "balasan tersortir" },
      whatsapp: { title: "WhatsApp", note: "satu utas" },
      calls: { title: "Panggilan", note: "terpantau" },
      inbox: { title: "Kotak masuk", note: "balasan terpantau" },
      pipeline: { title: "Pipeline", note: "tahap terpantau" },
    },
  },
  overview: {
    eyebrow: "Ringkasan",
    title: "Mandat berikutnya dalam satu layar.",
    description:
      "ICEKEY menyatukan basis pengambil keputusan, kampanye, balasan, dan janji temu Anda dalam satu layar. Setiap pagi Anda melihat pengambil keputusan mana yang harus ditindaklanjuti dan di tahap mana setiap mandat, tanpa membuka spreadsheet.",
    imageAlt: "Layar Analytics ICEKEY: balasan, janji temu, sentimen balasan, dan tindak lanjut prospek.",
  },
  features: {
    eyebrow: "Pengelolaan harian",
    title: "Setiap pagi, langkah berikutnya sudah siap.",
    description:
      "ICEKEY menyatukan basis, kampanye, dan tindak lanjut Anda di satu tempat. Anda meluncurkan kampanye untuk satu praktik, posisi, atau mandat, lalu menyetujui tindak lanjut yang disarankan. Konsultan Anda tetap memegang kendali, tanpa input ganda.",
    ctaNoteDemo: "Tanpa membuat akun: Anda melihat alatnya sebelum berkomitmen.",
    ctaNoteEnded: "Pemesanan langsung. Pembayaran aman lewat Stripe.",
    carousel: {
      email: {
        label: "Email",
        description:
          "Kampanye email Anda berangkat dari basis data sendiri. Setiap balasan datang dengan catatan dan tindak lanjut siap.",
      },
      linkedin: {
        label: "LinkedIn",
        description:
          "Undangan dan pesan di basis Anda, dengan pemantauan dan tindak lanjut di satu tempat.",
      },
      crm: {
        label: "CRM",
        description: "Siapa yang ditindaklanjuti, kapan, dan di tahap mana setiap mandat: semua di catatan.",
      },
      ai: {
        label: "AI",
        description: "Balasan disortir setiap pagi, dengan draf siap diperiksa dan dikirim.",
      },
    },
  },
  prospecting: {
    eyebrow: "Prospeksi",
    title: "Basis Anda menipis? Tambahkan pengambil keputusan terverifikasi.",
    description:
      "Beri tahu ICEKEY direktur HR, eksekutif, atau direktur unit bisnis yang Anda incar. ICEKEY memverifikasi kontak dan menambahkan orang itu ke basis Anda, lengkap dengan konteksnya. Anda bisa menulis pendekatan pertama yang personal.",
    cards: [
      {
        q: "Profil apa yang diincar untuk Anda?",
        a: "Sektor, peran, ukuran, dan sinyal pembelian: Anda yang menentukan siapa yang dicari.",
      },
      {
        q: "Bagaimana mendapatkan kontak baru?",
        a: "Anda meminta pencarian sesuai permintaan. ICEKEY memverifikasi kontak dan menambahkan kontak ke basis data Anda.",
      },
      {
        q: "Apa isi setiap catatan baru?",
        a: "Kontak datang dengan konteksnya, siap untuk pendekatan pertama dan tindak lanjut.",
      },
    ],
  },
  glance: {
    eyebrow: "Tindak lanjut",
    lead: "Siapa yang membalas,",
    middle: "di tahap mana mandatnya,",
    tail: "dan balasan apa yang dikirim?",
    description:
      "Seluruh percakapan tetap di catatan: siapa yang membalas, di tahap mana mandatnya, draf apa yang dikirim. Anda membalas dalam beberapa menit, tanpa mencari di kotak masuk atau spreadsheet.",
    media: {
      emailAlt: "Layar kampanye email",
      emailTitle: "Kampanye email",
      emailCaption: "Demo: 609 email terkirim, 22 balasan pada periode ini.",
      inboxAlt: "Layar kotak masuk",
      inboxTitle: "Kotak masuk",
      inboxCaption: "Balasan membuka catatan dan draf.",
    },
    stats: [
      { value: "10", label: "akun pilihan" },
      { value: "1", label: "riwayat per kontak" },
      { value: "0", label: "input ganda" },
      { value: "5–10", label: "hari untuk mulai" },
    ],
    cta: "Lihat balasan yang sudah disortir di demo",
  },
  pricing: {
    eyebrow: "Harga",
    title: "Harga jelas, tanpa membeli perangkat lunak.",
    intro:
      "Satu langganan: {monthly} {tax} {perMonth} atau {quarterly} {tax} {perQuarter} ({discount}, yaitu {quarterlyMonthly} {tax} {perMonth}). Pengelolaan harian dan pendampingan bulanan sudah termasuk.",
    includedTitle: "Apa yang termasuk dalam langganan Anda?",
    includedIntro:
      "Semua untuk prospeksi dan mengikuti klien: ruang Anda, hingga 10 akun terhubung pilihan Anda, kampanye, tindak lanjut, dan pemantauan. Langganan pihak ketiga (Unipile, email, nomor WhatsApp) tetap atas nama Anda.",
    features: [
      "Ruang khusus Anda: 25 pengguna dan 50.000 kontak",
      "Kanal siap menulis: hingga 10 akun terhubung pilihan Anda (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 kampanye aktif, hingga 2.500 prospek baru dihubungi per bulan",
      "Pengelolaan harian ditangani: kampanye, tindak lanjut, balasan tersortir, dan janji temu terpantau",
      "Prospeksi sesuai permintaan: kontak terverifikasi ditambahkan ke basis data Anda",
      "Pendampingan bulanan: tinjauan 60 menit dan laporan bulanan",
      "Go-live dalam 5–10 hari kerja setelah akses siap",
    ],
    periodTitle: "Bulanan atau triwulanan: mana yang dipilih?",
    periodDesc:
      "Pembayaran triwulanan menurunkan harga 30%. Komitmen 3 bulan berlaku sejak go-live. Setelah itu, langganan berlanjut dengan pemberitahuan 30 hari.",
    monthly: "Bulanan",
    quarterly: "Triwulanan",
    discountBadge: "−30%",
    tax: "di luar PPN",
    perMonth: "/ bulan",
    perQuarter: "/ triwulan",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Ditagih bulanan, tanpa komitmen setelah 3 bulan pertama.",
    quarterlyInsteadOf: "daripada",
    quarterlyDelta: "· yaitu {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "Triwulanan menjadi {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Anda menghemat {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} penyiapan sekali. Triwulan pertama: ",
    setupSuffix: ".",
    depositLabel: "Uang muka saat pemesanan",
    balanceLabel: "Pelunasan saat go-live",
    thenMonthly: "Lalu setiap bulan",
    thenQuarterly: "Lalu setiap triwulan",
    ctaLabel: "Pesan ruang kerja Anda",
    ctaMicrocopy:
      "Pembayaran aman lewat Stripe: uang muka {deposit} {tax} saat memesan. Pelunasan dan langganan dibayar saat ruang aktif.",
    demoEndedStrong: "Demo berakhir di sini.",
    demoEndedRest: "Anda sudah melihat ruangnya. Pesan ruang kerja Anda langsung secara online.",
  },
  stack: {
    title: "Apakah saya perlu mengganti alat untuk memakai ICEKEY?",
    description:
      "Tidak: ICEKEY terhubung ke akun Anda (LinkedIn dan WhatsApp via Unipile; Gmail dan Google Workspace via Google), tanpa mengganti alat Anda. ICEKEY memakai alat yang dikenal untuk pembayaran, janji temu, dan AI. Tidak ada perangkat lunak yang perlu dipasang.",
    toolDockLabel: "Alat yang terhubung ke ICEKEY",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Yang perlu diketahui sebelum memesan.",
    description: "Jawaban langsung untuk pertanyaan yang muncul sebelum memesan.",
    items: [
      {
        q: "Apa itu ICEKEY?",
        a: "Ruang prospeksi dan tindak lanjut untuk firma rekrutmen dan headhunter. Menyatukan basis pengambil keputusan Anda, kampanye email, LinkedIn, dan WhatsApp, tindak lanjut, balasan, serta janji temu.",
      },
      {
        q: "Apa yang termasuk dalam langganan €2.000 belum termasuk pajak per bulan, atau €4.200 belum termasuk pajak per triwulan (−30%)?",
        a: "Ruang khusus, 25 pengguna, 50.000 kontak, hingga 10 akun terhubung pilihan Anda (maksimal 10 per ruang klien): LinkedIn, WhatsApp, Gmail / Google Workspace. Ditambah 2 kampanye aktif, pengelolaan harian, prospeksi, pelatihan, dan pendampingan bulanan.",
      },
      {
        q: "Berapa banyak akun yang bisa saya hubungkan?",
        a: "Hingga 10 akun terhubung pilihan Anda per ruang klien, dibagi secara bebas antara LinkedIn, WhatsApp, dan Gmail / Google Workspace. Totalnya tidak boleh lebih dari 10 akun, apa pun komposisinya.",
      },
      {
        q: "Bagaimana proses pemesanannya?",
        a: "Pesanan langsung dilakukan dari halaman utama: tombol «Pesan ruang kerja Anda» membuka pembayaran aman lewat Stripe. Anda membayar uang muka €250 belum termasuk pajak, menerima kontrak dan DPA, lalu ruang disiapkan. Pelunasan €250 belum termasuk pajak dan langganan (€2.000 belum termasuk pajak per bulan atau €4.200 belum termasuk pajak per triwulan, −30%) dibayar saat go-live; akses terbuka begitu Stripe mengonfirmasi pembayaran langganan.",
      },
      {
        q: "Bisakah membayar triwulanan?",
        a: "Ya. Langganan triwulanan berbiaya €4.200 belum termasuk pajak per triwulan, yaitu €1.400 belum termasuk pajak per bulan, bukan €6.000 belum termasuk pajak: diskon 30%. Komitmen 3 bulan dan syarat lain tetap sama.",
      },
      {
        q: "Untuk siapa ICEKEY?",
        a: "Untuk firma rekrutmen khusus dan headhunter yang mengembangkan basis klien bersama direktur HR, eksekutif, dan direktur unit bisnis. Bukan untuk platform tenaga kerja sementara generalis, rekrutmen massal tanpa kualifikasi, perekrut freelance yang bekerja sendiri, atau firma tanpa upaya penjualan aktif.",
      },
      {
        q: "Apakah prospeksi termasuk?",
        a: "Ya. Pengelolaan harian menggarap basis pengambil keputusan Anda: kampanye, tindak lanjut, janji temu, dan balasan tersortir. Prospeksi menambah pengambil keputusan terverifikasi baru sesuai profil klien ideal Anda sesuai permintaan, hingga 2.500 pengambil keputusan baru dihubungi per bulan.",
      },
      {
        q: "Apakah ada komitmen?",
        a: "Ya: 3 bulan sejak go-live. Setelahnya langganan berlanjut per bulan atau per triwulan, dengan pemberitahuan 30 hari. Harga dijamin 12 bulan.",
      },
      {
        q: "Apakah langganan pihak ketiga termasuk?",
        a: "Tidak. Langganan Unipile, akun Google Workspace / Gmail, dan nomor WhatsApp Anda tetap atas nama dan biaya Anda. OpenRouter disediakan dan dibayar ICEKEY. Perekaman panggilan adalah opsi.",
      },
      {
        q: "Apakah Microsoft 365 didukung?",
        a: "Belum. ICEKEY membaca dan mengirim email melalui Google Workspace / Gmail; Microsoft 365 dan Outlook belum didukung.",
      },
      {
        q: "Berapa lama untuk memulai?",
        a: "Hitung 2–3 hari kerja untuk membuat ruang Anda, lalu 5–10 hari kerja untuk menghubungkan akun, menguji, dan melatih tim Anda, sejak J0.",
      },
    ],
  },
  closing: {
    line1: "Berapa banyak mandat yang bisa Anda tandatangani bulan ini?",
    line2: "Pesan ruang kerja Anda untuk mengetahuinya.",
    subtitle:
      "Cakupan jelas dan harga pasti. Anda melihat basis, konsultan, dan anggaran sebelum memesan. Pemesanan langsung online.",
  },
  footer: {
    tagline: "Prospeksi Anda berjalan. Konsultan Anda menempatkan kandidat.",
    pageTitle: "Halaman",
    startTitle: "Mulai",
    legalTitle: "Kerangka hukum",
    ariaLabel: "Kaki halaman",
    pageLinks: ["Ringkasan", "Pengelolaan harian", "Prospeksi", "Harga", "FAQ"],
    legalLinks: [
      "Kerangka hukum",
      "Ketentuan umum",
      "Kontrak",
      "DPA",
      "Privasi",
      "Subprosesor",
      "SLA",
    ],
    backToTop: "Kembali ke atas",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Hak cipta dilindungi.",
    legalNoticeLabel: "Informasi hukum",
  },
};

export default copy;
