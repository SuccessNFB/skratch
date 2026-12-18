import Link from "next/link";
import { notFound } from "next/navigation";
import { RiArrowLeftLine, RiAlertLine, RiCheckLine } from "@remixicon/react";
import { isDemoMode } from "@/lib/demo/mode";
import { PILOT_CLIENTS, PILOT_MISSIONS, PILOT_OUTCOMES, PILOT_REPLIES } from "@/lib/pilot/data";
import { caseStudyMarkdown, metricsForClient, pilotRoiInput, roi } from "@/lib/pilot/quality";
import { formatEur } from "@/lib/sales/offer";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Étude de cas",
  description: "Étude de cas simulée d’un pilote ICEKEY. Ne pas publier avant remplacement par un vrai pilote.",
  robots: { index: false, follow: false },
};

function channelLabel(channel: "email" | "linkedin" | "whatsapp"): string {
  if (channel === "email") return "E-mail";
  if (channel === "linkedin") return "LinkedIn";
  return "WhatsApp";
}

export default async function PilotCaseStudyPage({ params }: { params: Promise<{ clientId: string }> }) {
  if (!isDemoMode()) notFound();

  const { clientId } = await params;
  const client = PILOT_CLIENTS.find((item) => item.id === clientId);
  if (!client) notFound();

  const outcome = PILOT_OUTCOMES[client.id]!;
  const metrics = metricsForClient(client.id, PILOT_REPLIES);
  const roiInput = pilotRoiInput(client);
  const roiResult = roi(roiInput);
  const study = caseStudyMarkdown(client, outcome, PILOT_MISSIONS);

  return (
    <main className="min-h-screen bg-[#fbfaf7] text-[#151515]">
      <header className="relative overflow-hidden bg-[#151515] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#ff9a3d]/20 blur-3xl" />
        <div className="relative mx-auto w-full max-w-4xl px-5 pb-8 pt-6 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/60">
              <span className="text-white">ICEKEY</span> <span className="text-white/30">/</span> Pilot Lab
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border border-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70">Étude de cas simulée</span>
              <span className="rounded-full border border-white/15 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/70">Interne · noindex</span>
            </div>
          </div>

          <Link href="/pilot" className="mt-6 inline-flex items-center gap-2 text-[12px] font-semibold text-white/65 hover:text-white">
            <RiArrowLeftLine className="size-4" /> Retour au Pilot Lab
          </Link>

          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#ffb36b]">Étude de cas · simulation</p>
          <h1 className="mt-2 text-[38px] font-semibold leading-[1.02] tracking-[-0.04em] sm:text-[52px]">{client.name}</h1>
          <p className="mt-3 max-w-[62ch] text-[14px] leading-6 text-white/65">
            {client.sector} · {client.city} · {client.employees} personnes · base de {client.baseContacts.toLocaleString("fr-FR")} contacts.
          </p>
        </div>
      </header>

      <div className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 sm:px-8">
        <div className="rounded-2xl border border-[#f0c9a8] bg-[#fff4e8] p-4 text-[12px] leading-6 text-[#7c4a1e]">
          <strong>À remplacer avant publication.</strong> Les chiffres de cette page sont inventés. Le modèle est prêt ; la preuve commerciale commence au premier vrai pilote.
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Réponses", String(metrics.replies)],
            ["Rendez-vous", String(metrics.meetings)],
            ["Missions signées", String(metrics.missions)],
            ["CA signé", formatEur(metrics.revenueEur)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-[#e7e4dd] bg-white p-4">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">{label}</p>
              <p className="mt-1 text-[24px] font-semibold leading-none">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Contexte</p>
            <p className="mt-2 text-[13px] leading-6 text-[#55534e]">{client.summary}</p>
            <p className="mt-3 text-[12px] leading-5 text-[#6b6862]">{client.salespeople} commerciaux · {client.channels.map(channelLabel).join(", ")} · mise en route en {client.activationDays} jours ouvrés.</p>
          </section>

          <section className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Ce qui a été fait</p>
            <ul className="mt-2 space-y-2 text-[13px] leading-6 text-[#55534e]">
              <li className="flex gap-2"><RiCheckLine className="mt-1 size-4 shrink-0 text-[#2f6b4f]" /> Import et nettoyage de la base.</li>
              <li className="flex gap-2"><RiCheckLine className="mt-1 size-4 shrink-0 text-[#2f6b4f]" /> Campagne sur une opération, avec relances.</li>
              <li className="flex gap-2"><RiCheckLine className="mt-1 size-4 shrink-0 text-[#2f6b4f]" /> Réponses triées, brouillons relus, rendez-vous suivis.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Résultat</p>
            <p className="mt-2 text-[13px] leading-6 text-[#55534e]">
              {outcome.contacted.toLocaleString("fr-FR")} contacts approchés, {metrics.replies} réponses, {metrics.meetings} rendez-vous, {metrics.missions} missions signées et {formatEur(metrics.revenueEur)} de chiffre d’affaires.
            </p>
            <p className="mt-3 text-[12px] leading-5 text-[#6b6862]">Coût par mission : {metrics.costPerMissionEur ? formatEur(metrics.costPerMissionEur) : "—"} sur trois mois, mise en service incluse.</p>
          </section>

          <section className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Limites</p>
            <ul className="mt-2 space-y-2 text-[12px] leading-5 text-[#55534e]">
              <li className="flex gap-2"><RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Trois clients simulés, pas un échantillon réel.</li>
              <li className="flex gap-2"><RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Les résultats dépendent de l’offre, du prix et du closing du client.</li>
              <li className="flex gap-2"><RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Ne pas publier avant d’avoir remplacé chaque chiffre.</li>
            </ul>
          </section>
        </div>

        <section className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold">Retour sur investissement</p>
              <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Scénario, pas une promesse. Les hypothèses sont visibles et modifiables dans le Pilot Lab.</p>
            </div>
            <span className="rounded-full bg-[#fff4e8] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#b45309]">Simulation</span>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Missions / mois", `${roiInput.missionsPerMonth}`],
              ["Panier moyen", formatEur(roiInput.averageMissionEur)],
              ["Marge brute", `${roiInput.marginPercent} %`],
              ["Coût du 1er mois", formatEur(roiResult.firstMonthCostEur)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#fbfaf7] p-3">
                <p className="text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">{label}</p>
                <p className="mt-1 text-[16px] font-semibold">{value}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl bg-[#eef7f1] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#2f6b4f]">Marge nette du 1er mois</p>
              <p className="mt-1 text-[20px] font-semibold text-[#2f6b4f]">{formatEur(roiResult.netMarginEur)}</p>
            </div>
            <div className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">Point mort</p>
              <p className="mt-1 text-[16px] font-semibold">{roiResult.missionsToBreakEven} mission{roiResult.missionsToBreakEven > 1 ? "s" : ""} pour rentrer dans les frais</p>
            </div>
          </div>
        </section>

        <details className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
          <summary className="cursor-pointer text-[13px] font-semibold">Voir le modèle Markdown à remplir</summary>
          <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl bg-[#fbfaf7] p-4 text-[11px] leading-5 text-[#55534e]">{study}</pre>
        </details>

        <p className="text-[11px] leading-5 text-[#8a857c]">
          ICEKEY · Pilot Lab · étude de cas simulée. Aucun chiffre de cette page ne doit apparaître sur le site public avant d’avoir été remplacé par un vrai pilote.
        </p>
      </div>
    </main>
  );
}
