import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("人材紹介会社・ヘッドハンターの営業開拓と返信仕分け"),
    description:
      "営業開拓はICEKEYが回し、コンサルタントは成約に集中。人材紹介会社・ヘッドハンター向けに、メール・LinkedIn・WhatsAppのキャンペーン、フォロー、返信の仕分けを一つに。",
    ogAlt: "ICEKEY Analytics画面：見込み客、キャンペーン、返信、アポイント、フォロー。",
  },
  schema: {
    serviceName: "人材紹介会社・ヘッドハンター向けの営業開拓と案件フォロー",
    serviceType: "営業開拓と案件フォロー",
    serviceDescription:
      "ICEKEYは人材紹介会社・ヘッドハンターの営業開拓を管理します。メール、LinkedIn、WhatsAppのキャンペーン、フォロー、アポイントの追跡、仕分け済みの返信をまとめ、必要に応じて検証済みのキーマンを追加します。",
    audience: "人材紹介会社・ヘッドハンター",
    offerMonthly: "月払いサブスクリプション",
    offerQuarterly: "四半期払いサブスクリプション（−30 %）",
    offerSetup: "初期設定",
    home: "ホーム",
    pricing: "料金",
  },
  selectorLabel: "言語を切り替える",
  selectorClose: "閉じる",
  languagePalette: {
    searchPlaceholder: "言語を検索…",
    regionsLabel: "地域",
    languagesLabel: "言語",
    all: "すべて",
    regions: { Europe: "ヨーロッパ", Americas: "アメリカ", Asia: "アジア" },
    noResults: "言語が見つかりません",
    noResultsHint: "別の名前やコード（例：JA）をお試しください。",
    clear: "検索をクリア",
    countOne: "{n} 言語",
    countMany: "{n} 言語",
  },
  hero: {
    titleLine1: "営業開拓は進む。",
    titleLine2: "コンサルタントは成約に集中。",
    subtitle:
      "ICEKEYがキャンペーンを実行し、返信を仕分け、フォローを準備します。\n顧客基盤を広げる人材紹介会社・ヘッドハンター向け。",
    primaryCta: "ワークスペースを申し込む",
    secondaryCta: "アカウントなしでデモを見る",
    priceCta: "料金を見る",
    appLabel: "料金を見る",
    navLabel: "ページ内メニュー",
    nav: ["概要", "日常管理", "新規開拓", "料金とプラン"],
    badge: "管理 + 新規開拓",
    cardLeft: { title: "返信が届きました。", line: "カルテ、履歴、\n下書きまで準備。" },
    cardRight: { title: "あなたのキャンペーン。", line: "メール、LinkedIn、\nWhatsApp、フォロー。" },
    trusted: "1社ごとに\n専用ワークスペース。",
    calm: "毎朝、返信を\n仕分け済み。",
    panels: {
      prospects: { title: "見込み客", note: "保有リスト" },
      email: { title: "E-mail", note: "返信を仕分け" },
      whatsapp: { title: "WhatsApp", note: "1つのスレッド" },
      calls: { title: "通話", note: "追跡中" },
      inbox: { title: "受信箱", note: "返信を追跡" },
      pipeline: { title: "Pipeline", note: "進捗を可視化" },
    },
  },
  overview: {
    eyebrow: "概要",
    title: "次の案件を、一つの画面に。",
    description:
      "ICEKEYは保有リスト、キャンペーン、返信、アポイントを一つの画面に集めます。毎朝、誰にフォローすべきか、各案件がどこまで進んでいるかを確認でき、表計算を開く必要はありません。",
    imageAlt: "ICEKEY Analytics画面：返信、アポイント、返信の感情、見込み客のフォロー。",
  },
  features: {
    eyebrow: "日常管理",
    title: "毎朝、次の一手が準備できている。",
    description:
      "ICEKEYは保有リスト、キャンペーン、フォローを一つの場所にまとめます。プラクティス、ポジション、案件ごとにキャンペーンを開始し、提案されたフォローを承認するだけ。コンサルタントが主導権を保ち、二重入力もありません。",
    ctaNoteDemo: "アカウント登録不要：契約前にツールを確認できます。",
    ctaNoteEnded: "直接注文。Stripe による安全な決済。",
    carousel: {
      email: {
        label: "E-mail",
        description: "既存リストへのメールキャンペーン。返信ごとにカルテと、すぐ送れるフォローが届きます。",
      },
      linkedin: {
        label: "LinkedIn",
        description: "既存リストへの招待とメッセージ。フォローと履歴も同じ場所で管理。",
      },
      crm: {
        label: "CRM",
        description: "誰にいつフォローするか、各案件の進捗はどこか。すべてカルテに集約。",
      },
      ai: {
        label: "AI",
        description: "毎朝返信を仕分けし、確認して送るだけの下書きを用意します。",
      },
    },
  },
  prospecting: {
    eyebrow: "新規開拓",
    title: "保有リストが尽きたら、検証済みのキーマンを追加。",
    description:
      "狙う人事責任者、経営者、事業部長をICEKEYに伝えてください。ICEKEYが連絡先を検証し、文脈とともにリストへ追加します。最初のアプローチも、そのまま書けます。",
    cards: [
      {
        q: "どんな顧客プロフィールを狙ってくれますか？",
        a: "業種、職種、規模、購買シグナルまで指定。誰を探すかはあなたが決めます。",
      },
      {
        q: "新しい連絡先はどう受け取りますか？",
        a: "必要なときに検索を依頼します。ICEKEYが連絡先を検証し、既存のリストに追加します。",
      },
      {
        q: "新しいカルテには何が入っていますか？",
        a: "連絡先の文脈が揃った状態で届き、最初のアプローチとフォローにすぐ使えます。",
      },
    ],
  },
  glance: {
    eyebrow: "フォロー",
    lead: "誰が返信したか、",
    middle: "案件はどこまで進んだか、",
    tail: "どの返信を送るか？",
    description:
      "やり取りはすべて見込み客のカルテに残り、誰が返信したか、案件の進み具合、送るべき下書きが一目で分かります。メールや表計算を探し回らず、数分で返信できます。",
    media: {
      emailAlt: "メールキャンペーン画面",
      emailTitle: "メールキャンペーン",
      emailCaption: "デモ：期間中に609通を送信し、22件の返信。",
      inboxAlt: "受信箱画面",
      inboxTitle: "受信箱",
      inboxCaption: "返信を開くとカルテと下書きが表示されます。",
    },
    stats: [
      { value: "10", label: "選べる接続アカウント" },
      { value: "1", label: "1人1つの履歴" },
      { value: "0", label: "二重入力" },
      { value: "5–10", label: "日で稼働開始" },
    ],
    cta: "デモで仕分け済みの返信を見る",
  },
  pricing: {
    eyebrow: "料金",
    title: "料金は明確。追加のソフト購入は不要です。",
    intro:
      "サブスクリプションは1つだけ：月額 {monthly} {tax} {perMonth}、または四半期 {quarterly} {tax} {perQuarter}（{discount}、月あたり {quarterlyMonthly} {tax} {perMonth}）。日常管理と月次フォローが含まれます。",
    includedTitle: "サブスクリプションに含まれるものは？",
    includedIntro:
      "見込み客の開拓とフォローに必要なすべて：専用ワークスペース、選んだ最大10個の接続アカウント、各キャンペーン、フォロー、日々の管理。外部サービスの契約（Unipile、メール、WhatsApp番号）はお客様名義のままです。",
    features: [
      "専用ワークスペース：25ユーザー、50 000件の連絡先",
      "すぐに送れるチャネル：選んだ最大10個の接続アカウント（LinkedIn、WhatsApp、Gmail / Google Workspace）",
      "同時進行できるキャンペーン2本、月最大2 500件の新規見込み客に接触",
      "日常管理まで対応：キャンペーン、フォロー、返信の仕分け、アポイントの追跡",
      "オンデマンドの新規開拓：検証済みの連絡先を既存リストに追加",
      "月次フォロー：60分のレビューと月次レポート",
      "アクセスが揃い次第、5〜10営業日で稼働",
    ],
    periodTitle: "月払いと四半期払い、どちらを選ぶ？",
    periodDesc:
      "四半期払いなら30 %割引。3か月の最低契約期間は稼働開始からです。その後は30日前の通知で継続できます。",
    monthly: "月払い",
    quarterly: "四半期払い",
    discountBadge: "−30 %",
    tax: "税抜",
    perMonth: "/ 月",
    perQuarter: "/ 四半期",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "月次請求。最初の3か月以降は契約縛りなし。",
    quarterlyInsteadOf: "通常価格",
    quarterlyDelta: "· 月あたり {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "四半期払い：{quarterlyMonthly} {tax} {perMonth}。",
    quarterlySavings: "四半期の節約額：{savings} {tax} {perQuarter}。",
    setupPrefix: "+ {setup} {tax} の初期費用（1回）。初回四半期：",
    setupSuffix: "。",
    depositLabel: "ご注文時の手付金",
    balanceLabel: "稼働開始時の残金",
    thenMonthly: "その後は毎月",
    thenQuarterly: "その後は四半期ごと",
    ctaLabel: "ワークスペースを申し込む",
    ctaMicrocopy:
      "Stripe による安全な決済：ご注文時に手付金 {deposit} {tax}。残金とサブスクリプションは本番稼働時に決済します。",
    demoEndedStrong: "デモはここまでです。",
    demoEndedRest: "ワークスペースはご確認いただけました。オンラインで直接お申し込みいただけます。",
  },
  stack: {
    title: "ICEKEYを使うために、今のツールを変える必要はありますか？",
    description:
      "いいえ、ICEKEYはお客様のアカウント（LinkedInとWhatsAppはUnipile経由、GmailとGoogle WorkspaceはGoogle経由）につながり、今のツールを変えずに使えます。決済、予約、AIには実績あるツールを使います。インストールするソフトはありません。",
    toolDockLabel: "ICEKEYと連携するツール",
  },
  faq: {
    eyebrow: "FAQ",
    title: "お申し込み前に知っておきたいこと。",
    description:
      "お申し込み前によくある質問への、率直な回答。",
    items: [
      {
        q: "ICEKEYとは何ですか？",
        a: "人材紹介会社・ヘッドハンターのための営業開拓とフォローのワークスペースです。保有するキーマンのリスト、メール・LinkedIn・WhatsAppのキャンペーン、フォロー、返信、アポイントを一つにまとめます。",
      },
      {
        q: "月額 2 000 €（税抜）または四半期 4 200 €（税抜、−30 %）のサブスクリプションには何が含まれますか？",
        a: "専用ワークスペース、25ユーザー、50 000件の連絡先、選んだ最大10個の接続アカウント（顧客ワークスペースごとに最大10個）：LinkedIn、WhatsApp、Gmail / Google Workspace。さらに進行中のキャンペーン2本、日常管理、新規開拓、研修、月次フォロー。",
      },
      {
        q: "アカウントはいくつ接続できますか？",
        a: "顧客ワークスペースごとに、選んだ最大10アカウントまで接続できます。LinkedIn、WhatsApp、Gmail / Google Workspaceの間で自由に配分できます。組み合わせにかかわらず合計は10アカウントまでです。",
      },
      {
        q: "注文の流れを教えてください。",
        a: "ご注文はトップページから直接行えます。「ワークスペースを申し込む」ボタンから Stripe の安全な決済に進みます。手付金 250 €（税抜）を支払い、契約書とDPAを受け取ると、ワークスペースが稼働します。残金 250 €（税抜）とサブスクリプション（月額 2 000 € 税抜、または四半期 4 200 € 税抜、−30 %）は本番稼働時に支払います。Stripeがサブスクリプションの支払いを確認すると利用が開始されます。",
      },
      {
        q: "四半期払いはできますか？",
        a: "はい。四半期プランは四半期 4 200 €（税抜）、月あたり 1 400 €（税抜）で、通常価格 6 000 €（税抜）から30 %割引です。3か月の最低契約期間とその他の条件は同じです。",
      },
      {
        q: "ICEKEYはどんな企業向けですか？",
        a: "人事責任者、経営者、事業部長との取引を広げる専門人材紹介会社・ヘッドハンター向けです。汎用の人材派遣プラットフォーム、質を問わない大量採用、孤立したフリーランス採用担当者、営業活動を行っていない人材紹介会社には向きません。",
      },
      {
        q: "新規開拓も含まれますか？",
        a: "はい。日常管理では既存のキーマンリストを活用し、キャンペーン、フォロー、アポイント、返信の仕分けを行います。新規開拓では顧客プロフィールに合う検証済みのキーマンを追加し、月最大2 500名の新規キーマンに接触できます。",
      },
      {
        q: "最低契約期間はありますか？",
        a: "はい。稼働開始から3か月です。その後は月払いまたは四半期払いで継続し、30日前の通知で解約できます。料金は12か月間保証されます。",
      },
      {
        q: "外部サービスの契約は含まれますか？",
        a: "いいえ。Unipileの契約、Google Workspace / Gmailのアカウント、WhatsApp番号はお客様名義・お客様負担です。OpenRouterはICEKEYが提供・負担します。通話録音はオプションです。",
      },
      {
        q: "Microsoft 365には対応していますか？",
        a: "まだ対応していません。ICEKEYはGoogle Workspace / Gmailでメールを読み取り・送信します。Microsoft 365とOutlookはまだ対応していません。",
      },
      {
        q: "稼働までどのくらいかかりますか？",
        a: "J0から2〜3営業日でワークスペースを作成し、その後5〜10営業日でアカウント接続、テスト、チーム研修を行います。",
      },
    ],
  },
  closing: {
    line1: "今月、いくつの案件を獲得できますか？",
    line2: "ワークスペースを申し込んで、答えを出しましょう。",
    subtitle:
      "明確な範囲と確定価格。ご注文の前に、保有リスト、コンサルタント、予算をご確認いただけます。オンラインで直接お申し込みいただけます。",
  },
  footer: {
    tagline: "営業開拓は進む。コンサルタントは成約に集中。",
    pageTitle: "ページ",
    startTitle: "始める",
    legalTitle: "法的情報",
    ariaLabel: "フッター",
    pageLinks: ["概要", "日常管理", "新規開拓", "料金", "FAQ"],
    legalLinks: ["法的枠組み", "販売条件（CGV）", "業務委託契約", "DPA", "プライバシー", "委託先", "SLA"],
    backToTop: "ページの先頭へ",
    rights: "© 2026 ICEKEY by SUCCESSNFB. 無断転載を禁じます。",
    legalNoticeLabel: "運営情報",
  },
};

export default copy;
