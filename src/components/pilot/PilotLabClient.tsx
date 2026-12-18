"use client";

import { useState, type KeyboardEvent } from "react";
import type { RemixiconComponentType } from "@remixicon/react";
import type { AiEvaluation, ContactAudit, ImportedContacts } from "@/lib/pilot/types";
import {
  RiArrowRightLine,
  RiAwardLine,
  RiBarChartBoxLine,
  RiDatabase2Line,
  RiRobot2Line,
  RiRocketLine,
} from "@remixicon/react";
import { PILOT_CLIENTS, PILOT_REPLIES, RAW_CONTACTS, SETUP_STATE } from "@/lib/pilot/data";
import { AI_MONTHLY_CAP_USD, auditContacts, evaluateReplies, metricsForClient, setupProgress, totals } from "@/lib/pilot/quality";
import { formatEur } from "@/lib/sales/offer";
import { Panel, Pill, Progress } from "./ui";
import { AiTab } from "./AiTab";
import { DataTab } from "./DataTab";
import { SetupTab } from "./SetupTab";
import { ProofTab } from "./ProofTab";
import { MeasureTab } from "./MeasureTab";

type TabKey = "overview" | "ai" | "data" | "setup" | "proof" | "measure";

const TABS: { id: TabKey; label: string; icon: RemixiconComponentType }[] = [
  { id: "overview", label: "Vue d’ensemble", icon: RiBarChartBoxLine },
  { id: "ai", label: "Qualité IA", icon: RiRobot2Line },
  { id: "data", label: "Données CRM", icon: RiDatabase2Line },
  { id: "setup", label: "Démarrage", icon: RiRocketLine },
  { id: "proof", label: "Preuves", icon: RiAwardLine },
  { id: "measure", label: "Mesure", icon: RiBarChartBoxLine },
];

function Overview({ onOpen, setupState, evaluation, dataAudit }: {
  onOpen: (tab: TabKey) => void;
  setupState: Record<string, Record<string, boolean>>;
  evaluation: AiEvaluation;
  dataAudit: ContactAudit;
}) {
  const all = totals(PILOT_REPLIES);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        {PILOT_CLIENTS.map((client) => {
          const metrics = metricsForClient(client.id, PILOT_REPLIES);
          const progress = setupProgress(client.id, setupState);
          return (
            <Panel key={client.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[15px] font-semibold">{client.name}</p>
                  <p className="mt-1 text-[12px] text-[#6b6862]">{client.sector} · {client.city}</p>
                </div>
                <Pill tone={progress.percent === 100 ? "green" : progress.percent >= 75 ? "orange" : "neutral"}>{client.status}</Pill>
              </div>
              <p className="mt-3 min-h-[40px] text-[12px] leading-5 text-[#55534e]">{client.summary}</p>
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium">Mise en route</span>
                  <span className="text-[#6b6862]">{progress.done}/{progress.total} · {progress.percent} %</span>
                </div>
                <div className="mt-1.5"><Progress value={progress.percent} tone={progress.percent === 100 ? "green" : "orange"} /></div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#eeeae2] pt-3">
                <div><p className="text-[9px] uppercase tracking-[0.08em] text-[#8a857c]">Réponses</p><p className="mt-0.5 text-[18px] font-semibold">{metrics.replies}</p></div>
                <div><p className="text-[9px] uppercase tracking-[0.08em] text-[#8a857c]">RDV</p><p className="mt-0.5 text-[18px] font-semibold">{metrics.meetings}</p></div>
                <div><p className="text-[9px] uppercase tracking-[0.08em] text-[#8a857c]">Missions</p><p className="mt-0.5 text-[18px] font-semibold">{metrics.missions}</p></div>
              </div>
              <p className="mt-3 text-[11px] text-[#8a857c]">Base : {client.baseContacts.toLocaleString("fr-FR")} contacts · {client.channels.length} canaux</p>
            </Panel>
          );
        })}
      </div>

      <Panel className="p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#b45309]">Le parcours testé</p>
            <h2 className="mt-1 text-[20px] font-semibold">De la base au carnet de commandes.</h2>
          </div>
          <Pill tone="green">{all.missions} missions · {formatEur(all.revenueEur)}</Pill>
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-5">
          {[
            [String(RAW_CONTACTS.length), "lignes importées"],
            [String(all.replies), "réponses"],
            [String(all.meetings), "rendez-vous"],
            [String(all.missions), "missions signées"],
            [formatEur(all.revenueEur), "de CA"],
          ].map(([value, label], index) => (
            <div key={label} className="relative rounded-xl border border-[#eeeae2] bg-[#fbfaf7] p-3">
              {index < 4 ? <RiArrowRightLine className="absolute -right-3 top-1/2 hidden size-4 -translate-y-1/2 text-[#c9c3b7] sm:block" /> : null}
              <p className="text-[19px] font-semibold leading-none">{value}</p>
              <p className="mt-1 text-[10px] leading-4 text-[#6b6862]">{label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-5 text-[#8a857c]">Les {RAW_CONTACTS.length} lignes contiennent {dataAudit.unique} contacts uniques et {dataAudit.duplicates} doublons volontaires. Les {all.replies} réponses sont inventées. Les {all.missions} missions aussi.</p>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <Panel className="p-5">
          <p className="text-[14px] font-semibold">Ce que le laboratoire corrige</p>
          <div className="mt-4 space-y-2">
            {[
              { title: `${evaluation.incorrect} erreurs IA trouvées`, body: "Elles restent dans la file de relecture. Aucun brouillon ne part sans validation.", tab: "ai" as TabKey, tone: "red" as const },
              { title: `${dataAudit.duplicates} doublons retirés`, body: "Les opt-outs sont conservés. Les emails invalides sont vidés, pas devinés.", tab: "data" as TabKey, tone: "orange" as const },
              { title: `${evaluation.drafts} brouillons bloqués`, body: "Le clic humain est la dernière étape, même quand le modèle est confiant.", tab: "ai" as TabKey, tone: "green" as const },
              { title: `${all.missions} missions suivies`, body: "Chaque mission est reliée à un client et à une campagne. Le coût par mission est calculé.", tab: "proof" as TabKey, tone: "green" as const },
            ].map((item) => (
              <button key={item.title} type="button" onClick={() => onOpen(item.tab)} className="flex w-full items-start gap-3 rounded-xl border border-[#eeeae2] p-3 text-left transition hover:border-[#c9c3b7] hover:bg-[#fbfaf7]">
                <span className={`mt-1 size-2 shrink-0 rounded-full ${item.tone === "red" ? "bg-[#a33a2b]" : item.tone === "orange" ? "bg-[#ff9a3d]" : "bg-[#2f6b4f]"}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold">{item.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-5 text-[#6b6862]">{item.body}</span>
                </span>
                <RiArrowRightLine className="mt-0.5 size-4 shrink-0 text-[#8a857c]" />
              </button>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <p className="flex items-center gap-2 text-[14px] font-semibold"><RiRobot2Line className="size-4 text-[#b45309]" /> Ce qui est simulé</p>
            <ul className="mt-3 space-y-2 text-[12px] leading-5 text-[#55534e]">
              <li>· Les {PILOT_CLIENTS.length} clients, les {all.replies} réponses et les {all.missions} missions.</li>
              <li>· Le coût IA et le plafond de {AI_MONTHLY_CAP_USD} $.</li>
              <li>· Le délai de support et les études de cas.</li>
            </ul>
            <p className="mt-3 text-[11px] leading-5 text-[#8a857c]">Remplace ces données par un export client et un vrai pilote avant de publier un chiffre.</p>
          </Panel>
          <Panel className="p-5">
            <p className="text-[14px] font-semibold">Le seul chiffre qui compte</p>
            <p className="mt-2 text-[32px] font-semibold leading-none tracking-[-0.04em]">{all.missions} <span className="text-[14px] font-medium text-[#6b6862]">missions signées</span></p>
            <p className="mt-2 text-[12px] leading-5 text-[#55534e]">Pas {all.replies} réponses. Pas {all.meetings} rendez-vous. Pas des heures gagnées. Des missions, avec un montant.</p>
            <button type="button" onClick={() => onOpen("measure")} className="mt-4 inline-flex items-center gap-2 text-[12px] font-semibold text-[#b45309]">Voir la mesure <RiArrowRightLine className="size-4" /></button>
          </Panel>
        </div>
      </div>

      <div className="rounded-2xl border border-[#f0c9a8] bg-[#fff4e8] p-4 text-[12px] leading-6 text-[#7c4a1e]">
        <strong>Mode d’emploi :</strong> ouvre chaque onglet, corrige ce qui doit l’être, puis remplace les données simulées par un vrai pilote. Le laboratoire est un banc d’essai, pas une page de vente.
      </div>
    </div>
  );
}

export function PilotLabClient() {
  const [tab, setTab] = useState<TabKey>("overview");
  const [validated, setValidated] = useState<Set<string>>(new Set());
  const [cleaned, setCleaned] = useState(false);
  const [imported, setImported] = useState<ImportedContacts | null>(null);
  const [setupState, setSetupState] = useState<Record<string, Record<string, boolean>>>(SETUP_STATE);

  function toggleStep(clientId: string, stepKey: string) {
    setSetupState((current) => ({
      ...current,
      [clientId]: {
        ...current[clientId],
        [stepKey]: !current[clientId]?.[stepKey],
      },
    }));
  }

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = TABS[(index + direction + TABS.length) % TABS.length]!;
    setTab(next.id);
    requestAnimationFrame(() => document.getElementById(`pilot-tab-${next.id}`)?.focus());
  }

  const all = totals(PILOT_REPLIES);
  const evaluation = evaluateReplies(PILOT_REPLIES);
  const dataAudit = auditContacts(RAW_CONTACTS);
  const badges: Partial<Record<TabKey, string>> = {
    ai: String(evaluation.incorrect),
    data: String(dataAudit.duplicates),
    setup: String(PILOT_CLIENTS.length),
    proof: String(all.missions),
  };

  return (
    <div className="min-h-screen bg-[#fbfaf7] text-[#151515]">
      <header className="relative overflow-hidden bg-[#151515] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#ff9a3d]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/3 size-96 rounded-full bg-[#ff9a3d]/10 blur-3xl" />
        <div className={`relative mx-auto w-full max-w-6xl px-5 sm:px-8 ${tab === "overview" ? "pb-8 pt-6" : "pb-4 pt-4"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
              <span className="text-white">ICEKEY</span><span className="text-white/30">/</span><span>Pilot Lab</span>
            </div>
            <div className="flex items-center gap-2">
              <Pill tone="dark">Données simulées</Pill>
              <Pill tone="dark">Interne · noindex</Pill>
            </div>
          </div>

          {tab === "overview" ? (
            <>
              <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_.9fr] lg:items-end">
                <div>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#ffb36b]">Le banc d’essai des pilotes</p>
                  <h1 className="mt-3 max-w-[18ch] text-[38px] font-semibold leading-[0.98] tracking-[-0.04em] sm:text-[54px]">
                    {PILOT_CLIENTS.length} pilotes. {all.replies} réponses. Des missions.
                  </h1>
                  <p className="mt-4 max-w-[62ch] text-[15px] leading-7 text-white/70">
                    Pas une démo de plus. Un laboratoire pour tester la qualité de l’IA, la base, le démarrage, la preuve et la mesure. Les chiffres sont simulés ; les règles, elles, sont réelles.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                  {[
                    [PILOT_CLIENTS.length, "clients simulés"],
                    [all.replies, "réponses"],
                    [all.meetings, "rendez-vous"],
                    [all.missions, "missions · " + formatEur(all.revenueEur)],
                  ].map(([value, label]) => (
                    <div key={String(label)} className="rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                      <p className="text-[24px] font-semibold leading-none">{value}</p>
                      <p className="mt-1 text-[10px] leading-4 text-white/55">{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2 text-[11px] text-white/55">
                <span className="inline-flex items-center gap-1.5"><RiRobot2Line className="size-3.5" /> {evaluation.incorrect} erreurs IA détectées</span>
                <span className="text-white/20">·</span>
                <span className="inline-flex items-center gap-1.5"><RiDatabase2Line className="size-3.5" /> {dataAudit.duplicates} doublons retirés</span>
                <span className="text-white/20">·</span>
                <span className="inline-flex items-center gap-1.5"><RiRocketLine className="size-3.5" /> 0 envoi automatique</span>
              </div>
            </>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[12px] text-white/60">
                {PILOT_CLIENTS.length} clients simulés · {all.replies} réponses · {all.meetings} rendez-vous · {all.missions} missions
              </p>
              <button type="button" onClick={() => setTab("overview")} className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/75 hover:bg-white/10">
                Retour à la vue d’ensemble
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
        <nav className="sticky top-0 z-20 -mx-5 mb-6 overflow-x-auto border-b border-[#e7e4dd] bg-[#fbfaf7]/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8" aria-label="Sections du Pilot Lab">
          <div className="flex min-w-max gap-1.5" role="tablist" aria-label="Sections du Pilot Lab">
            {TABS.map((item, index) => {
              const Icon = item.icon;
              const active = tab === item.id;
              const badge = badges[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`pilot-tab-${item.id}`}
                  aria-selected={active}
                  aria-controls={`pilot-panel-${item.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTab(item.id)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold transition ${active ? "bg-[#151515] text-white" : "text-[#55534e] hover:bg-white"}`}
                >
                  <Icon className="size-4" />
                  {item.label}
                  {badge ? <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-white/15 text-white/80" : "bg-[#eeeae2] text-[#6b6862]"}`}>{badge}</span> : null}
                </button>
              );
            })}
          </div>
        </nav>

        <div role="tabpanel" id={`pilot-panel-${tab}`} aria-labelledby={`pilot-tab-${tab}`} tabIndex={0}>
          {tab === "overview" ? <Overview onOpen={setTab} setupState={setupState} evaluation={evaluation} dataAudit={dataAudit} /> : null}
          {tab === "ai" ? <AiTab validated={validated} setValidated={setValidated} /> : null}
          {tab === "data" ? <DataTab cleaned={cleaned} setCleaned={setCleaned} imported={imported} setImported={setImported} /> : null}
          {tab === "setup" ? <SetupTab setupState={setupState} onToggle={toggleStep} /> : null}
          {tab === "proof" ? <ProofTab /> : null}
          {tab === "measure" ? <MeasureTab /> : null}
        </div>
      </main>

      <footer className="border-t border-[#e7e4dd] bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-[11px] text-[#8a857c] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>ICEKEY · Pilot Lab · données simulées, aucune action réelle.</p>
          <p>Remplacer les simulations par un vrai pilote avant toute publication.</p>
        </div>
      </footer>
    </div>
  );
}
