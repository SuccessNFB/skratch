import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("猎头与招聘公司获客、跟进与回复分类"),
    description:
      "您的获客流程在运转，您的顾问专注入职。为招聘公司与猎头提供邮件、LinkedIn 和 WhatsApp 营销活动、跟进和回复分类。",
    ogAlt: "ICEKEY Analytics 界面：潜在客户、营销活动、回复、预约与跟进。",
  },
  schema: {
    serviceName: "面向招聘公司和猎头的销售获客与职位跟进",
    serviceType: "销售获客与职位跟进",
    serviceDescription:
      "ICEKEY 为招聘公司和猎头管理获客：邮件、LinkedIn 和 WhatsApp 营销活动、跟进、会面跟踪以及分类好的回复。按需补充经过验证的决策人。",
    audience: "招聘公司和猎头",
    offerMonthly: "按月订阅",
    offerQuarterly: "按季度订阅（−30 %）",
    offerSetup: "开通服务",
    home: "首页",
    pricing: "价格",
  },
  selectorLabel: "切换语言",
  selectorClose: "关闭",
  languagePalette: {
    searchPlaceholder: "搜索语言…",
    regionsLabel: "地区",
    languagesLabel: "语言",
    all: "全部",
    regions: { Europe: "欧洲", Americas: "美洲", Asia: "亚洲" },
    noResults: "未找到语言",
    noResultsHint: "请尝试其他名称或代码，例如 ZH-CN。",
    clear: "清除搜索",
    countOne: "{n} 种语言",
    countMany: "{n} 种语言",
  },
  hero: {
    titleLine1: "获客流程在运转。",
    titleLine2: "顾问专注成单。",
    subtitle:
      "ICEKEY 启动您的营销活动、分类回复并准备好跟进。\n面向拓展客户群的招聘公司和猎头。",
    primaryCta: "订购您的工作空间",
    secondaryCta: "免账号查看演示",
    priceCta: "查看价格",
    appLabel: "查看价格",
    navLabel: "页面导航",
    nav: ["概览", "日常管理", "获客", "价格与方案"],
    badge: "管理 + 获客",
    cardLeft: { title: "收到回复。", line: "客户档案、历史记录\n和现成草稿。" },
    cardRight: { title: "您的营销活动。", line: "邮件、LinkedIn、\nWhatsApp 和跟进。" },
    trusted: "每家招聘公司\n独立工作区。",
    calm: "每天早晨\n回复已分类。",
    panels: {
      prospects: { title: "潜在客户", note: "您的决策人库" },
      email: { title: "E-mail", note: "回复已分类" },
      whatsapp: { title: "WhatsApp", note: "统一对话" },
      calls: { title: "通话", note: "已跟进" },
      inbox: { title: "收件箱", note: "回复已跟踪" },
      pipeline: { title: "Pipeline", note: "阶段清晰" },
    },
  },
  overview: {
    eyebrow: "概览",
    title: "接下来的职位，全部在一个界面。",
    description:
      "ICEKEY 把您的决策人库、营销活动、回复和会面集中在一个界面。每天早上，您一眼看清该跟进哪位决策人、每个职位进展到哪一步，不必再打开表格。",
    imageAlt: "ICEKEY Analytics 界面：回复、预约、回复情绪和潜在客户跟进。",
  },
  features: {
    eyebrow: "日常管理",
    title: "每天早上，下一步行动已经准备好。",
    description:
      "ICEKEY 把您的决策人库、营销活动和跟进集中在一个工作区。您为一个业务线、一个职位或一个委托启动营销活动，再确认系统建议的跟进。顾问保持掌控，也不会重复录入。",
    ctaNoteDemo: "无需注册账号：先看工具，再做决定。",
    ctaNoteEnded: "直接下单。通过 Stripe 安全支付。",
    carousel: {
      email: {
        label: "E-mail",
        description: "您的邮件营销活动从现有联系人库出发。每封回复都带着客户档案和现成的跟进。",
      },
      linkedin: {
        label: "LinkedIn",
        description: "在您的决策人库中发送邀请和消息，跟进与记录都在同一处。",
      },
      crm: {
        label: "CRM",
        description: "该跟进谁、什么时候跟进、每个职位进展到哪一步：全部在档案里。",
      },
      ai: {
        label: "AI",
        description: "每天早上回复自动分类，并附上一份可审阅、可直接发送的草稿。",
      },
    },
  },
  prospecting: {
    eyebrow: "获客",
    title: "决策人库快用完了？补充经过验证的决策人。",
    description:
      "告诉 ICEKEY 您想找哪些人力资源总监、高管或业务单元负责人。ICEKEY 核验联系方式，把联系人加入您的库，并附上背景信息。您可以据此写出个性化的第一封联系邮件。",
    cards: [
      {
        q: "系统为您锁定哪些客户画像？",
        a: "行业、职能、规模和购买信号：由您决定系统在找谁。",
      },
      {
        q: "如何获得新联系人？",
        a: "您按需提交搜索。ICEKEY 核验联系方式，并把联系人添加到您的库中。",
      },
      {
        q: "每条新档案包含什么？",
        a: "联系人带着背景信息到来，可直接用于第一次联系和后续跟进。",
      },
    ],
  },
  glance: {
    eyebrow: "跟进",
    lead: "谁回复了，",
    middle: "职位进展到哪一步，",
    tail: "该发哪份回复？",
    description:
      "所有往来都留在档案里：谁回复了、职位进展到哪一步、该发哪份草稿。您几分钟内就能回复，不用翻邮箱或表格。",
    media: {
      emailAlt: "邮件营销活动界面",
      emailTitle: "邮件营销活动",
      emailCaption: "演示数据：期间发送 609 封邮件，收到 22 条回复。",
      inboxAlt: "收件箱界面",
      inboxTitle: "收件箱",
      inboxCaption: "打开回复即可查看档案和回复草稿。",
    },
    stats: [
      { value: "10", label: "任选已连接账号" },
      { value: "1", label: "每位联系人统一历史" },
      { value: "0", label: "重复录入" },
      { value: "5–10", label: "天即可启动" },
    ],
    cta: "查看演示中一条分类好的回复",
  },
  pricing: {
    eyebrow: "价格",
    title: "价格清楚，无需购买软件。",
    intro:
      "一个订阅：每月 {monthly} {tax} {perMonth}，或每季度 {quarterly} {tax} {perQuarter}（{discount}，即每月 {quarterlyMonthly} {tax} {perMonth}）。日常管理和每月跟进已包含。",
    includedTitle: "您的订阅包含什么？",
    includedIntro:
      "获客和跟进客户所需的一切：专属工作区、最多 10 个任选已连接账号、营销活动、跟进和日常管理。第三方订阅（Unipile、邮箱、WhatsApp 号码）仍归您名下。",
    features: [
      "专属工作区：25 个用户、50 000 个联系人",
      "可直接发信的渠道：最多 10 个任选已连接账号（LinkedIn、WhatsApp、Gmail / Google Workspace）",
      "2 个进行中的营销活动，每月最多联系 2 500 位新潜在客户",
      "日常管理全包：营销活动、跟进、回复分类和会面跟踪",
      "按需获客：经过验证的联系人加入您的联系人库",
      "每月跟进：60 分钟复盘和一份月度报告",
      "权限齐备后，5 至 10 个工作日内上线",
    ],
    periodTitle: "按月还是按季度：怎么选？",
    periodDesc:
      "按季度付费可省 30%。3 个月承诺期从上线起算。之后，订阅按 30 天通知期继续。",
    monthly: "按月",
    quarterly: "按季度",
    discountBadge: "−30 %",
    tax: "不含税",
    perMonth: "/ 月",
    perQuarter: "/ 季度",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "按月计费，前 3 个月后无承诺期。",
    quarterlyInsteadOf: "原价",
    quarterlyDelta: "· 即 {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "按季度付费：{quarterlyMonthly} {tax} {perMonth}。",
    quarterlySavings: "每季度节省：{savings} {tax} {perQuarter}。",
    setupPrefix: "+ {setup} {tax} 一次性开通费。首季度：",
    setupSuffix: "。",
    depositLabel: "下单定金",
    balanceLabel: "上线余款",
    thenMonthly: "之后每月",
    thenQuarterly: "之后每季度",
    ctaLabel: "订购您的工作空间",
    ctaMicrocopy:
      "通过 Stripe 安全支付：下单时支付定金 {deposit} {tax}。余款和订阅费在上线时支付。",
    demoEndedStrong: "演示到此结束。",
    demoEndedRest: "您已看过工作区，可直接在线订购您的工作空间。",
  },
  stack: {
    title: "使用 ICEKEY 需要更换现有工具吗？",
    description:
      "不需要：ICEKEY 接入您的账号（LinkedIn 和 WhatsApp 通过 Unipile；Gmail 和 Google Workspace 通过 Google），无需更换现有工具。它使用支付、会面和 AI 领域的成熟工具。您无需安装任何软件。",
    toolDockLabel: "与 ICEKEY 连接的工具",
  },
  faq: {
    eyebrow: "FAQ",
    title: "订购前需要了解的事项。",
    description: "订购前最常见问题的直接答案。",
    items: [
      {
        q: "ICEKEY 是什么？",
        a: "面向招聘公司和猎头的获客与跟进工作区。它把您的决策人库、邮件、LinkedIn 和 WhatsApp 营销活动、跟进、回复和预约集中在一起。",
      },
      {
        q: "每月 2 000 €（不含税）或每季度 4 200 €（不含税，−30 %）的订阅包含什么？",
        a: "专属工作区、25 个用户、50 000 个联系人、最多 10 个任选已连接账号（每个客户工作区最多 10 个）：LinkedIn、WhatsApp、Gmail / Google Workspace。另含 2 个进行中的营销活动、日常管理、获客、培训和每月跟进。",
      },
      {
        q: "我可以连接多少个账号？",
        a: "每个客户工作区最多可选择 10 个已连接账号，可自由分配在 LinkedIn、WhatsApp、Gmail / Google Workspace 之间。无论怎样组合，总数不超过 10 个账号。",
      },
      {
        q: "下单流程是怎样的？",
        a: "您可以直接在首页下单：点击“订购您的工作空间”按钮即可进入 Stripe 安全支付。支付定金 250 €（不含税）并收到合同和 DPA 后，工作区即上线。上线时支付余款 250 €（不含税）和订阅费（每月 2 000 € 不含税，或每季度 4 200 € 不含税，−30 %）；Stripe 确认订阅付款后即开放访问权限。",
      },
      {
        q: "可以按季度付款吗？",
        a: "可以。按季度订阅为每季度 4 200 € 不含税，即每月 1 400 € 不含税，原价 6 000 € 不含税：优惠 30 %。3 个月承诺期和其他条件保持不变。",
      },
      {
        q: "ICEKEY 适合哪些企业？",
        a: "适合与人力资源总监、高管和业务单元负责人拓展客户群的专业招聘公司和猎头。不适合通才型临时用工平台、低质量的大批量招聘、单打独斗的自由招聘顾问，或没有主动商务拓展的招聘公司。",
      },
      {
        q: "包含获客吗？",
        a: "包含。日常管理负责您现有的决策人库：营销活动、跟进、预约和回复分类。获客则按您的客户画像补充经过验证的新决策人，每月最多联系 2 500 位新决策人。",
      },
      {
        q: "有承诺期吗？",
        a: "有：从上线起 3 个月。之后按月度或季度续订，提前 30 天通知即可终止。价格保证 12 个月不变。",
      },
      {
        q: "第三方订阅包含在内吗？",
        a: "不包含。您的 Unipile 订阅、Google Workspace / Gmail 账号和 WhatsApp 号码仍归您所有并由您付费。OpenRouter 由 ICEKEY 提供并支付。通话录音为可选项。",
      },
      {
        q: "支持 Microsoft 365 吗？",
        a: "尚未支持。ICEKEY 通过 Google Workspace / Gmail 读取和发送邮件；Microsoft 365 和 Outlook 暂不支持。",
      },
      {
        q: "需要多久才能启动？",
        a: "从 J0 起，创建您的工作区需要 2 至 3 个工作日，随后连接账号、测试并培训团队需要 5 至 10 个工作日。",
      },
    ],
  },
  closing: {
    line1: "这个月您能签下多少个委托？",
    line2: "订购您的工作空间，找到答案。",
    subtitle:
      "服务范围清晰，价格确定。下单前可查看您的人脉库、顾问和预算。可直接在线下单。",
  },
  footer: {
    tagline: "获客流程在运转。顾问专注成单。",
    pageTitle: "页面",
    startTitle: "开始使用",
    legalTitle: "法律信息",
    ariaLabel: "页脚",
    pageLinks: ["概览", "日常管理", "获客", "价格", "FAQ"],
    legalLinks: ["法律框架", "通用销售条款（CGV）", "服务合同", "DPA", "隐私政策", "分包商", "SLA"],
    backToTop: "返回顶部",
    rights: "© 2026 ICEKEY by SUCCESSNFB. 保留所有权利。",
    legalNoticeLabel: "法律声明",
  },
};

export default copy;
