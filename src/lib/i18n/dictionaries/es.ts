import { withBrand } from "@/lib/seo/metaTitle";
import type { MarketingCopy } from "../types";

const copy: MarketingCopy = {
  meta: {
    title: withBrand("Prospección para firmas de selección y headhunters"),
    description:
      "Campañas de email, LinkedIn y WhatsApp, seguimientos y respuestas clasificadas para firmas de selección y headhunters.",
    ogAlt: "Pantalla Analytics de ICEKEY: prospectos, campañas, respuestas, reuniones y seguimiento.",
  },
  schema: {
    serviceName: "Prospección comercial y seguimiento de mandatos para firmas de selección y headhunters",
    serviceType: "Prospección comercial y seguimiento de mandatos",
    serviceDescription:
      "ICEKEY gestiona la prospección de firmas de selección y headhunters: campañas de email, LinkedIn y WhatsApp, seguimientos, control de reuniones y respuestas clasificadas. La prospección añade directivos verificados bajo demanda.",
    audience: "Firmas de selección y headhunters",
    offerMonthly: "Suscripción mensual",
    offerQuarterly: "Suscripción trimestral (−30 %)",
    offerSetup: "Puesta en marcha",
    home: "Inicio",
    pricing: "Precio",
  },
  selectorLabel: "Cambiar de idioma",
  selectorClose: "Cerrar",
  languagePalette: {
    searchPlaceholder: "Buscar idiomas…",
    regionsLabel: "Regiones",
    languagesLabel: "Idiomas",
    all: "Todos",
    regions: { Europe: "Europa", Americas: "América", Asia: "Asia" },
    noResults: "No se encontró ningún idioma",
    noResultsHint: "Prueba otro nombre o un código, por ejemplo ES.",
    clear: "Borrar búsqueda",
    countOne: "{n} idioma",
    countMany: "{n} idiomas",
  },
  hero: {
    titleLine1: "Tu prospección avanza.",
    titleLine2: "Tus consultores colocan.",
    subtitle:
      "ICEKEY lanza tus campañas, clasifica las respuestas y prepara tus seguimientos.\nPara firmas de selección y headhunters que desarrollan su cartera de clientes.",
    primaryCta: "Contratar su espacio",
    secondaryCta: "Ver la demo sin cuenta",
    priceCta: "Ver el precio",
    appLabel: "Ver el precio",
    navLabel: "Secciones",
    nav: ["Vista general", "Gestión diaria", "Prospección", "Precio y oferta"],
    badge: "GESTIÓN + PROSPECCIÓN",
    cardLeft: { title: "Respuesta recibida.", line: "Ficha, historial\ny borrador listo." },
    cardRight: { title: "Tus campañas.", line: "Email, LinkedIn,\nWhatsApp, seguimientos." },
    trusted: "Un espacio\npor firma.",
    calm: "Respuestas clasificadas\ncada mañana.",
    panels: {
      prospects: { title: "Prospectos", note: "tu base" },
      email: { title: "Email", note: "respuestas clasificadas" },
      whatsapp: { title: "WhatsApp", note: "un solo hilo" },
      calls: { title: "Llamadas", note: "seguidas" },
      inbox: { title: "Bandeja", note: "respuestas seguidas" },
      pipeline: { title: "Pipeline", note: "etapas al día" },
    },
  },
  overview: {
    eyebrow: "Vista general",
    title: "Tus próximos mandatos, en una sola pantalla.",
    description:
      "ICEKEY reúne tu base, tus campañas, tus respuestas y tus reuniones en una sola pantalla. Cada mañana ves a qué directivo hacer seguimiento y en qué punto está cada mandato, sin abrir tus hojas de cálculo.",
    imageAlt: "Pantalla Analytics de ICEKEY: respuestas, reuniones, sentimiento de las respuestas y seguimiento de prospectos.",
  },
  features: {
    eyebrow: "Gestión diaria",
    title: "Cada mañana, la próxima acción está lista.",
    description:
      "ICEKEY reúne tu base, tus campañas y tus seguimientos en un mismo lugar. Lanzas una campaña para una práctica, un puesto o un mandato y validas los seguimientos propuestos. Tus consultores mantienen el control, sin duplicar datos.",
    ctaNoteDemo: "Sin crear cuenta: ves la herramienta antes de comprometerte.",
    ctaNoteEnded: "Pedido directo. Pago seguro con Stripe.",
    carousel: {
      email: {
        label: "Email",
        description:
          "Tus campañas de email salen de tu base. Cada respuesta llega con la ficha y el seguimiento listo.",
      },
      linkedin: {
        label: "LinkedIn",
        description: "Invitaciones y mensajes en tu base, con el seguimiento y los relanzamientos en un mismo lugar.",
      },
      crm: {
        label: "CRM",
        description: "A quién relanzar, cuándo y en qué punto está cada mandato: todo está en la ficha.",
      },
      ai: {
        label: "IA",
        description: "Las respuestas se clasifican cada mañana, con un borrador listo para revisar y enviar.",
      },
    },
  },
  prospecting: {
    eyebrow: "Prospección",
    title: "¿Tu base se agota? Añade directivos verificados.",
    description:
      "Dile a ICEKEY qué directores de RR. HH., directivos o directores de unidad de negocio quieres captar. ICEKEY verifica los datos de contacto y añade el contacto a tu base, con su contexto. Puedes escribir un primer acercamiento personalizado.",
    cards: [
      {
        q: "¿Qué perfiles se buscan para ti?",
        a: "Sector, función, tamaño y señales de compra: decides a quién se busca.",
      },
      {
        q: "¿Cómo recibir nuevos contactos?",
        a: "Pides una búsqueda bajo demanda. ICEKEY verifica los datos de contacto y añade los contactos a tu base.",
      },
      {
        q: "¿Qué contiene cada nueva ficha?",
        a: "El contacto llega con su contexto, listo para tu primer acercamiento y su seguimiento.",
      },
    ],
  },
  glance: {
    eyebrow: "El seguimiento",
    lead: "¿Quién ha respondido,",
    middle: "en qué punto está el mandato,",
    tail: "y qué respuesta enviar?",
    description:
      "Todo el intercambio queda en la ficha: quién ha respondido, en qué punto está el mandato, qué borrador enviar. Respondes en unos minutos, sin buscar en tu correo ni en una hoja de cálculo.",
    media: {
      emailAlt: "Pantalla de campañas de email",
      emailTitle: "Campañas de email",
      emailCaption: "Demo: 609 emails enviados y 22 respuestas en el periodo.",
      inboxAlt: "Pantalla de la bandeja de entrada",
      inboxTitle: "Bandeja de entrada",
      inboxCaption: "La respuesta abre la ficha y el borrador.",
    },
    stats: [
      { value: "10", label: "cuentas a elegir" },
      { value: "1", label: "historial por contacto" },
      { value: "0", label: "doble introducción" },
      { value: "5–10", label: "días para arrancar" },
    ],
    cta: "Ver una respuesta clasificada en la demo",
  },
  pricing: {
    eyebrow: "El precio",
    title: "Un precio claro, sin software que comprar.",
    intro:
      "Una sola suscripción: {monthly} {tax} {perMonth} o {quarterly} {tax} {perQuarter} ({discount}, es decir {quarterlyMonthly} {tax} {perMonth}). La gestión diaria y el seguimiento mensual están incluidos.",
    includedTitle: "¿Qué incluye tu suscripción?",
    includedIntro:
      "Todo lo necesario para prospectar y seguir a tus clientes: tu espacio, hasta 10 cuentas conectadas a tu elección, las campañas, los seguimientos y el control. Las suscripciones de terceros (Unipile, email, números de WhatsApp) siguen a tu nombre.",
    features: [
      "Tu espacio dedicado: 25 usuarios y 50.000 contactos",
      "Tus canales listos para escribir: hasta 10 cuentas conectadas a tu elección (LinkedIn, WhatsApp, Gmail / Google Workspace)",
      "2 campañas activas, hasta 2.500 nuevos prospectos contactados al mes",
      "Gestión diaria incluida: campañas, seguimientos, respuestas clasificadas y seguimiento de reuniones",
      "Prospección bajo demanda: contactos verificados añadidos a tu base",
      "Seguimiento mensual: una revisión de 60 minutos y un informe mensual",
      "Salida a producción en 5 a 10 días laborables, una vez reunidos los accesos",
    ],
    periodTitle: "¿Mensual o trimestral: cuál elegir?",
    periodDesc:
      "El pago trimestral reduce el precio un 30 %. El compromiso de 3 meses empieza en la puesta en producción. Después, la suscripción continúa con 30 días de preaviso.",
    monthly: "Mensual",
    quarterly: "Trimestral",
    discountBadge: "−30 %",
    tax: "sin IVA",
    perMonth: "/ mes",
    perQuarter: "/ trimestre",
    srMonthly: "{monthly} {tax} {perMonth}",
    srQuarterly: "{quarterly} {tax} {perQuarter}, {quarterlyMonthly} {tax} {perMonth}",
    monthlyNote: "Facturación mensual, sin compromiso después de los 3 primeros meses.",
    quarterlyInsteadOf: "en lugar de",
    quarterlyDelta: "· es decir {quarterlyMonthly} {tax} {perMonth}",
    monthlySavings: "El trimestral sale a {quarterlyMonthly} {tax} {perMonth}.",
    quarterlySavings: "Ahorras {savings} {tax} {perQuarter}.",
    setupPrefix: "+ {setup} {tax} de puesta en marcha, una sola vez. Primer trimestre: ",
    setupSuffix: ".",
    depositLabel: "Anticipo al pedido",
    balanceLabel: "Resto en la puesta en producción",
    thenMonthly: "Después, cada mes",
    thenQuarterly: "Después, cada trimestre",
    ctaLabel: "Contratar su espacio",
    ctaMicrocopy:
      "Pago seguro con Stripe: anticipo de {deposit} {tax} al hacer el pedido. El resto y la suscripción se pagan en la puesta en producción.",
    demoEndedStrong: "La demo termina aquí.",
    demoEndedRest: "Ya has visto el espacio. Contrata tu espacio directamente en línea.",
  },
  stack: {
    title: "¿Tengo que cambiar mis herramientas para usar ICEKEY?",
    description:
      "No: ICEKEY se conecta a tus cuentas (LinkedIn y WhatsApp vía Unipile; Gmail y Google Workspace vía Google), sin cambiar tus herramientas. Se apoya en herramientas reconocidas para el pago, las reuniones y la IA. No tienes ningún software que instalar.",
    toolDockLabel: "Las herramientas conectadas a ICEKEY",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Lo que debes saber antes de contratar.",
    description: "Respuestas directas a las preguntas que surgen antes de contratar.",
    items: [
      {
        q: "¿Qué es ICEKEY?",
        a: "Un espacio de prospección y seguimiento para firmas de selección y headhunters. Reúne tu base de directivos, las campañas de email, LinkedIn y WhatsApp, los seguimientos, las respuestas y las reuniones.",
      },
      {
        q: "¿Qué incluye la suscripción de 2.000 € sin IVA al mes, o 4.200 € sin IVA al trimestre (−30 %)?",
        a: "Un espacio dedicado, 25 usuarios, 50.000 contactos, hasta 10 cuentas conectadas a tu elección (máximo 10 por espacio de cliente): LinkedIn, WhatsApp, Gmail / Google Workspace. Además, 2 campañas activas, la gestión diaria, la prospección, la formación y el seguimiento mensual.",
      },
      {
        q: "¿Cuántas cuentas puedo conectar?",
        a: "Hasta 10 cuentas conectadas a tu elección por espacio de cliente, repartidas libremente entre LinkedIn, WhatsApp y Gmail / Google Workspace. El total no puede superar las 10 cuentas, sea cual sea la combinación.",
      },
      {
        q: "¿Cómo se realiza el pedido?",
        a: "El pedido se hace directamente desde la página de inicio: el botón «Contratar su espacio» abre el pago seguro con Stripe. Pagas el anticipo de 250 € sin IVA, recibes el contrato y el DPA y se pone en marcha el espacio. El resto de 250 € sin IVA y la suscripción (2.000 € sin IVA al mes o 4.200 € sin IVA al trimestre, −30 %) se pagan en la puesta en producción; el acceso se abre en cuanto Stripe confirma el pago de la suscripción.",
      },
      {
        q: "¿Se puede pagar al trimestre?",
        a: "Sí. La suscripción trimestral cuesta 4.200 € sin IVA al trimestre, es decir 1.400 € sin IVA al mes, en lugar de 6.000 € sin IVA: un 30 % de descuento. El compromiso de 3 meses y las demás condiciones siguen igual.",
      },
      {
        q: "¿A quién se dirige ICEKEY?",
        a: "A firmas de selección especializadas y headhunters que desarrollan una cartera de clientes con directores de RR. HH., directivos y directores de unidad de negocio. No es para plataformas de trabajo temporal generalistas, reclutamiento masivo sin cualificar, reclutadores freelance aislados ni firmas sin labor comercial activa.",
      },
      {
        q: "¿La prospección está incluida?",
        a: "Sí. La gestión diaria trabaja tu base existente: campañas, seguimientos, reuniones y respuestas clasificadas. La prospección añade nuevos directivos verificados a tu perfil de cliente ideal bajo demanda, hasta 2.500 nuevos directivos contactados al mes.",
      },
      {
        q: "¿Hay compromiso?",
        a: "Sí: 3 meses desde la puesta en producción. Después, la suscripción continúa por periodos mensuales o trimestrales, con 30 días de preaviso. El precio está garantizado 12 meses.",
      },
      {
        q: "¿Están incluidas las suscripciones de terceros?",
        a: "No. Tu suscripción de Unipile, tu cuenta de Google Workspace / Gmail y tus números de WhatsApp siguen a tu nombre y a tu cargo. OpenRouter lo proporciona y paga ICEKEY. Las grabaciones de llamadas son opcionales.",
      },
      {
        q: "¿Es compatible con Microsoft 365?",
        a: "Todavía no. ICEKEY lee y envía correos a través de Google Workspace / Gmail; Microsoft 365 y Outlook aún no son compatibles.",
      },
      {
        q: "¿Cuánto se tarda en empezar?",
        a: "Cuenta con 2 a 3 días laborables para crear tu espacio y después de 5 a 10 días laborables para conectar las cuentas, probar y formar a tu equipo, desde el día 0.",
      },
    ],
  },
  closing: {
    line1: "¿Cuántos mandatos podrías cerrar este mes?",
    line2: "Contrate su espacio para saberlo.",
    subtitle:
      "Alcance claro y precio firme. Ve su base, sus consultores y su presupuesto antes de contratar. Pedido directo en línea.",
  },
  footer: {
    tagline: "Tu prospección avanza. Tus consultores colocan.",
    pageTitle: "La página",
    startTitle: "Empezar",
    legalTitle: "Marco legal",
    ariaLabel: "Pie de página",
    pageLinks: ["Vista general", "Gestión diaria", "Prospección", "Precio", "FAQ"],
    legalLinks: ["Marco legal", "Condiciones de venta", "Contrato", "DPA", "Privacidad", "Subencargados", "SLA"],
    backToTop: "Volver arriba",
    rights: "© 2026 ICEKEY by SUCCESSNFB. Todos los derechos reservados.",
    legalNoticeLabel: "Aviso legal",
  },
};

export default copy;
