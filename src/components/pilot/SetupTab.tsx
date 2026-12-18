"use client";

import { useState } from "react";
import { RiCheckLine, RiCheckboxCircleLine, RiMailLine, RiPlayCircleLine, RiRocketLine, RiTimeLine, RiUserLine } from "@remixicon/react";
import { PILOT_CLIENTS, SETUP_STEPS } from "@/lib/pilot/data";
import { setupProgress } from "@/lib/pilot/quality";
import { EmptyState, Panel, Pill, Progress, SectionHeading } from "./ui";

export function SetupTab({
  setupState,
  onToggle,
}: {
  setupState: Record<string, Record<string, boolean>>;
  onToggle: (clientId: string, stepKey: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(PILOT_CLIENTS[0]!.id);
  const client = PILOT_CLIENTS.find((item) => item.id === selectedId) ?? PILOT_CLIENTS[0]!;
  const state = setupState[client.id] ?? {};
  const progress = setupProgress(client.id, setupState);
  const imported = Boolean(state.import);
  const sampleDone = Boolean(state.sample);
  const channelLabel = client.channels.map((channel) => channel === "email" ? "E-mail" : channel === "linkedin" ? "LinkedIn" : "WhatsApp").join(" + ");

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Première expérience"
        title="Un client doit voir sa première campagne en moins de dix jours."
        description="Pas un catalogue de fonctions. Un chemin court : espace, base, canaux, campagne d’exemple, test complet, formation. Chaque étape a un propriétaire et une durée."
        action={<Pill tone="orange">PARCOURS SIMULÉ</Pill>}
      />

      <div className="flex flex-wrap gap-2">
        {PILOT_CLIENTS.map((item) => {
          const itemProgress = setupProgress(item.id, setupState);
          const active = item.id === selectedId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              aria-pressed={active}
              className={`rounded-2xl border px-4 py-3 text-left transition ${active ? "border-[#151515] bg-[#151515] text-white" : "border-[#e7e4dd] bg-white text-[#151515] hover:border-[#c9c3b7]"}`}
            >
              <span className="block text-[13px] font-semibold">{item.name}</span>
              <span className={`mt-0.5 block text-[11px] ${active ? "text-white/60" : "text-[#6b6862]"}`}>{itemProgress.percent} % prêt</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold">{client.name}</p>
              <p className="mt-1 text-[12px] text-[#6b6862]">{client.sector} · {client.city} · {client.employees} personnes</p>
            </div>
            <Pill tone={progress.percent === 100 ? "green" : progress.percent >= 75 ? "orange" : "neutral"}>{progress.percent} %</Pill>
          </div>
          <p className="mt-4 text-[32px] font-semibold leading-none tracking-[-0.04em]">{progress.done}<span className="text-[16px] font-medium text-[#8a857c]"> / {progress.total} étapes</span></p>
          <div className="mt-3"><Progress value={progress.percent} tone={progress.percent === 100 ? "green" : "orange"} /></div>
          <p className="mt-3 text-[12px] leading-5 text-[#55534e]">{client.summary}</p>

          <div className="mt-5 rounded-xl bg-[#fbfaf7] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Objectif de démarrage</p>
            <p className="mt-1 text-[13px] font-semibold">{client.activationDays} jours ouvrés</p>
            <p className="mt-1 text-[11px] text-[#6b6862]">Cible : {client.targetDays} jours. Première campagne lancée, pas seulement les comptes connectés.</p>
          </div>

          <div className="mt-4 flex items-center gap-2 text-[11px] text-[#6b6862]">
            <RiTimeLine className="size-4 text-[#b45309]" /> {SETUP_STEPS.reduce((sum, step) => sum + step.minutes, 0)} minutes de travail effectif
          </div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[#6b6862]">
            <RiUserLine className="size-4 text-[#b45309]" /> {SETUP_STEPS.filter((step) => step.owner === "ICEKEY").length} étapes ICEKEY, {SETUP_STEPS.filter((step) => step.owner === "Client").length} côté client
          </div>
        </Panel>

        <Panel className="overflow-hidden">
          <div className="border-b border-[#eeeae2] px-4 py-3">
            <p className="text-[13px] font-semibold">Checklist de mise en route</p>
            <p className="mt-0.5 text-[11px] text-[#6b6862]">Clique une étape pour la simuler. Rien n’est enregistré.</p>
          </div>
          <div className="divide-y divide-[#f0ede7]">
            {SETUP_STEPS.map((step) => {
              const done = Boolean(state[step.key]);
              return (
                <button
                  key={step.key}
                  type="button"
                  onClick={() => onToggle(client.id, step.key)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${done ? "bg-[#f7fbf8]" : "hover:bg-[#fbfaf7]"}`}
                >
                  {done ? <RiCheckboxCircleLine className="mt-0.5 size-5 shrink-0 text-[#2f6b4f]" /> : <span className="mt-0.5 size-5 shrink-0 rounded-full border border-[#d9d4ca]" />}
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[13px] font-semibold ${done ? "text-[#2f6b4f]" : ""}`}>{step.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-5 text-[#6b6862]">{step.detail}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <Pill tone={step.owner === "ICEKEY" ? "orange" : "neutral"}>{step.owner}</Pill>
                    <span className="mt-1 block text-[10px] text-[#8a857c]">{step.minutes} min</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 text-[14px] font-semibold"><RiPlayCircleLine className="size-4 text-[#b45309]" /> Campagne d’exemple</p>
              <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Une campagne courte, sur un chantier réel, avec 25 contacts. Elle sert à voir le cycle complet sans toucher à toute la base.</p>
            </div>
            <Pill tone={sampleDone ? "green" : "orange"}>{sampleDone ? "Créée" : "À créer"}</Pill>
          </div>
          <div className="mt-4 rounded-xl border border-[#eeeae2] bg-[#fbfaf7] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="dark">{channelLabel}</Pill>
              <Pill>25 contacts</Pill>
              <Pill>1 opération</Pill>
            </div>
            <p className="mt-3 text-[13px] font-semibold">Rénovation printemps — donneurs d’ordre</p>
            <p className="mt-1 text-[12px] leading-5 text-[#55534e]">« Bonjour {"{{firstName}}"}, nous accompagnons les entreprises du BTP sur leurs opérations de rénovation. Avez-vous un projet au printemps ? »</p>
          </div>
          <button
            type="button"
            onClick={() => onToggle(client.id, "sample")}
            className={`mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12px] font-semibold ${sampleDone ? "border border-[#c9dfd1] bg-[#eef7f1] text-[#2f6b4f]" : "bg-[#151515] text-white hover:bg-[#2a2a2a]"}`}
          >
            {sampleDone ? <RiCheckLine className="size-4" /> : <RiRocketLine className="size-4" />}
            {sampleDone ? "Campagne d’exemple créée" : "Créer la campagne d’exemple"}
          </button>
        </Panel>

        <Panel className="p-5">
          <p className="text-[14px] font-semibold">État vide utile</p>
          <p className="mt-1 text-[12px] leading-5 text-[#6b6862]">Un nouvel espace ne doit pas ressembler à une page cassée. Il doit dire quoi faire, avec une seule action.</p>
          <div className="mt-4">
            {imported && client.baseContacts > 0 ? (
              <div className="rounded-2xl border border-[#c9dfd1] bg-[#f7fbf8] px-5 py-6 text-center">
                <p className="text-[14px] font-semibold text-[#2f6b4f]">Base importée</p>
                <p className="mt-1 text-[12px] text-[#55534e]">{client.baseContacts.toLocaleString("fr-FR")} contacts prêts à être travaillés.</p>
                <div className="mt-3 flex justify-center"><Pill tone="green">Prochaine étape : campagne d’exemple</Pill></div>
              </div>
            ) : (
              <EmptyState
                title="Aucun contact pour l’instant"
                body="Importez votre base existante. ICEKEY retire les doublons, signale les emails invalides et garde les opt-outs."
                action={<button type="button" onClick={() => onToggle(client.id, "import")} className="inline-flex items-center gap-2 rounded-xl bg-[#151515] px-3.5 py-2 text-[12px] font-semibold text-white"><RiMailLine className="size-4" /> Importer la base</button>}
              />
            )}
          </div>
        </Panel>
      </div>

      <Panel className="p-5">
        <p className="text-[14px] font-semibold">Le guide en quatre temps</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["1. Importer", "La base du client, nettoyée et vérifiée."],
            ["2. Connecter", "Vos comptes connectés (10 au choix). Un test par canal."],
            ["3. Prouver", "Une campagne d’exemple, une réponse, un rendez-vous."],
            ["4. Former", "Trente minutes. Le client repart autonome."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-xl border border-[#eeeae2] p-3">
              <p className="text-[12px] font-semibold">{title}</p>
              <p className="mt-1 text-[11px] leading-5 text-[#6b6862]">{body}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
