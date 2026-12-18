import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("獵頭與招募公司開發、追蹤與回覆分類"),
    description:
      "您的開發流程在運轉，您的顧問專注成交。為招募公司與獵頭提供電子郵件、LinkedIn 與 WhatsApp 行銷活動、追蹤與回覆分類。",
    ogAlt: "ICEKEY Analytics 介面：潛在客戶、行銷活動、回覆、預約與追蹤。",
  },
  schema: {
    serviceName: "為招募公司與獵頭提供的業務開發與職缺追蹤",
    serviceType: "業務開發與職缺追蹤",
    serviceDescription:
      "ICEKEY 協助招募公司與獵頭管理潛在客戶開發：電子郵件、LinkedIn 與 WhatsApp 行銷活動、追蹤、會面追蹤以及分類好的回覆。並依需求補充經過驗證的決策者。",
    audience: "招募公司與獵頭",
    offerMonthly: "按月訂閱",
    offerQuarterly: "按季訂閱（−30 %）",
    offerSetup: "開通服務",
    home: "首頁",
    pricing: "價格",
  },
  selectorLabel: "切換語言",
  selectorClose: "關閉",
  languagePalette: {
    searchPlaceholder: "搜尋語言…",
    regionsLabel: "地區",
    languagesLabel: "語言",
    all: "全部",
    regions: { Europe: "歐洲", Americas: "美洲", Asia: "亞洲" },
    noResults: "找不到語言",
    noResultsHint: "請嘗試其他名稱或代碼，例如 ZH-TW。",
    clear: "清除搜尋",
    countOne: "{n} 種語言",
    countMany: "{n} 種語言",
  },
  hero: {
    titleLine1: "開發流程在運轉。",
    titleLine2: "您的顧問專注成交。",
    subtitle:
      "ICEKEY 啟動您的行銷活動、分類回覆並準備好追蹤訊息。\n為拓展客戶群的招募公司與獵頭而設。",
    primaryCta: "訂購您的工作空間",
    secondaryCta: "免帳號查看示範",
    priceCta: "查看價格",
    appLabel: "查看價格",
    navLabel: "頁面導覽",
    nav: ["總覽", "日常管理", "開發", "價格與方案"],
    badge: "管理 + 開發",
    cardLeft: { title: "收到回覆。", line: "客戶檔案、往來紀錄\n與現成草稿。" },
    cardRight: { title: "您的行銷活動。", line: "電子郵件、LinkedIn、\nWhatsApp 與追蹤。" },
    trusted: "每家招募公司\n獨立工作區。",
    calm: "每天早上\n回覆已分類。",
    panels: {
      prospects: { title: "潛在客戶", note: "您的決策者庫" },
      email: { title: "E-mail", note: "回覆已分類" },
      whatsapp: { title: "WhatsApp", note: "單一對話串" },
      calls: { title: "通話", note: "已追蹤" },
      inbox: { title: "收件匣", note: "回覆已追蹤" },
      pipeline: { title: "Pipeline", note: "階段清楚" },
    },
  },
  overview: {
    eyebrow: "總覽",
    title: "接下來的職缺，全部在同一個畫面。",
    description:
      "ICEKEY 把您的決策者庫、行銷活動、回覆與會面集中在同一個畫面。每天早上，您一眼看出該追蹤哪位決策者、每個職缺進展到哪一步，不必再打開試算表。",
    imageAlt: "ICEKEY Analytics 介面：回覆、預約、回覆情緒與潛在客戶追蹤。",
  },
  features: {
    eyebrow: "日常管理",
    title: "每天早上，下一步行動已經準備好。",
    description:
      "ICEKEY 將您的決策者庫、行銷活動與追蹤訊息集中在同一個工作區。您為一條業務線、一個職缺或一個委託啟動行銷活動，再確認系統建議的追蹤訊息。顧問保有主控權，也不會重複輸入。",
    ctaNoteDemo: "免註冊帳號：先看工具，再做決定。",
    ctaNoteEnded: "直接下單。透過 Stripe 安全付款。",
    carousel: {
      email: {
        label: "E-mail",
        description: "您的電子郵件行銷活動從現有聯絡人資料庫出發。每封回覆都附上客戶檔案與現成的追蹤訊息。",
      },
      linkedin: {
        label: "LinkedIn",
        description: "在您的決策者庫中發送邀請與訊息，追蹤與紀錄都在同一處。",
      },
      crm: {
        label: "CRM",
        description: "該追蹤誰、何時追蹤、每個職缺進展到哪一步：全部都在檔案裡。",
      },
      ai: {
        label: "AI",
        description: "每天早上自動分類回覆，並附上一份可審閱、可直接寄出的草稿。",
      },
    },
  },
  prospecting: {
    eyebrow: "開發",
    title: "決策者庫快用完了？補充經過驗證的決策者。",
    description:
      "告訴 ICEKEY 您想找哪些人力資源主管、高階主管或事業單位負責人。ICEKEY 核對聯絡方式，將聯絡人加入您的資料庫，並附上背景資訊。您可以據此寫出個人化的第一封聯繫郵件。",
    cards: [
      {
        q: "系統為您鎖定哪些客戶輪廓？",
        a: "產業、職能、規模與購買訊號：由您決定系統找誰。",
      },
      {
        q: "如何取得新聯絡人？",
        a: "您依需求提出搜尋。ICEKEY 核對聯絡方式，並將聯絡人加入您的資料庫。",
      },
      {
        q: "每筆新檔案包含什麼？",
        a: "聯絡人帶著背景資訊出現，可直接用於第一次聯繫與後續追蹤。",
      },
    ],
  },
  glance: {
    eyebrow: "追蹤",
    lead: "誰回覆了，",
    middle: "職缺進展到哪一步，",
    tail: "該寄出哪份回覆？",
    description:
      "所有往來都留在檔案裡：誰回覆了、職缺進展到哪一步、該寄出哪份草稿。您幾分鐘內就能回覆，不必翻找信箱或試算表。",
    media: {
      emailAlt: "電子郵件行銷活動介面",
      emailTitle: "電子郵件行銷活動",
      emailCaption: "示範資料：期間寄出 609 封電子郵件，收到 22 封回覆。",
      inboxAlt: "收件匣介面",
      inboxTitle: "收件匣",
      inboxCaption: "打開回覆即可查看客戶檔案與草稿。",
    },
    stats: [
      { value: "10", label: "任選已連接帳號" },
      { value: "1", label: "每位聯絡人單一紀錄" },
      { value: "0", label: "重複輸入" },
      { value: "5–10", label: "天即可啟動" },
    ],
    cta: "查看示範中一則分類好的回覆",
  },
  pricing: {
    eyebrow: "價格",
    title: "價格清楚，不必購買軟體。",
    intro:
      "單一訂閱：每月 {monthly} {tax} {perMonth}，或每季 {quarterly} {tax} {perQuarter}（{discount}，等於每月 {quarterlyMonthly} {tax} {perMonth}）。日常管理與每月追蹤已包含。",
    includedTitle: "您的訂閱包含什麼？",
    includedIntro:
      "開發與追蹤客戶所需的一切：專屬工作區、最多 10 個任選已連接帳號、行銷活動、追蹤訊息與日常管理。第三方訂閱（Unipile、電子郵件、WhatsApp 號碼）仍歸您名下。",
    features: [
      "專屬工作區：25 位使用者、50 000 位聯絡人",
      "可直接發信的管道：最多 10 個任選已連接帳號（LinkedIn、WhatsApp、Gmail / Google Workspace）",
      "2 個進行中的行銷活動，每月最多聯繫 2 500 位新潛在客戶",
      "日常管理全包：行銷活動、追蹤、回覆分類與會面追蹤",
      "依需求開發：經過驗證的聯絡人加入您的資料庫",
      "每月追蹤：60 分鐘檢視與一份月度報告",
      "權限齊備後，5 至 10 個工作天內上線",
    ],
    periodTitle: "按月還是按季：怎麼選？",
    periodDesc:
      "按季付款可省 30 %。3 個月承諾期從上線起算。之後，訂閱以 30 天通知期繼續。",
    monthly: "按月",
    quarterly: "按季",
    discountBadge: "−30 %",
    tax: "不含稅",
    perMonth: "/ 月",
    perQuarter: "/ 季",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "按月計費，前 3 個月後無承諾期。",
    quarterlyInsteadOf: "原價",
    quarterlyDelta: "· 即 {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "按季付款：{quarterlyMonthly} {tax} {perMonth}。",
    quarterlySavings: "每季省下：{savings} {tax} {perQuarter}。",
    setupPrefix: "+ {setup} {tax} 一次性開通費。首季：",
    setupSuffix: "。",
    depositLabel: "下單訂金",
    balanceLabel: "上線尾款",
    thenMonthly: "之後每月",
    thenQuarterly: "之後每季",
    ctaLabel: "訂購您的工作空間",
    ctaMicrocopy:
      "透過 Stripe 安全付款：下單時支付訂金 {deposit} {tax}。尾款與訂閱費於上線時支付。",
    demoEndedStrong: "示範到此結束。",
    demoEndedRest: "您已看過工作區，可直接在線訂購您的工作空間。",
  },
  stack: {
    title: "使用 ICEKEY 需要更換現有工具嗎？",
    description:
      "不需要：ICEKEY 連接您的帳號（LinkedIn 與 WhatsApp 透過 Unipile；Gmail 與 Google Workspace 透過 Google），不必更換現有工具。它採用支付、會面與 AI 領域的成熟工具。您不需安裝任何軟體。",
    toolDockLabel: "與 ICEKEY 連接的工具",
  },
  faq: {
    eyebrow: "FAQ",
    title: "訂購前需要了解的事項。",
    description: "訂購前最常見問題的直接答案。",
    items: [
      {
        q: "ICEKEY 是什麼？",
        a: "專為招募公司與獵頭打造的開發與追蹤工作區。它將您的決策者庫、電子郵件、LinkedIn 與 WhatsApp 行銷活動、追蹤訊息、回覆與預約集中在同一處。",
      },
      {
        q: "每月 2 000 €（不含稅）或每季 4 200 €（不含稅，−30 %）的訂閱包含什麼？",
        a: "專屬工作區、25 位使用者、50 000 位聯絡人、最多 10 個任選已連接帳號（每個客戶工作區最多 10 個）：LinkedIn、WhatsApp、Gmail / Google Workspace。另含 2 個進行中的行銷活動、日常管理、開發、培訓與每月追蹤。",
      },
      {
        q: "我可以連接多少個帳號？",
        a: "每個客戶工作區最多可選擇 10 個已連接帳號，可自由分配在 LinkedIn、WhatsApp、Gmail / Google Workspace 之間。無論如何組合，總數不超過 10 個帳號。",
      },
      {
        q: "下單流程是什麼？",
        a: "您可以直接在首頁下單：點擊「訂購您的工作空間」按鈕即可進入 Stripe 安全付款。支付訂金 250 €（不含稅）並收到合約與 DPA 後，工作區即上線。上線時支付尾款 250 €（不含稅）與訂閱費（每月 2 000 € 不含稅，或每季 4 200 € 不含稅，−30 %）；Stripe 確認訂閱付款後即開放使用權限。",
      },
      {
        q: "可以按季付款嗎？",
        a: "可以。按季訂閱為每季 4 200 € 不含稅，等於每月 1 400 € 不含稅，原價 6 000 € 不含稅：優惠 30 %。3 個月承諾期與其他條件維持不變。",
      },
      {
        q: "ICEKEY 適合哪些企業？",
        a: "適合與人力資源主管、高階主管和事業單位負責人拓展客戶群的專業招募公司與獵頭。不適合通才型臨時人力平台、低品質的大量招募、單打獨鬥的自由招聘顧問，或沒有主動業務開發的招募公司。",
      },
      {
        q: "包含開發服務嗎？",
        a: "包含。日常管理負責您現有的決策者庫：行銷活動、追蹤、預約與回覆分類。開發服務則依您的客戶輪廓補充經過驗證的新決策者，每月最多聯繫 2 500 位新決策者。",
      },
      {
        q: "有承諾期嗎？",
        a: "有：從上線起 3 個月。之後按月或按季續訂，提前 30 天通知即可終止。價格保證 12 個月不變。",
      },
      {
        q: "第三方訂閱包含在內嗎？",
        a: "不包含。您的 Unipile 訂閱、Google Workspace / Gmail 帳號與 WhatsApp 號碼仍歸您所有並由您付費。OpenRouter 由 ICEKEY 提供並支付。通話錄音為選項。",
      },
      {
        q: "支援 Microsoft 365 嗎？",
        a: "尚未支援。ICEKEY 透過 Google Workspace / Gmail 讀取與寄送郵件；Microsoft 365 與 Outlook 尚不支援。",
      },
      {
        q: "需要多久才能開始？",
        a: "從 J0 起，建立工作區需要 2 至 3 個工作天，接著連接帳號、測試並培訓團隊需要 5 至 10 個工作天。",
      },
    ],
  },
  closing: {
    line1: "這個月您能簽下多少個委託？",
    line2: "訂購您的工作空間，找到答案。",
    subtitle:
      "服務範圍清楚、價格確定。下單前可檢視您的決策者庫、顧問與預算。可直接在線下單。",
  },
  footer: {
    tagline: "開發流程在運轉。顧問專注成交。",
    pageTitle: "頁面",
    startTitle: "開始使用",
    legalTitle: "法律資訊",
    ariaLabel: "頁尾",
    pageLinks: ["總覽", "日常管理", "開發", "價格", "FAQ"],
    legalLinks: ["法律架構", "一般銷售條款（CGV）", "服務合約", "DPA", "隱私權政策", "分包商", "SLA"],
    backToTop: "回到頂端",
    rights: "© 2026 ICEKEY by SUCCESSNFB. 版權所有。",
    legalNoticeLabel: "法律聲明",
  },
};

export default copy;
