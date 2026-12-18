"use client";

import { useState } from "react";
import { RiAlertLine, RiCheckboxBlankCircleLine, RiCheckLine, RiFileCopyLine, RiLineChartLine, RiMailLine, RiShieldCheckLine, RiTimeLine } from "@remixicon/react";
import { PILOT_CLIENTS, PILOT_MISSIONS, PILOT_REPLIES, PILOT_SUPPORT } from "@/lib/pilot/data";
import { metricsForClient, totals } from "@/lib/pilot/quality";
import { formatEur } from "@/lib/sales/offer";
import { Panel, Pill, SectionHeading } from "./ui";

function percent(value: number): string {
  return `${(value * 100).toFixed(1).replace(".", ",")} %`;
}

export function MeasureTab() {
  const [copied, setCopied] = useState(false);
  const total = totals(PILOT_REPLIES);
  const rows = PILOT_CLIENTS.map((client) => metricsForClient(client.id, PILOT_REPLIES));
  const report = [
    "# Rapport pilote ICEKEY — SIMULATION",
    "",
    `Contacts approchés : ${total.contacted.toLocaleString("fr-FR")}`,
    `Réponses : ${total.replies}`,
    `Rendez-vous : ${total.meetings}`,
    `Missions signées : ${total.missions}`,
    `Chiffre d’affaires signé : ${formatEur(total.revenueEur)}`,
    "",
    "## Ce qui a bloqué",
    "- À remplir avec les vrais incidents du mois.",
    "",
    "## Décision",
    "- Continuer / corriger / arrêter. À remplir avec le client.",
    "",
    "> Données simulées. Remplacer par les chiffres du pilote réel.",
  ].join("\n");

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const funnel = [
    { label: "Contacts approchés", value: total.contacted, note: "Base travaillée", width: 100 },
    { label: "Réponses", value: total.replies, note: percent(total.replies / total.contacted), width: 16 },
    { label: "Rendez-vous", value: total.meetings, note: percent(total.meetings / total.replies), width: 11 },
    { label: "Missions", value: total.missions, note: percent(total.missions / total.meetings), width: 8 },
    { label: "CA signé", value: formatEur(total.revenueEur), note: `${total.missions} missions`, width: 6 },
  ];

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Mesure et support"
        title="On mesure des missions. Pas des heures gagnées."
        description="La bonne question n’est pas « combien de temps l’équipe a gagné ». C’est : combien de rendez-vous, combien de missions, combien d’euros, et à quel coût."
        action={<Pill tone="orange">SIMULATION</Pill>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#e7e4dd] bg-white p-4"><p className="text-[11px] uppercase tracking-[0.1em] text-[#8a857c]">Contacts approchés</p><p className="mt-1 text-[28px] font-semibold">{total.contacted.toLocaleString("fr-FR")}</p><p className="mt-1 text-[11px] text-[#6b6862]">{PILOT_CLIENTS.length} bases simulées</p></div>
        <div className="rounded-2xl border border-[#e7e4dd] bg-white p-4"><p className="text-[11px] uppercase tracking-[0.1em] text-[#8a857c]">Réponses</p><p className="mt-1 text-[28px] font-semibold">{total.replies}</p><p className="mt-1 text-[11px] text-[#2f6b4f]">{percent(total.replies / total.contacted)} de réponse</p></div>
        <div className="rounded-2xl border border-[#e7e4dd] bg-white p-4"><p className="text-[11px] uppercase tracking-[0.1em] text-[#8a857c]">Rendez-vous</p><p className="mt-1 text-[28px] font-semibold">{total.meetings}</p><p className="mt-1 text-[11px] text-[#6b6862]">{percent(total.meetings / total.replies)} des réponses</p></div>
        <div className="rounded-2xl border border-[#c9dfd1] bg-[#eef7f1] p-4"><p className="text-[11px] uppercase tracking-[0.1em] text-[#2f6b4f]">Missions signées</p><p className="mt-1 text-[28px] font-semibold text-[#2f6b4f]">{total.missions}</p><p className="mt-1 text-[11px] text-[#2f6b4f]">{formatEur(total.revenueEur)} de CA</p></div>
      </div>

      <div className="space-y-4">
        <Panel className="p-5">
          <p className="flex items-center gap-2 text-[14px] font-semibold"><RiLineChartLine className="size-4 text-[#b45309]" /> L’entonnoir du pilote</p>
          <div className="mt-5 space-y-3">
            {funnel.map((step) => (
              <div key={step.label}>
                <div className="flex items-end justify-between gap-2">
                  <p className="text-[12px] font-medium">{step.label}</p>
                  <p className="text-[12px] font-semibold">{step.value}</p>
                </div>
                <div className="mt-1 h-7 overflow-hidden rounded-md bg-[#f3f0ea]">
                  <div className="flex h-full items-center rounded-md bg-[#151515] px-2" style={{ width: `${step.width}%`, minWidth: "70px" }}>
                    <span className="truncate text-[10px] font-semibold text-white">{step.note}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-5 text-[#8a857c]">Lecture : les barres ne sont pas à l’échelle du CA. Elles montrent le passage d’une étape à l’autre, pas un pourcentage de conversion global.</p>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="border-b border-[#eeeae2] px-5 py-3">
            <p className="text-[13px] font-semibold">Par client</p>
            <p className="mt-0.5 text-[11px] text-[#6b6862]">Activation, réponse, rendez-vous, mission. Pas de temps gagné.</p>
            <p className="mt-1 text-[10px] text-[#b45309] sm:hidden">Glisse horizontalement pour voir toutes les colonnes.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[11px] tabular-nums">
              <thead className="bg-[#fbfaf7] uppercase tracking-[0.08em] text-[#8a857c]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-2 font-semibold">Client</th>
                  <th className="whitespace-nowrap px-3 py-2 font-semibold">Activation</th>
                  <th className="whitespace-nowrap px-3 py-2 font-semibold">Réponses</th>
                  <th className="whitespace-nowrap px-3 py-2 font-semibold">RDV</th>
                  <th className="whitespace-nowrap px-3 py-2 font-semibold">Missions</th>
                  <th className="whitespace-nowrap px-3 py-2 font-semibold">CA signé</th>
                  <th className="whitespace-nowrap px-5 py-2 font-semibold">Coût / mission</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede7] text-[#55534e]">
                {rows.map((row) => (
                  <tr key={row.client.id}>
                    <td className="whitespace-nowrap px-5 py-2.5 font-semibold text-[#151515]">{row.client.name}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{row.client.activationDays} j</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{row.replies} <span className="text-[#8a857c]">({percent(row.replyRate)})</span></td>
                    <td className="whitespace-nowrap px-3 py-2.5">{row.meetings}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{row.missions}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">{formatEur(row.revenueEur)}</td>
                    <td className="whitespace-nowrap px-5 py-2.5">{row.costPerMissionEur ? formatEur(row.costPerMissionEur) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-[.9fr_1.1fr]">
        <Panel className="p-5">
          <p className="flex items-center gap-2 text-[14px] font-semibold"><RiMailLine className="size-4 text-[#b45309]" /> Support</p>
          <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Un seul point d’entrée. Pas de Slack, pas de DM, pas de numéro personnel.</p>
          <a href={`mailto:${PILOT_SUPPORT.email}?subject=Pilote%20ICEKEY`} className="mt-4 block rounded-xl border border-[#e7e4dd] bg-[#fbfaf7] px-4 py-3 text-[13px] font-semibold text-[#151515] hover:border-[#b45309]">{PILOT_SUPPORT.email}</a>
          <div className="mt-3 space-y-2 text-[12px] text-[#55534e]">
            <p className="flex items-center gap-2"><RiTimeLine className="size-4 text-[#b45309]" /> Réponse : {PILOT_SUPPORT.response}</p>
            <p className="flex items-center gap-2"><RiShieldCheckLine className="size-4 text-[#2f6b4f]" /> {PILOT_SUPPORT.channel}</p>
            <p className="flex items-center gap-2"><RiAlertLine className="size-4 text-[#b45309]" /> {PILOT_SUPPORT.escalation}</p>
            <p className="flex items-center gap-2"><RiTimeLine className="size-4 text-[#6b6862]" /> {PILOT_SUPPORT.hours}</p>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[#8a857c]">Objectif de support, à confirmer dans le contrat. Ce n’est pas encore un SLA signé.</p>
        </Panel>

        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[14px] font-semibold"><RiFileCopyLine className="size-4 text-[#b45309]" /> Rapport mensuel</p>
              <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Un format court, envoyé au client. Des chiffres, une décision, pas un roman.</p>
            </div>
            <button type="button" onClick={copyReport} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] px-3 py-2 text-[11px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
              {copied ? <RiCheckLine className="size-4 text-[#2f6b4f]" /> : <RiFileCopyLine className="size-4" />}
              {copied ? "Copié" : "Copier"}
            </button>
          </div>
          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl bg-[#fbfaf7] p-4 text-[11px] leading-5 text-[#55534e]">{report}</pre>
        </Panel>
      </div>

      <Panel className="p-5">
        <p className="text-[14px] font-semibold">La checklist avant un pilote</p>
        <p className="mt-1 text-[11px] leading-5 text-[#8a857c]">Neuf conditions à prouver avant de vendre. Aucune n’est démontrée par les données simulées du laboratoire.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            "Un client passe du paiement à sa première campagne en moins de 10 jours ouvrés.",
            "Les campagnes tournent 7 jours sans réparation manuelle.",
            "Une réponse est détectée et la séquence s’arrête.",
            "Le paiement et le paywall sont justes.",
            "Une restauration de base a été testée.",
            "Trois études de cas réelles sont prêtes.",
            "Le support répond en moins d’un jour ouvré.",
            "Chaque mission est reliée à une campagne.",
            "Le coût par mission est mesuré.",
          ].map((item) => (
            <p key={item} className="flex gap-2 rounded-xl border border-[#eeeae2] p-3 text-[12px] leading-5 text-[#55534e]">
              <RiCheckboxBlankCircleLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> {item}
            </p>
          ))}
        </div>
      </Panel>

      <p className="text-[11px] leading-5 text-[#8a857c]">
        {PILOT_MISSIONS.length} missions simulées, {formatEur(total.revenueEur)} de chiffre d’affaires simulé. Aucun de ces chiffres ne doit apparaître sur le site public avant d’avoir été remplacé par un vrai pilote.
      </p>
    </div>
  );
}
