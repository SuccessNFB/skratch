import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Prospecção para recrutamento e headhunters"),
    description:
      "Campanhas de e-mail, LinkedIn e WhatsApp, follow-ups e respostas triadas para consultorias de recrutamento e headhunters.",
    ogAlt: "Tela Analytics do ICEKEY: prospects, campanhas, respostas, reuniões e acompanhamento.",
  },
  schema: {
    serviceName: "Prospecção comercial e acompanhamento de mandatos para consultorias de recrutamento e headhunters",
    serviceType: "Prospecção comercial e acompanhamento de mandatos",
    serviceDescription:
      "O ICEKEY gerencia a prospecção de consultorias de recrutamento e headhunters: campanhas de e-mail, LinkedIn e WhatsApp, follow-ups, acompanhamento de reuniões e respostas triadas. A prospecção adiciona decisores verificados sob demanda.",
    audience: "Consultorias de recrutamento e headhunters",
    offerMonthly: "Assinatura mensal",
    offerQuarterly: "Assinatura trimestral (−30%)",
    offerSetup: "Implantação",
    home: "Início",
    pricing: "Preço",
  },
  selectorLabel: "Alterar idioma",
  selectorClose: "Fechar",
  languagePalette: {
    searchPlaceholder: "Buscar idiomas…",
    regionsLabel: "Regiões",
    languagesLabel: "Idiomas",
    all: "Todos",
    regions: { Europe: "Europa", Americas: "Américas", Asia: "Ásia" },
    noResults: "Nenhum idioma encontrado",
    noResultsHint: "Tente outro nome ou código, por exemplo PT-BR.",
    clear: "Limpar busca",
    countOne: "{n} idioma",
    countMany: "{n} idiomas",
  },
  hero: {
    titleLine1: "Sua prospecção funciona.",
    titleLine2: "Seus consultores fecham.",
    subtitle:
      "O ICEKEY lança suas campanhas, tria as respostas e prepara seus follow-ups.\nPara consultorias de recrutamento e headhunters que ampliam sua carteira de clientes.",
    primaryCta: "Contratar seu espaço",
    secondaryCta: "Ver a demo sem conta",
    priceCta: "Ver o preço",
    appLabel: "Ver o preço",
    navLabel: "Seções",
    nav: ["Visão geral", "Gestão diária", "Prospecção", "Preço e oferta"],
    badge: "GESTÃO + PROSPECÇÃO",
    cardLeft: { title: "Resposta recebida.", line: "Ficha, histórico\ne rascunho pronto." },
    cardRight: { title: "Suas campanhas.", line: "E-mail, LinkedIn,\nWhatsApp, follow-ups." },
    trusted: "Um espaço\npor consultoria.",
    calm: "Respostas triadas\npela manhã.",
    panels: {
      prospects: { title: "Prospects", note: "seu banco" },
      email: { title: "E-mail", note: "respostas triadas" },
      whatsapp: { title: "WhatsApp", note: "uma só conversa" },
      calls: { title: "Ligações", note: "acompanhadas" },
      inbox: { title: "Caixa de entrada", note: "respostas acompanhadas" },
      pipeline: { title: "Pipeline", note: "etapas em dia" },
    },
  },
  overview: {
    eyebrow: "Visão geral",
    title: "Seus próximos mandatos em uma só tela.",
    description:
      "O ICEKEY reúne seu banco de contatos, suas campanhas, respostas e reuniões em uma só tela. Toda manhã, você vê qual decisor deve receber follow-up e em que ponto está cada mandato, sem abrir suas planilhas.",
    imageAlt: "Tela Analytics do ICEKEY: respostas, reuniões, sentimento das respostas e acompanhamento dos prospects.",
  },
  features: {
    eyebrow: "Gestão diária",
    title: "Toda manhã, a próxima ação está pronta.",
    description:
      "O ICEKEY reúne seu banco, suas campanhas e seus follow-ups em um só lugar. Você lança uma campanha para uma prática, uma vaga ou um mandato e valida os follow-ups sugeridos. Seus consultores mantêm o controle, sem duplicar dados.",
    ctaNoteDemo: "Sem criar conta: você conhece a ferramenta antes de se comprometer.",
    ctaNoteEnded: "Pedido direto. Pagamento seguro pelo Stripe.",
    carousel: {
      email: {
        label: "E-mail",
        description:
          "Suas campanhas de e-mail partem da sua base. Cada resposta chega com a ficha e o follow-up pronto.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "Convites e mensagens na sua base, com o acompanhamento e os follow-ups no mesmo lugar.",
      },
      crm: {
        label: "CRM",
        description: "Quem cobrar, quando e em que etapa está cada mandato: tudo fica na ficha.",
      },
      ai: {
        label: "IA",
        description: "As respostas são triadas toda manhã, com um rascunho pronto para revisar e enviar.",
      },
    },
  },
  prospecting: {
    eyebrow: "Prospecção",
    title: "Seu banco está acabando? Adicione decisores verificados.",
    description:
      "Diga ao ICEKEY quais diretores de RH, executivos ou diretores de unidade de negócio você quer atingir. O ICEKEY verifica os dados de contato e adiciona o contato ao seu banco, com o contexto. Você pode escrever uma primeira abordagem personalizada.",
    cards: [
      {
        q: "Quais perfis são buscados para você?",
        a: "Setor, cargo, porte e sinais de compra: você decide quem é buscado.",
      },
      {
        q: "Como receber novos contatos?",
        a: "Você pede uma busca sob demanda. O ICEKEY verifica os dados de contato e adiciona os novos contatos à sua base.",
      },
      {
        q: "O que contém cada nova ficha?",
        a: "O contato chega com o contexto, pronto para sua primeira abordagem e acompanhamento.",
      },
    ],
  },
  glance: {
    eyebrow: "O acompanhamento",
    lead: "Quem respondeu,",
    middle: "em que ponto está o mandato,",
    tail: "e qual resposta enviar?",
    description:
      "Todo o histórico fica na ficha: quem respondeu, em que ponto está o mandato, qual rascunho enviar. Você responde em minutos, sem procurar na caixa de entrada nem em uma planilha.",
    media: {
      emailAlt: "Tela das campanhas de e-mail",
      emailTitle: "Campanhas de e-mail",
      emailCaption: "Demo: 609 e-mails enviados, 22 respostas no período.",
      inboxAlt: "Tela da caixa de entrada",
      inboxTitle: "Caixa de entrada",
      inboxCaption: "A resposta abre a ficha e o rascunho.",
    },
    stats: [
      { value: "10", label: "contas à escolha" },
      { value: "1", label: "histórico por contato" },
      { value: "0", label: "dupla digitação" },
      { value: "5–10", label: "dias para começar" },
    ],
    cta: "Ver uma resposta triada na demo",
  },
  pricing: {
    eyebrow: "O preço",
    title: "Um preço claro, sem precisar comprar software.",
    intro:
      "Uma só assinatura: {monthly} {tax} {perMonth} ou {quarterly} {tax} {perQuarter} ({discount}, ou {quarterlyMonthly} {tax} {perMonth}). A gestão diária e o acompanhamento mensal estão incluídos.",
    includedTitle: "O que sua assinatura inclui?",
    includedIntro:
      "Tudo para prospectar e acompanhar seus clientes: seu espaço, até 10 contas conectadas à sua escolha, as campanhas, os follow-ups e o acompanhamento. As assinaturas de terceiros (Unipile, e-mail, números WhatsApp) continuam em seu nome.",
    features: [
      "Seu espaço dedicado: 25 usuários e 50.000 contatos",
      "Seus canais prontos para escrever: até 10 contas conectadas à sua escolha (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 campanhas ativas, até 2.500 novos prospects contatados por mês",
      "Gestão diária incluída: campanhas, follow-ups, respostas triadas e reuniões acompanhadas",
      "Prospecção sob demanda: contatos verificados adicionados à sua base",
      "Acompanhamento mensal: uma revisão de 60 minutos e um relatório mensal",
      "Entrada em produção em 5 a 10 dias úteis, depois que os acessos estiverem prontos",
    ],
    periodTitle: "Mensal ou trimestral: qual escolher?",
    periodDesc:
      "O pagamento trimestral reduz o preço em 30%. O compromisso de 3 meses começa na entrada em produção. Depois, a assinatura continua com 30 dias de aviso prévio.",
    monthly: "Mensal",
    quarterly: "Trimestral",
    discountBadge: "−30%",
    tax: "sem impostos",
    perMonth: "/ mês",
    perQuarter: "/ trimestre",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Cobrado mensalmente, sem compromisso após os 3 primeiros meses.",
    quarterlyInsteadOf: "em vez de",
    quarterlyDelta: "· ou {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "O trimestral sai a {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Você economiza {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} de implantação, uma só vez. Primeiro trimestre: ",
    setupSuffix: ".",
    depositLabel: "Entrada no pedido",
    balanceLabel: "Saldo na entrada em produção",
    thenMonthly: "Depois, todo mês",
    thenQuarterly: "Depois, todo trimestre",
    ctaLabel: "Contratar seu espaço",
    ctaMicrocopy:
      "Pagamento seguro pelo Stripe: entrada de {deposit} {tax} no pedido. O saldo e a assinatura são pagos na entrada em produção.",
    demoEndedStrong: "A demo termina aqui.",
    demoEndedRest: "Você viu o espaço. Contrate seu espaço diretamente online.",
  },
  stack: {
    title: "Preciso trocar minhas ferramentas para usar o ICEKEY?",
    description:
      "Não: o ICEKEY se conecta às suas contas (LinkedIn e WhatsApp via Unipile; Gmail e Google Workspace via Google), sem trocar suas ferramentas. Ele usa ferramentas reconhecidas para pagamento, reuniões e IA. Você não precisa instalar nenhum software.",
    toolDockLabel: "As ferramentas conectadas ao ICEKEY",
  },
  faq: {
    eyebrow: "FAQ",
    title: "O que saber antes de contratar.",
    description: "Respostas diretas às perguntas que surgem antes de contratar.",
    items: [
      {
        q: "O que é o ICEKEY?",
        a: "Um espaço de prospecção e acompanhamento para consultorias de recrutamento e headhunters. Reúne seu banco de decisores, as campanhas de e-mail, LinkedIn e WhatsApp, os follow-ups, as respostas e as reuniões.",
      },
      {
        q: "O que inclui a assinatura de € 2.000 sem impostos por mês, ou € 4.200 sem impostos por trimestre (−30%)?",
        a: "Um espaço dedicado, 25 usuários, 50.000 contatos, até 10 contas conectadas à sua escolha (máximo de 10 por espaço de cliente): LinkedIn, WhatsApp, Gmail / Google Workspace. Além de 2 campanhas ativas, a gestão diária, a prospecção, o treinamento e o acompanhamento mensal.",
      },
      {
        q: "Quantas contas posso conectar?",
        a: "Até 10 contas conectadas à sua escolha por espaço de cliente, distribuídas livremente entre LinkedIn, WhatsApp e Gmail / Google Workspace. O total não pode passar de 10 contas, qualquer que seja a combinação.",
      },
      {
        q: "Como funciona o pedido?",
        a: "O pedido é feito diretamente na página inicial: o botão «Contratar seu espaço» abre o pagamento seguro pelo Stripe. Você paga a entrada de € 250 sem impostos, recebe o contrato e o DPA e o espaço entra em produção. O saldo de € 250 sem impostos e a assinatura (€ 2.000 sem impostos por mês ou € 4.200 sem impostos por trimestre, −30%) são pagos na entrada em produção; o acesso abre assim que o Stripe confirma o pagamento da assinatura.",
      },
      {
        q: "Dá para pagar por trimestre?",
        a: "Sim. A assinatura trimestral custa € 4.200 sem impostos por trimestre, ou € 1.400 sem impostos por mês, em vez de € 6.000 sem impostos: 30% de desconto. O compromisso de 3 meses e as demais condições continuam iguais.",
      },
      {
        q: "Para quem é o ICEKEY?",
        a: "Para consultorias de recrutamento especializadas e headhunters que desenvolvem uma carteira de clientes com diretores de RH, executivos e diretores de unidade de negócio. Não é para plataformas de trabalho temporário generalistas, recrutamento em massa sem qualificação, recrutadores freelancers isolados ou consultorias sem prospecção ativa.",
      },
      {
        q: "A prospecção está incluída?",
        a: "Sim. A gestão diária trabalha seu banco existente: campanhas, follow-ups, reuniões e respostas triadas. A prospecção adiciona novos decisores verificados ao seu perfil de cliente ideal sob demanda, até 2.500 novos decisores contatados por mês.",
      },
      {
        q: "Existe compromisso?",
        a: "Sim: 3 meses a partir da entrada em produção. Depois, a assinatura continua por períodos mensais ou trimestrais, com 30 dias de aviso prévio. O preço é garantido por 12 meses.",
      },
      {
        q: "As assinaturas de terceiros estão incluídas?",
        a: "Não. Sua assinatura do Unipile, sua conta Google Workspace / Gmail e seus números WhatsApp ficam no seu nome e por sua conta. O OpenRouter é fornecido e pago pelo ICEKEY. As gravações de chamadas são opcionais.",
      },
      {
        q: "O Microsoft 365 é compatível?",
        a: "Ainda não. O ICEKEY lê e envia e-mails pelo Google Workspace / Gmail; Microsoft 365 e Outlook ainda não são suportados.",
      },
      {
        q: "Quanto tempo leva para começar?",
        a: "Conte de 2 a 3 dias úteis para criar seu espaço, depois de 5 a 10 dias úteis para conectar as contas, testar e treinar sua equipe, a partir do dia 0.",
      },
    ],
  },
  closing: {
    line1: "Quantos mandatos você poderia fechar este mês?",
    line2: "Contrate seu espaço para descobrir.",
    subtitle:
      "Escopo claro e preço firme. Você vê seu banco de contatos, seus consultores e seu orçamento antes de contratar. Pedido direto online.",
  },
  footer: {
    tagline: "Sua prospecção funciona. Seus consultores fecham.",
    pageTitle: "Nesta página",
    startTitle: "Começar",
    legalTitle: "Jurídico",
    ariaLabel: "Rodapé",
    pageLinks: ["Visão geral", "Gestão diária", "Prospecção", "Preço", "FAQ"],
    legalLinks: ["Marco jurídico", "Condições de venda", "Contrato", "DPA", "Privacidade", "Subprocessadores", "SLA"],
    backToTop: "Voltar ao topo",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Todos os direitos reservados.",
    legalNoticeLabel: "Aviso legal",
  },
};

export default copy;
