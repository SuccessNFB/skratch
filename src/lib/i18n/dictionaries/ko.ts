import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("인재 서치펌·헤드헌터 영업 개발과 답장 분류"),
    description:
      "ICEKEY가 영업 발굴을 진행하고, 컨설턴트는 성사에 집중합니다. 서치펌과 헤드헌터를 위한 캠페인, 팔로우업, 답장 분류를 한곳에서.",
    ogAlt: "ICEKEY Analytics 화면: 잠재 고객, 캠페인, 답장, 미팅, 팔로우업.",
  },
  schema: {
    serviceName: "서치펌·헤드헌터를 위한 영업 개발과 포지션 관리",
    serviceType: "영업 개발과 포지션 관리",
    serviceDescription:
      "ICEKEY는 서치펌과 헤드헌터의 영업 개발을 관리합니다. 이메일, LinkedIn, WhatsApp 캠페인, 팔로우업, 미팅 추적, 분류된 답장을 한곳에 모으고 요청 시 검증된 의사결정자를 추가합니다.",
    audience: "서치펌과 헤드헌터",
    offerMonthly: "월간 구독",
    offerQuarterly: "분기 구독(−30 %)",
    offerSetup: "초기 설정",
    home: "홈",
    pricing: "가격",
  },
  selectorLabel: "언어 변경",
  selectorClose: "닫기",
  languagePalette: {
    searchPlaceholder: "언어 검색…",
    regionsLabel: "지역",
    languagesLabel: "언어",
    all: "전체",
    regions: { Europe: "유럽", Americas: "아메리카", Asia: "아시아" },
    noResults: "언어를 찾을 수 없습니다",
    noResultsHint: "다른 이름이나 코드(예: KO)를 시도해 보세요.",
    clear: "검색 지우기",
    countOne: "언어 {n}개",
    countMany: "언어 {n}개",
  },
  hero: {
    titleLine1: "영업 발굴은 맡기고,",
    titleLine2: "컨설턴트는 성사에 집중하세요.",
    subtitle:
      "ICEKEY가 캠페인을 실행하고 답장을 분류하며 팔로우업을 준비합니다.\n고객사를 넓히는 서치펌과 헤드헌터를 위해.",
    primaryCta: "워크스페이스 주문하기",
    secondaryCta: "계정 없이 데모 보기",
    priceCta: "가격 보기",
    appLabel: "가격 보기",
    navLabel: "페이지 메뉴",
    nav: ["개요", "매일 관리", "신규 발굴", "가격 및 플랜"],
    badge: "관리 + 신규 발굴",
    cardLeft: { title: "답장이 도착했습니다.", line: "고객 카드, 이력,\n준비된 답장 초안." },
    cardRight: { title: "보유 캠페인.", line: "이메일, LinkedIn,\nWhatsApp, 팔로우업." },
    trusted: "기업별\n전용 워크스페이스.",
    calm: "매일 아침\n답장 분류 완료.",
    panels: {
      prospects: { title: "잠재 고객", note: "보유 풀" },
      email: { title: "E-mail", note: "답장 분류" },
      whatsapp: { title: "WhatsApp", note: "하나의 대화" },
      calls: { title: "통화", note: "기록됨" },
      inbox: { title: "받은편지함", note: "답장 추적" },
      pipeline: { title: "Pipeline", note: "단계별 진행" },
    },
  },
  overview: {
    eyebrow: "개요",
    title: "다음 포지션을 한 화면에.",
    description:
      "ICEKEY는 보유 인재 풀, 캠페인, 답장, 미팅을 한 화면에 모읍니다. 매일 아침 어떤 의사결정자에게 팔로우업해야 하는지, 각 포지션이 어디까지 진행됐는지 확인할 수 있어 스프레드시트를 열 필요가 없습니다.",
    imageAlt: "ICEKEY Analytics 화면: 답장, 미팅, 답장 감정, 잠재 고객 팔로우업.",
  },
  features: {
    eyebrow: "매일 관리",
    title: "매일 아침, 다음 행동이 준비됩니다.",
    description:
      "ICEKEY는 보유 풀, 캠페인, 팔로우업을 한곳에 모읍니다. 프랙티스, 포지션, 수임 건별로 캠페인을 시작하고 제안된 팔로우업을 승인하기만 하면 됩니다. 컨설턴트가 통제권을 유지하며 중복 입력도 없습니다.",
    ctaNoteDemo: "계정 생성 없이: 계약 전에 도구를 직접 확인하세요.",
    ctaNoteEnded: "직접 주문. Stripe 보안 결제.",
    carousel: {
      email: {
        label: "E-mail",
        description: "보유 목록으로 이메일 캠페인을 보냅니다. 답장마다 고객 카드와 바로 보낼 수 있는 팔로우업이 도착합니다.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "보유 목록으로 초대와 메시지를 보내고, 팔로우업과 기록을 한곳에서 관리합니다.",
      },
      crm: {
        label: "CRM",
        description: "누구에게 언제 팔로우업할지, 각 건이 어디까지 왔는지 모두 카드 안에 정리됩니다.",
      },
      ai: {
        label: "AI",
        description: "매일 아침 답장을 분류하고 검토한 뒤 보낼 수 있는 초안을 함께 준비합니다.",
      },
    },
  },
  prospecting: {
    eyebrow: "신규 발굴",
    title: "보유 풀이 바닥났다면, 검증된 의사결정자를 추가하세요.",
    description:
      "노릴 인사 담당 임원, 경영진, 사업부장을 ICEKEY에 알려주세요. ICEKEY가 연락처를 검증해 맥락과 함께 보유 풀에 추가합니다. 첫 접근 메시지도 바로 작성할 수 있습니다.",
    cards: [
      {
        q: "어떤 고객 프로필을 타깃으로 삼나요?",
        a: "업종, 직무, 규모, 구매 신호까지 지정해 누구를 찾을지 직접 정합니다.",
      },
      {
        q: "새 연락처는 어떻게 받나요?",
        a: "필요할 때 검색을 요청합니다. ICEKEY가 연락처를 검증해 보유 목록에 추가합니다.",
      },
      {
        q: "새 고객 카드에는 무엇이 들어 있나요?",
        a: "연락처가 맥락과 함께 도착해 첫 연락과 팔로우업에 바로 사용할 수 있습니다.",
      },
    ],
  },
  glance: {
    eyebrow: "팔로우업",
    lead: "누가 답장했는지,",
    middle: "포지션이 어디까지 진행됐는지,",
    tail: "어떤 답장을 보낼지?",
    description:
      "모든 대화가 카드에 남아, 누가 답장했는지, 포지션이 어디까지 진행됐는지, 어떤 초안을 보낼지 한눈에 보입니다. 이메일이나 스프레드시트를 뒤지지 않고 몇 분 만에 답장할 수 있습니다.",
    media: {
      emailAlt: "이메일 캠페인 화면",
      emailTitle: "이메일 캠페인",
      emailCaption: "데모: 기간 동안 이메일 609통 발송, 답장 22건.",
      inboxAlt: "받은편지함 화면",
      inboxTitle: "받은편지함",
      inboxCaption: "답장을 열면 고객 카드와 초안이 표시됩니다.",
    },
    stats: [
      { value: "10", label: "선택 가능한 계정" },
      { value: "1", label: "연락처당 통합 이력" },
      { value: "0", label: "중복 입력" },
      { value: "5–10", label: "일 만에 시작" },
    ],
    cta: "데모에서 분류된 답장 보기",
  },
  pricing: {
    eyebrow: "가격",
    title: "명확한 가격, 추가 소프트웨어 구매 없음.",
    intro:
      "구독 하나로: 월 {monthly} {tax} {perMonth} 또는 분기 {quarterly} {tax} {perQuarter}({discount}, 월 {quarterlyMonthly} {tax} {perMonth}). 매일 관리와 월간 팔로우업이 포함됩니다.",
    includedTitle: "구독에 무엇이 포함되나요?",
    includedIntro:
      "잠재 고객 발굴과 관리에 필요한 모든 것: 전용 워크스페이스, 선택한 연결 계정 최대 10개, 캠페인, 팔로우업, 매일 관리. 서드파티 구독(Unipile, 이메일, WhatsApp 번호)은 계속 고객님 명의로 유지됩니다.",
    features: [
      "전용 워크스페이스: 사용자 25명, 연락처 50 000개",
      "바로 발송 가능한 채널: 선택한 연결 계정 최대 10개(LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "활성 캠페인 2개, 월 최대 신규 잠재 고객 2 500명에게 연락",
      "매일 관리 대행: 캠페인, 팔로우업, 답장 분류, 미팅 추적",
      "요청 기반 신규 발굴: 검증된 연락처를 보유 목록에 추가",
      "월간 팔로우업: 60분 리뷰와 월간 보고서",
      "액세스가 준비되면 5~10 영업일 내 가동",
    ],
    periodTitle: "월 결제와 분기 결제, 무엇을 고를까요?",
    periodDesc:
      "분기 결제 시 30 % 할인. 3개월 최소 약정은 가동 시작일부터 적용됩니다. 이후에는 30일 전 통보로 구독을 계속할 수 있습니다.",
    monthly: "월 결제",
    quarterly: "분기 결제",
    discountBadge: "−30 %",
    tax: "부가세 별도",
    perMonth: "/ 월",
    perQuarter: "/ 분기",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "월별 청구, 첫 3개월 이후 약정 없음.",
    quarterlyInsteadOf: "기존 가격",
    quarterlyDelta: "· 월 {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "분기 결제: {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "분기 절약액: {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} 1회 설치비. 첫 분기: ",
    setupSuffix: ".",
    depositLabel: "주문 계약금",
    balanceLabel: "가동 시 잔금",
    thenMonthly: "이후 매월",
    thenQuarterly: "이후 매 분기",
    ctaLabel: "워크스페이스 주문하기",
    ctaMicrocopy:
      "Stripe 보안 결제: 주문 시 계약금 {deposit} {tax}. 잔금과 구독료는 서비스 오픈 시 결제합니다.",
    demoEndedStrong: "데모는 여기까지입니다.",
    demoEndedRest: "워크스페이스를 확인하셨습니다. 온라인에서 바로 주문하세요.",
  },
  stack: {
    title: "ICEKEY를 쓰려면 기존 도구를 바꿔야 하나요?",
    description:
      "아니요, ICEKEY는 고객님의 계정(LinkedIn과 WhatsApp은 Unipile 경유, Gmail과 Google Workspace는 Google 경유)에 연결되며 기존 도구를 바꾸지 않아도 됩니다. 결제, 예약, AI에는 검증된 도구를 사용합니다. 설치할 소프트웨어는 없습니다.",
    toolDockLabel: "ICEKEY와 연결된 도구",
  },
  faq: {
    eyebrow: "FAQ",
    title: "주문 전 알아두실 것.",
    description:
      "주문 전에 자주 받는 질문에 대한 직접적인 답변.",
    items: [
      {
        q: "ICEKEY는 무엇인가요?",
        a: "서치펌과 헤드헌터를 위한 영업 발굴·팔로우업 워크스페이스입니다. 보유 의사결정자 풀, 이메일·LinkedIn·WhatsApp 캠페인, 팔로우업, 답장, 미팅을 하나로 모읍니다.",
      },
      {
        q: "월 2 000 €(부가세 별도) 또는 분기 4 200 €(부가세 별도, −30 %) 구독에는 무엇이 포함되나요?",
        a: "전용 워크스페이스, 사용자 25명, 연락처 50 000개, 선택한 연결 계정 최대 10개(고객 워크스페이스당 최대 10개): LinkedIn, WhatsApp, Gmail / Google Workspace. 여기에 활성 캠페인 2개, 매일 관리, 신규 발굴, 교육, 월간 팔로우업이 포함됩니다.",
      },
      {
        q: "계정은 몇 개까지 연결할 수 있나요?",
        a: "고객 워크스페이스당 선택한 연결 계정 최대 10개까지, LinkedIn, WhatsApp, Gmail / Google Workspace 중에서 자유롭게 배분할 수 있습니다. 조합과 관계없이 총 10개를 넘을 수 없습니다.",
      },
      {
        q: "주문 절차는 어떻게 되나요?",
        a: "주문은 홈페이지에서 바로 진행됩니다. '워크스페이스 주문하기' 버튼이 Stripe 보안 결제로 연결됩니다. 계약금 250 €(부가세 별도)를 결제하고 계약서와 DPA를 받으면 워크스페이스가 가동됩니다. 잔금 250 €(부가세 별도)와 구독료(월 2 000 € 또는 분기 4 200 €, 부가세 별도, −30 %)는 가동 시 결제하며, Stripe가 구독 결제를 확인하면 접근 권한이 열립니다.",
      },
      {
        q: "분기 결제가 가능한가요?",
        a: "네. 분기 구독은 분기 4 200 €(부가세 별도), 월 1 400 €(부가세 별도)로 기존 6 000 €(부가세 별도) 대비 30 % 할인입니다. 3개월 약정과 기타 조건은 동일합니다.",
      },
      {
        q: "어떤 기업에 적합한가요?",
        a: "인사 담당 임원, 경영진, 사업부장과 고객 관계를 넓히는 전문 서치펌과 헤드헌터에게 적합합니다. 범용 인력 파견 플랫폼, 자격 요건 없는 대량 채용, 단독 프리랜서 리크루터, 적극적인 영업 활동이 없는 서치펌에는 적합하지 않습니다.",
      },
      {
        q: "신규 발굴도 포함되나요?",
        a: "네. 매일 관리는 기존 의사결정자 풀을 다루며 캠페인, 팔로우업, 미팅, 답장 분류를 진행합니다. 신규 발굴은 고객 프로필에 맞는 검증된 새 의사결정자를 추가해 월 최대 2 500명의 신규 의사결정자에게 연락할 수 있습니다.",
      },
      {
        q: "약정 기간이 있나요?",
        a: "네. 가동 시작부터 3개월입니다. 이후에는 월 또는 분기 단위로 계속되며 30일 전 통보로 해지할 수 있습니다. 요금은 12개월간 보장됩니다.",
      },
      {
        q: "서드파티 구독도 포함되나요?",
        a: "아니요. Unipile 구독, Google Workspace / Gmail 계정, WhatsApp 번호는 고객 명의와 비용으로 유지됩니다. OpenRouter는 ICEKEY가 제공하고 비용을 부담합니다. 통화 녹음은 옵션입니다.",
      },
      {
        q: "Microsoft 365도 지원하나요?",
        a: "아직 지원하지 않습니다. ICEKEY는 Google Workspace / Gmail로 이메일을 읽고 보냅니다. Microsoft 365와 Outlook은 아직 지원되지 않습니다.",
      },
      {
        q: "시작까지 얼마나 걸리나요?",
        a: "J0부터 2~3 영업일이면 워크스페이스를 만들고, 이후 5~10 영업일 동안 계정 연결, 테스트, 팀 교육을 진행합니다.",
      },
    ],
  },
  closing: {
    line1: "이번 달 몇 건의 수임을 성사시킬 수 있을까요?",
    line2: "워크스페이스를 주문하고 확인해 보세요.",
    subtitle:
      "명확한 범위와 확정 가격. 주문 전에 보유 풀, 컨설턴트, 예산을 확인하실 수 있습니다. 온라인에서 바로 주문하세요.",
  },
  footer: {
    tagline: "영업 발굴은 ICEKEY가, 성사는 컨설턴트가 합니다.",
    pageTitle: "페이지",
    startTitle: "시작하기",
    legalTitle: "법적 정보",
    ariaLabel: "푸터",
    pageLinks: ["개요", "매일 관리", "신규 발굴", "가격", "FAQ"],
    legalLinks: ["법적 체계", "판매 약관(CGV)", "서비스 계약", "DPA", "개인정보 처리방침", "수탁사", "SLA"],
    backToTop: "맨 위로",
    rights: "© 2026 ICEKEY by SUCCESSNFB. 모든 권리 보유.",
    legalNoticeLabel: "법적 고지",
  },
};

export default copy;
