import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("İşe alım şirketleri ve headhunter prospeksiyonu"),
    description:
      "İşe alım danışmanlıkları ve headhunter'lar için kampanyalar, takipler ve sınıflandırılmış yanıtlar.",
    ogAlt: "ICEKEY Analytics ekranı: prospektler, kampanyalar, yanıtlar, randevular ve takip.",
  },
  schema: {
    serviceName: "İşe alım danışmanlıkları ve headhunter'lar için satış prospeksiyonu ve görev takibi",
    serviceType: "Satış prospeksiyonu ve görev takibi",
    serviceDescription:
      "ICEKEY, işe alım danışmanlıklarının ve headhunter'ların prospeksiyonunu yönetir: e-posta, LinkedIn ve WhatsApp kampanyaları, takipler, randevu takibi ve sınıflandırılmış yanıtlar. Prospeksiyon, talep üzerine doğrulanmış karar vericiler ekler.",
    audience: "İşe alım danışmanlıkları ve headhunter'lar",
    offerMonthly: "Aylık abonelik",
    offerQuarterly: "Üç aylık abonelik (−%30)",
    offerSetup: "Kurulum",
    home: "Ana sayfa",
    pricing: "Fiyat",
  },
  selectorLabel: "Dili değiştir",
  selectorClose: "Kapat",
  languagePalette: {
    searchPlaceholder: "Dil ara…",
    regionsLabel: "Bölgeler",
    languagesLabel: "Diller",
    all: "Tümü",
    regions: { Europe: "Avrupa", Americas: "Amerika", Asia: "Asya" },
    noResults: "Dil bulunamadı",
    noResultsHint: "Başka bir ad veya kod deneyin, ör. TR.",
    clear: "Aramayı temizle",
    countOne: "{n} dil",
    countMany: "{n} dil",
  },
  hero: {
    titleLine1: "Prospeksiyonunuz ilerler.",
    titleLine2: "Danışmanlarınız kazandırır.",
    subtitle:
      "ICEKEY kampanyalarınızı başlatır, yanıtları sınıflandırır ve takiplerinizi hazırlar.\nMüşteri portföyünü büyüten işe alım danışmanlıkları ve headhunter'lar için.",
    primaryCta: "Çalışma alanınızı sipariş edin",
    secondaryCta: "Demo'yu hesap açmadan gör",
    priceCta: "Fiyatı gör",
    appLabel: "Fiyatı gör",
    navLabel: "Bölümler",
    nav: ["Genel bakış", "Günlük yönetim", "Prospeksiyon", "Fiyat ve teklif"],
    badge: "YÖNETİM + PROSPECTING",
    cardLeft: { title: "Yanıt geldi.", line: "Dosya, geçmiş\nve hazır taslak." },
    cardRight: { title: "Kampanyalarınız.", line: "E-posta, LinkedIn,\nWhatsApp, takipler." },
    trusted: "Her danışmanlığa\nözel bir alan.",
    calm: "Yanıtlar sabah\nsınıflandırılır.",
    panels: {
      prospects: { title: "Prospektler", note: "havuzunuz" },
      email: { title: "E-posta", note: "yanıtlar sınıflı" },
      whatsapp: { title: "WhatsApp", note: "tek konuşma" },
      calls: { title: "Aramalar", note: "takipte" },
      inbox: { title: "Gelen kutusu", note: "yanıtlar takipte" },
      pipeline: { title: "Pipeline", note: "adımlar takipte" },
    },
  },
  overview: {
    eyebrow: "Genel bakış",
    title: "Sıradaki görevleriniz tek ekranda.",
    description:
      "ICEKEY havuzunuzu, kampanyalarınızı, yanıtlarınızı ve randevularınızı tek ekranda toplar. Her sabah hangi karar vericiyi takip edeceğinizi ve her görevin hangi aşamada olduğunu görürsünüz; tabloları açmanıza gerek kalmaz.",
    imageAlt: "ICEKEY Analytics ekranı: yanıtlar, randevular, yanıt duygusu ve prospekt takibi.",
  },
  features: {
    eyebrow: "Günlük yönetim",
    title: "Her sabah sıradaki adım hazır.",
    description:
      "ICEKEY havuzunuzu, kampanyalarınızı ve takiplerinizi tek alanda toplar. Bir uygulama alanı, pozisyon veya görev için kampanya başlatır, önerilen takipleri onaylarsınız. Danışmanlarınız kontrolü korur, veri iki kez girilmez.",
    ctaNoteDemo: "Hesap açmaya gerek yok: taahhüt vermeden önce aracı görün.",
    ctaNoteEnded: "Doğrudan sipariş. Stripe ile güvenli ödeme.",
    carousel: {
      email: {
        label: "E-posta",
        description: "E-posta kampanyalarınız kendi veritabanınızdan çıkar. Her yanıt, dosya ve hazır takiple gelir.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "Veritabanınızda davetler ve mesajlar; takip ve hatırlatmalar aynı yerde.",
      },
      crm: {
        label: "CRM",
        description: "Kimi ne zaman takip edeceksiniz, her görev hangi aşamada: hepsi dosyada.",
      },
      ai: {
        label: "Yapay zekâ",
        description: "Yanıtlar her sabah sınıflandırılır; gözden geçirip göndermeniz için taslak hazırdır.",
      },
    },
  },
  prospecting: {
    eyebrow: "Prospeksiyon",
    title: "Havuzunuz tükendi mi? Doğrulanmış karar vericiler ekleyin.",
    description:
      "ICEKEY'e hangi İK direktörlerini, üst düzey yöneticileri veya iş birimi direktörlerini hedeflediğinizi söyleyin. ICEKEY iletişim bilgilerini doğrular ve kişiyi bağlamıyla birlikte havuzunuza ekler. Kişiye özel bir ilk yaklaşım yazabilirsiniz.",
    cards: [
      {
        q: "Sizin için hangi profiller hedeflenir?",
        a: "Sektör, unvan, büyüklük ve satın alma sinyalleri: kimi arayacağınızı siz belirlersiniz.",
      },
      {
        q: "Yeni kişileri nasıl alırsınız?",
        a: "Talep üzerine arama istersiniz. ICEKEY iletişim bilgilerini doğrular ve kişileri veritabanınıza ekler.",
      },
      {
        q: "Her yeni dosyada ne var?",
        a: "Kişi, ilk yaklaşımınıza ve takibe hazır bağlamıyla gelir.",
      },
    ],
  },
  glance: {
    eyebrow: "Takip",
    lead: "Kim yanıt verdi,",
    middle: "görev hangi aşamada,",
    tail: "ve hangi yanıt gönderilecek?",
    description:
      "Tüm yazışma kartta kalır: kim yanıt verdi, görev hangi aşamada, hangi taslak gönderilecek. Gelen kutunuzda veya bir tabloda aramadan birkaç dakikada yanıt verirsiniz.",
    media: {
      emailAlt: "E-posta kampanyaları ekranı",
      emailTitle: "E-posta kampanyaları",
      emailCaption: "Demo: dönemde 609 e-posta gönderildi, 22 yanıt alındı.",
      inboxAlt: "Gelen kutusu ekranı",
      inboxTitle: "Gelen kutusu",
      inboxCaption: "Yanıt dosyayı ve taslağı açar.",
    },
    stats: [
      { value: "10", label: "bağlı hesap seçimi" },
      { value: "1", label: "kişi başına geçmiş" },
      { value: "0", label: "çift giriş" },
      { value: "5–10", label: "günde başlangıç" },
    ],
    cta: "Demo'da sınıflandırılmış bir yanıtı görün",
  },
  pricing: {
    eyebrow: "Fiyat",
    title: "Net bir fiyat, yazılım satın almadan.",
    intro:
      "Tek abonelik: {monthly} {tax} {perMonth} veya {quarterly} {tax} {perQuarter} ({discount}, yani {quarterlyMonthly} {tax} {perMonth}). Günlük yönetim ve aylık takip dahildir.",
    includedTitle: "Aboneliğinize neler dahil?",
    includedIntro:
      "Prospektleri işlemek ve müşterileri takip etmek için her şey: alanınız, dilediğiniz en fazla 10 bağlı hesap, kampanyalar, takipler ve günlük yönetim. Üçüncü taraf abonelikleri (Unipile, e-posta, WhatsApp numaraları) sizin adınıza kalır.",
    features: [
      "Size özel alan: 25 kullanıcı ve 50.000 kişi",
      "Yazmaya hazır kanallar: dilediğiniz en fazla 10 bağlı hesap (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 aktif kampanya, ayda 2.500 yeni prospekte kadar iletişim",
      "Günlük yönetim dahil: kampanyalar, takipler, sınıflandırılmış yanıtlar ve takip edilen randevular",
      "Talep üzerine prospeksiyon: veritabanınıza eklenen doğrulanmış kişiler",
      "Aylık takip: 60 dakikalık değerlendirme ve aylık rapor",
      "Erişimler hazır olduğunda 5–10 iş gününde canlıya geçiş",
    ],
    periodTitle: "Aylık mı üç aylık mı: hangisi?",
    periodDesc:
      "Üç aylık ödeme fiyatı %30 düşürür. 3 aylık taahhüt canlıya geçişle başlar. Sonrasında abonelik 30 gün ön bildirimle devam eder.",
    monthly: "Aylık",
    quarterly: "Üç aylık",
    discountBadge: "−%30",
    tax: "+ KDV",
    perMonth: "/ ay",
    perQuarter: "/ 3 ay",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Aylık faturalanır; ilk 3 aydan sonra taahhüt yok.",
    quarterlyInsteadOf: "yerine",
    quarterlyDelta: "· yani {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "Üç aylıkta {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Üç ayda {savings} {tax} {perQuarter} tasarruf edersiniz.",
    setupPrefix: "+ bir kez {setup} {tax} kurulum. İlk üç ay: ",
    setupSuffix: ".",
    depositLabel: "Siparişte ön ödeme",
    balanceLabel: "Canlıya geçişte kalan bakiye",
    thenMonthly: "Sonra her ay",
    thenQuarterly: "Sonra her üç ayda",
    ctaLabel: "Çalışma alanınızı sipariş edin",
    ctaMicrocopy:
      "Stripe ile güvenli ödeme: siparişte {deposit} {tax} ön ödeme. Bakiye ve abonelik canlıya geçişte ödenir.",
    demoEndedStrong: "Demo burada bitiyor.",
    demoEndedRest: "Alanı gördünüz. Çalışma alanınızı doğrudan çevrimiçi sipariş edin.",
  },
  stack: {
    title: "ICEKEY için araçlarımı değiştirmem gerekir mi?",
    description:
      "Hayır: ICEKEY hesaplarınıza (LinkedIn ve WhatsApp Unipile üzerinden; Gmail ve Google Workspace Google üzerinden) bağlanır; araçlarınızı değiştirmez. Ödeme, randevu ve yapay zekâ için tanınan araçlardan yararlanır. Kurmanız gereken bir yazılım yok.",
    toolDockLabel: "ICEKEY'e bağlı araçlar",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Sipariş vermeden önce bilmeniz gerekenler.",
    description: "Sipariş vermeden önce sık sorulan sorulara net yanıtlar.",
    items: [
      {
        q: "ICEKEY nedir?",
        a: "İşe alım danışmanlıkları ve headhunter'lar için prospeksiyon ve takip alanı. Karar verici havuzunuzu, e-posta, LinkedIn ve WhatsApp kampanyalarını, takipleri, yanıtları ve randevuları bir araya getirir.",
      },
      {
        q: "Ayda 2.000 € + KDV veya üç ayda 4.200 € + KDV (−%30) abonelikte neler var?",
        a: "Size özel alan, 25 kullanıcı, 50.000 kişi, dilediğiniz en fazla 10 bağlı hesap (müşteri alanı başına en fazla 10): LinkedIn, WhatsApp, Gmail / Google Workspace. Ayrıca 2 aktif kampanya, günlük yönetim, prospeksiyon, eğitim ve aylık takip.",
      },
      {
        q: "Kaç hesap bağlayabilirim?",
        a: "Müşteri alanı başına dilediğiniz en fazla 10 bağlı hesap; LinkedIn, WhatsApp ve Gmail / Google Workspace arasında serbestçe dağıtılır. Karışım ne olursa olsun toplam 10 hesabı aşamaz.",
      },
      {
        q: "Sipariş nasıl işler?",
        a: "Sipariş doğrudan ana sayfadan verilir: «Çalışma alanınızı sipariş edin» düğmesi güvenli Stripe ödemesini açar. 250 € + KDV ön ödemeyi yaparsınız, sözleşme ve DPA'yı alırsınız, alan canlıya alınır. 250 € + KDV bakiye ve abonelik (ayda 2.000 € + KDV veya üç ayda 4.200 € + KDV, −%30) canlıya geçişte ödenir; Stripe abonelik ödemesini onayladığında erişim açılır.",
      },
      {
        q: "Üç aylık ödeme yapılabilir mi?",
        a: "Evet. Üç aylık abonelik üç ayda 4.200 € + KDV, yani ayda 1.400 € + KDV; 6.000 € + KDV yerine: %30 indirim. 3 aylık taahhüt ve diğer koşullar aynı kalır.",
      },
      {
        q: "ICEKEY kime yönelik?",
        a: "İK direktörleri, üst düzey yöneticiler ve iş birimi direktörleriyle müşteri portföyünü büyüten uzman işe alım danışmanlıkları ve headhunter'lar için. Genel amaçlı geçici personel platformları, niteliksiz yüksek hacimli işe alım, tek başına çalışan serbest recruiter'lar veya aktif satış yapmayan bürolar için değildir.",
      },
      {
        q: "Prospeksiyon dahil mi?",
        a: "Evet. Günlük yönetim mevcut karar verici havuzunuzu işler: kampanyalar, takipler, randevular ve sınıflandırılmış yanıtlar. Prospeksiyon, talep üzerine ideal müşteri profilinize doğrulanmış yeni karar vericiler ekler; ayda en fazla 2.500 yeni karar vericiyle iletişime geçilir.",
      },
      {
        q: "Taahhüt var mı?",
        a: "Evet: canlıya geçişten itibaren 3 ay. Sonra abonelik aylık veya üç aylık dönemlerle 30 gün ön bildirimle devam eder. Fiyat 12 ay garantilidir.",
      },
      {
        q: "Üçüncü taraf abonelikleri dahil mi?",
        a: "Hayır. Unipile aboneliğiniz, Google Workspace / Gmail hesabınız ve WhatsApp numaralarınız sizin adınıza ve masrafınıza kalır. OpenRouter ICEKEY tarafından sağlanır ve ödenir. Arama kayıtları isteğe bağlıdır.",
      },
      {
        q: "Microsoft 365 destekleniyor mu?",
        a: "Henüz değil. ICEKEY e-postaları Google Workspace / Gmail üzerinden okur ve gönderir; Microsoft 365 ve Outlook henüz desteklenmiyor.",
      },
      {
        q: "Başlamak ne kadar sürer?",
        a: "J0'dan itibaren alanınızı oluşturmak için 2–3 iş günü, hesapları bağlamak, test etmek ve ekibinizi eğitmek için 5–10 iş günü ayırın.",
      },
    ],
  },
  closing: {
    line1: "Bu ay kaç görev kazanabilirsiniz?",
    line2: "Öğrenmek için çalışma alanınızı sipariş edin.",
    subtitle:
      "Net kapsam ve sabit fiyat. Sipariş vermeden önce havuzunuzu, danışmanlarınızı ve bütçenizi görürsünüz. Doğrudan çevrimiçi sipariş.",
  },
  footer: {
    tagline: "Prospeksiyonunuz ilerler, danışmanlarınız kazandırır.",
    pageTitle: "Sayfa",
    startTitle: "Başlangıç",
    legalTitle: "Yasal çerçeve",
    ariaLabel: "Alt bilgi",
    pageLinks: ["Genel bakış", "Günlük yönetim", "Prospeksiyon", "Fiyat", "FAQ"],
    legalLinks: [
      "Yasal çerçeve",
      "Kullanım koşulları",
      "Sözleşme",
      "DPA",
      "Gizlilik",
      "Alt işleyiciler",
      "SLA",
    ],
    backToTop: "Yukarı dön",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Tüm hakları saklıdır.",
    legalNoticeLabel: "Yasal bilgiler",
  },
};

export default copy;
