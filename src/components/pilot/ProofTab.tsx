"use client";

import { useState } from "react";
import Link from "next/link";
import { RiAlertLine, RiAwardLine, RiCalculatorLine, RiCheckLine, RiDownloadLine, RiExternalLinkLine, RiFileCopyLine } from "@remixicon/react";
import type { PilotClient } from "@/lib/pilot/types";
import { PILOT_CLIENTS, PILOT_MISSIONS, PILOT_OUTCOMES, PILOT_REPLIES } from "@/lib/pilot/data";
import { caseStudyMarkdown, metricsForClient, pilotRoiInput, roi } from "@/lib/pilot/quality";
import { formatEur } from "@/lib/sales/offer";
import { Panel, Pill, SectionHeading, Stat } from "./ui";

function percent(value: number): string {
  return `${Math.round(value * 100)} %`;
}

function RoiCalculator({ client }: { client: PilotClient }) {
  const [input, setInput] = useState(() => pilotRoiInput(client));
  const result = roi(input);

  function field(key: keyof typeof input, label: string, suffix: string, step: number) {
    return (
      <label className="block">
        <span className="text-[11px] font-medium text-[#6b6862]">{label}</span>
        <span className="mt-1 flex items-center rounded-xl border border-[#e7e4dd] bg-white px-3 focus-within:border-[#b45309]">
          <input
            type="number"
            min={0}
            step={step}
            value={input[key]}
            onChange={(event) => setInput((current) => ({ ...current, [key]: Number(event.target.value) }))}
            className="min-w-0 flex-1 bg-transparent py-2 text-[13px] font-semibold outline-none"
          />
          <span className="text-[11px] text-[#8a857c]">{suffix}</span>
        </span>
      </label>
    );
  }

  return (
    <Panel className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[14px] font-semibold"><RiCalculatorLine className="size-4 text-[#b45309]" /> Calcul de retour</p>
          <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Scénario, pas une promesse. Change les chiffres pour voir le point mort.</p>
        </div>
        <Pill tone="orange">SIMULATION</Pill>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {field("missionsPerMonth", "Missions signées / mois", "missions", 1)}
        {field("averageMissionEur", "Panier moyen", "€", 1000)}
        {field("marginPercent", "Marge brute", "%", 5)}
        {field("monthlyFeeEur", "Abonnement", "€", 100)}
        {field("setupFeeEur", "Mise en service", "€", 100)}
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-[#fbfaf7] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">CA généré</p>
          <p className="mt-1 text-[20px] font-semibold">{formatEur(result.revenueEur)}</p>
        </div>
        <div className="rounded-xl bg-[#eef7f1] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[#2f6b4f]">Marge brute</p>
          <p className="mt-1 text-[20px] font-semibold text-[#2f6b4f]">{formatEur(result.grossMarginEur)}</p>
        </div>
        <div className="rounded-xl border border-[#eeeae2] p-3">
          <p className="text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">Coût du 1er mois</p>
          <p className="mt-1 text-[16px] font-semibold">{formatEur(result.firstMonthCostEur)}</p>
        </div>
        <div className={`rounded-xl p-3 ${result.netMarginEur >= 0 ? "bg-[#eef7f1]" : "bg-[#fdf1ee]"}`}>
          <p className={`text-[10px] uppercase tracking-[0.1em] ${result.netMarginEur >= 0 ? "text-[#2f6b4f]" : "text-[#a33a2b]"}`}>Marge nette</p>
          <p className={`mt-1 text-[16px] font-semibold ${result.netMarginEur >= 0 ? "text-[#2f6b4f]" : "text-[#a33a2b]"}`}>{formatEur(result.netMarginEur)}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
        <Pill tone={result.multiple >= 1 ? "green" : "red"}>× {result.multiple.toFixed(1)} sur le coût</Pill>
        <Pill tone="neutral">{result.missionsToBreakEven} mission{result.missionsToBreakEven > 1 ? "s" : ""} pour rentrer dans les frais</Pill>
      </div>
    </Panel>
  );
}

export function ProofTab() {
  const [selectedId, setSelectedId] = useState(PILOT_CLIENTS[0]!.id);
  const [copied, setCopied] = useState(false);
  const client = PILOT_CLIENTS.find((item) => item.id === selectedId) ?? PILOT_CLIENTS[0]!;
  const outcome = PILOT_OUTCOMES[client.id]!;
  const metrics = metricsForClient(client.id, PILOT_REPLIES);
  const study = caseStudyMarkdown(client, outcome, PILOT_MISSIONS);

  async function copyStudy() {
    try {
      await navigator.clipboard.writeText(study);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function downloadStudy() {
    const blob = new Blob([study], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `etude-de-cas-${client.id}-simulation.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Preuve commerciale"
        title={`${PILOT_CLIENTS.length} pilotes. Des missions signées, pas des heures gagnées.`}
        description="Chaque pilote relie une campagne à un rendez-vous, puis à une mission et à un montant. Les chiffres sont simulés ; le modèle, lui, est prêt à recevoir de vrais résultats."
        action={<Pill tone="orange">NE PAS PUBLIER TEL QUEL</Pill>}
      />

      <div className="grid gap-3 md:grid-cols-3">
        {PILOT_CLIENTS.map((item) => {
          const itemMetrics = metricsForClient(item.id, PILOT_REPLIES);
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`rounded-2xl border p-4 text-left transition ${active ? "border-[#151515] bg-[#151515] text-white" : "border-[#e7e4dd] bg-white text-[#151515] hover:border-[#c9c3b7]"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold">{item.name}</span>
                <span className={`text-[10px] font-semibold uppercase tracking-[0.1em] ${active ? "text-[#ffb36b]" : "text-[#b45309]"}`}>{item.sector}</span>
              </div>
              <p className={`mt-1 text-[12px] ${active ? "text-white/60" : "text-[#6b6862]"}`}>{item.city} · {item.employees} personnes</p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div><p className={`text-[9px] uppercase tracking-[0.08em] ${active ? "text-white/50" : "text-[#8a857c]"}`}>RDV</p><p className="text-[18px] font-semibold">{itemMetrics.meetings}</p></div>
                <div><p className={`text-[9px] uppercase tracking-[0.08em] ${active ? "text-white/50" : "text-[#8a857c]"}`}>Missions</p><p className="text-[18px] font-semibold">{itemMetrics.missions}</p></div>
                <div><p className={`text-[9px] uppercase tracking-[0.08em] ${active ? "text-white/50" : "text-[#8a857c]"}`}>CA</p><p className="text-[18px] font-semibold">{Math.round(itemMetrics.revenueEur / 1000)} k€</p></div>
              </div>
              <p className={`mt-3 text-[11px] ${active ? "text-white/60" : "text-[#6b6862]"}`}>{percent(itemMetrics.replyRate)} de réponse · {itemMetrics.missions} mission{itemMetrics.missions > 1 ? "s" : ""}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-[#b45309]">Étude de cas · simulation</p>
              <h3 className="mt-1 text-[22px] font-semibold leading-tight">{client.name}</h3>
              <p className="mt-1 text-[12px] text-[#6b6862]">{client.sector} · {client.city} · base de {client.baseContacts.toLocaleString("fr-FR")} contacts</p>
            </div>
            <Pill tone="orange">À remplacer</Pill>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Réponses" value={metrics.replies} />
            <Stat label="RDV" value={metrics.meetings} />
            <Stat label="Missions" value={metrics.missions} />
            <Stat label="CA signé" value={`${Math.round(metrics.revenueEur / 1000)} k€`} tone="green" />
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Contexte</p>
              <p className="mt-1 text-[12px] leading-5 text-[#55534e]">{client.summary}</p>
            </div>
            <div className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Ce qui a été fait</p>
              <p className="mt-1 text-[12px] leading-5 text-[#55534e]">Import propre, campagne sur un chantier, relances, réponses triées et rendez-vous suivis.</p>
            </div>
            <div className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Résultat</p>
              <p className="mt-1 text-[12px] leading-5 text-[#55534e]">{metrics.meetings} rendez-vous, {metrics.missions} missions signées, {formatEur(metrics.revenueEur)} de chiffre d’affaires.</p>
            </div>
            <div className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Coût par mission</p>
              <p className="mt-1 text-[12px] leading-5 text-[#55534e]">{metrics.costPerMissionEur ? formatEur(metrics.costPerMissionEur) : "—"} sur trois mois, mise en service incluse.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={copyStudy} className="inline-flex items-center gap-2 rounded-xl bg-[#151515] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#2a2a2a]">
              {copied ? <RiCheckLine className="size-4" /> : <RiFileCopyLine className="size-4" />}
              {copied ? "Copié" : "Copier le modèle"}
            </button>
            <button type="button" onClick={downloadStudy} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] px-3.5 py-2 text-[12px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
              <RiDownloadLine className="size-4" /> Télécharger en Markdown
            </button>
            <Link href={`/pilot/etude-de-cas/${client.id}`} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] px-3.5 py-2 text-[12px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
              <RiExternalLinkLine className="size-4" /> Ouvrir la page
            </Link>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-[#8a857c]">
            <RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" />
            Le modèle contient « SIMULATION » et l’interdiction de publier. Remplace les chiffres par un vrai pilote, puis retire ces deux mentions.
          </p>
        </Panel>

        <div className="space-y-4">
          <RoiCalculator key={client.id} client={client} />
          <Panel className="p-5">
            <p className="flex items-center gap-2 text-[14px] font-semibold"><RiAwardLine className="size-4 text-[#b45309]" /> Preuves à collecter</p>
            <ul className="mt-3 space-y-2 text-[12px] leading-5 text-[#55534e]">
              <li className="flex gap-2"><RiCheckLine className="mt-0.5 size-4 shrink-0 text-[#2f6b4f]" /> Un verbatim client, avec son accord.</li>
              <li className="flex gap-2"><RiCheckLine className="mt-0.5 size-4 shrink-0 text-[#2f6b4f]" /> Une mission signée, datée et valorisée.</li>
              <li className="flex gap-2"><RiCheckLine className="mt-0.5 size-4 shrink-0 text-[#2f6b4f]" /> Le coût par mission, pas seulement le nombre d’e-mails.</li>
              <li className="flex gap-2"><RiCheckLine className="mt-0.5 size-4 shrink-0 text-[#2f6b4f]" /> Une limite claire : ce que le pilote ne prouve pas.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <div className="rounded-2xl border border-[#f0c9a8] bg-[#fff4e8] p-4 text-[12px] leading-6 text-[#7c4a1e]">
        <strong>Règle :</strong> on ne publie pas une étude de cas simulée. On peut l’utiliser pour préparer le terrain, remplir le modèle et décider quels chiffres collecter. La preuve commerciale commence au premier vrai pilote.
      </div>
    </div>
  );
}
