"use client";

import { useMemo, useState } from "react";
import { RiAlertLine, RiCheckLine, RiErrorWarningLine, RiRobot2Line, RiShieldCheckLine, RiTimeLine } from "@remixicon/react";
import type { ReplyCategory } from "@/lib/pilot/types";
import { PILOT_CLIENTS, PILOT_REPLIES } from "@/lib/pilot/data";
import {
  AI_AUTO_APPLY_CONFIDENCE,
  AI_MONTHLY_CAP_USD,
  evaluateReplies,
  readingIsCorrect,
  replyCategoryLabel,
  replyNeedsReview,
} from "@/lib/pilot/quality";
import { ChannelLabel, Panel, Pill, Progress, SectionHeading, Stat } from "./ui";

type Filter = "all" | "review" | ReplyCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "review", label: "À relire" },
  { id: "interested", label: "Intéressé" },
  { id: "not_interested", label: "Pas intéressé" },
  { id: "customer", label: "Client" },
  { id: "other", label: "À qualifier" },
];

function confidenceLabel(value: number): string {
  return `${Math.round(value * 100)} %`;
}

function categoryTone(category: ReplyCategory): "green" | "red" | "orange" | "neutral" {
  if (category === "interested") return "green";
  if (category === "not_interested") return "red";
  if (category === "customer") return "orange";
  return "neutral";
}

export function AiTab({
  validated,
  setValidated,
}: {
  validated: ReadonlySet<string>;
  setValidated: (next: Set<string>) => void;
}) {
  const evaluation = useMemo(() => evaluateReplies(PILOT_REPLIES), []);
  const [filter, setFilter] = useState<Filter>("review");
  const [clientId, setClientId] = useState("all");
  const [selectedId, setSelectedId] = useState("R05");

  const filtered = useMemo(() => {
    return PILOT_REPLIES.filter((reply) => {
      if (clientId !== "all" && reply.clientId !== clientId) return false;
      if (filter === "all") return true;
      if (filter === "review") return replyNeedsReview(reply) && !validated.has(reply.id);
      return reply.expected.category === filter;
    });
  }, [clientId, filter, validated]);

  const reviewRemaining = useMemo(
    () => PILOT_REPLIES.filter((reply) => replyNeedsReview(reply) && !validated.has(reply.id)).length,
    [validated],
  );
  const selected = filtered.find((reply) => reply.id === selectedId) ?? filtered[0] ?? PILOT_REPLIES[0]!;
  const selectedValidated = validated.has(selected.id);
  const client = PILOT_CLIENTS.find((item) => item.id === selected.clientId);

  function mark(id: string, value: boolean) {
    const next = new Set(validated);
    if (value) next.add(id);
    else next.delete(id);
    setValidated(next);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Qualité de l’IA"
        title={`${evaluation.total} réponses. ${evaluation.incorrect} erreurs. 0 envoi automatique.`}
        description="Le classement peut être automatique. Le message, jamais. Chaque brouillon attend un clic humain, même quand le modèle est sûr de lui."
        action={<Pill tone="orange">SIMULATION</Pill>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Exactitude" value={`${Math.round(evaluation.accuracy * 100)} %`} hint={`${evaluation.correct} lectures justes sur ${evaluation.total}`} tone="green" />
        <Stat label="Erreurs trouvées" value={evaluation.incorrect} hint="Elles restent dans la file de relecture." tone="red" />
        <Stat label="Brouillons" value={evaluation.drafts} hint="Aucun ne part sans validation." tone="orange" />
        <Stat label="Envois automatiques" value="0" hint="La règle est dure, pas une option." tone="green" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
        <Panel className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[14px] font-semibold">Plafond de coût</p>
              <p className="mt-1 text-[13px] text-[#6b6862]">Coût simulé des {evaluation.total} lectures et brouillons.</p>
            </div>
            <p className="text-[20px] font-semibold">{evaluation.costUsd.toFixed(2).replace(".", ",")} $ <span className="text-[12px] font-medium text-[#6b6862]">/ {AI_MONTHLY_CAP_USD} $</span></p>
          </div>
          <div className="mt-4"><Progress value={(evaluation.costUsd / AI_MONTHLY_CAP_USD) * 100} tone="green" /></div>
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-5 text-[#55534e]">
            <RiShieldCheckLine className="mt-0.5 size-4 shrink-0 text-[#2f6b4f]" />
            Si le plafond est dépassé : arrêt des appels IA, revue humaine, aucun message envoyé. Le repli n’est pas un autre modèle ; c’est une personne.
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-[14px] font-semibold">Règles de sûreté</p>
          <ul className="mt-3 space-y-3 text-[13px] leading-6 text-[#55534e]">
            <li className="flex gap-2"><RiRobot2Line className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Seuil de confiance : {AI_AUTO_APPLY_CONFIDENCE * 100} %.</li>
            <li className="flex gap-2"><RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Client, autre et risque élevé : revue obligatoire.</li>
            <li className="flex gap-2"><RiTimeLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Un brouillon ne part qu’après validation.</li>
            <li className="flex gap-2"><RiRobot2Line className="mt-0.5 size-4 shrink-0 text-[#b45309]" /> Appels IA (AI calling) : jamais vendus sans un test dédié.</li>
          </ul>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${filter === item.id ? "border-[#151515] bg-[#151515] text-white" : "border-[#e7e4dd] bg-white text-[#55534e] hover:border-[#c9c3b7]"}`}
          >
            {item.label}
            {item.id === "review" ? <span className="ml-1.5 opacity-70">{reviewRemaining}</span> : null}
          </button>
        ))}
        <select
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          className="ml-auto rounded-full border border-[#e7e4dd] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#55534e] outline-none focus:border-[#b45309]"
          aria-label="Filtrer par client"
        >
          <option value="all">Tous les clients</option>
          {PILOT_CLIENTS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_.8fr]">
        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#eeeae2] px-4 py-3">
            <p className="text-[13px] font-semibold">{filtered.length} réponse{filtered.length > 1 ? "s" : ""}</p>
            <p className="text-[12px] text-[#6b6862]">{validated.size} validée{validated.size > 1 ? "s" : ""}</p>
          </div>
          <div className="max-h-[620px] divide-y divide-[#f0ede7] overflow-y-auto">
            {filtered.map((reply) => {
              const correct = readingIsCorrect(reply);
              const isSelected = reply.id === selected.id;
              return (
                <button
                  key={reply.id}
                  type="button"
                  onClick={() => setSelectedId(reply.id)}
                  aria-pressed={isSelected}
                  className={`grid w-full gap-2 px-4 py-3 text-left transition sm:grid-cols-[1fr_auto] ${isSelected ? "bg-[#fff4e8]" : "hover:bg-[#fbfaf7]"}`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#8a857c]">{reply.id}</span>
                      <span className="truncate text-[13px] font-semibold">{reply.from}</span>
                      <span className="truncate text-[12px] text-[#6b6862]">· {reply.company}</span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[12px] text-[#55534e]">{reply.message}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <ChannelLabel channel={reply.channel} />
                      <Pill tone={categoryTone(reply.expected.category)}>{replyCategoryLabel(reply.expected.category)}</Pill>
                      {!correct ? <Pill tone="red">Erreur IA</Pill> : null}
                      {validated.has(reply.id) ? <Pill tone="green">Validé</Pill> : reply.draft ? <Pill tone="orange">À valider</Pill> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                    <span className={`text-[12px] font-semibold ${correct ? "text-[#2f6b4f]" : "text-[#a33a2b]"}`}>{confidenceLabel(reply.ai.confidence)}</span>
                    <span className="text-[11px] text-[#8a857c]">{reply.draft ? "brouillon" : "sans brouillon"}</span>
                  </div>
                </button>
              );
            })}
            {!filtered.length ? <p className="px-4 py-8 text-center text-[13px] text-[#6b6862]">Aucune réponse pour ce filtre.</p> : null}
          </div>
        </Panel>

        <Panel className="h-fit p-5 lg:sticky lg:top-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] text-[#8a857c]">{selected.id} · {client?.name}</p>
              <h3 className="mt-1 text-[18px] font-semibold leading-tight">{selected.from}</h3>
              <p className="text-[12px] text-[#6b6862]">{selected.role} · {selected.company}</p>
            </div>
            <ChannelLabel channel={selected.channel} />
          </div>

          <div className="mt-4 rounded-xl bg-[#fbfaf7] p-3 text-[13px] leading-6 text-[#3f3d38]">
            “{selected.message}”
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#e7e4dd] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Attendu</p>
              <p className="mt-1 text-[13px] font-semibold">{replyCategoryLabel(selected.expected.category)}</p>
              <p className="text-[11px] text-[#6b6862]">{selected.expected.subcategory}</p>
            </div>
            <div className={`rounded-xl border p-3 ${readingIsCorrect(selected) ? "border-[#c9dfd1] bg-[#eef7f1]" : "border-[#eccbc4] bg-[#fdf1ee]"}`}>
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Lecture IA</p>
              <p className="mt-1 text-[13px] font-semibold">{replyCategoryLabel(selected.ai.category)}</p>
              <p className="text-[11px] text-[#6b6862]">{selected.ai.subcategory} · {confidenceLabel(selected.ai.confidence)}</p>
            </div>
          </div>

          <p className="mt-3 flex items-start gap-2 text-[12px] leading-5 text-[#6b6862]">
            <RiErrorWarningLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" />
            {selected.ai.reasoning}
          </p>

          {selected.draft ? (
            <div className="mt-4 rounded-xl border border-[#e7e4dd] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8a857c]">Brouillon</p>
              <p className="mt-1 text-[12px] font-semibold">{selected.draft.subject}</p>
              <p className="mt-2 whitespace-pre-line text-[12px] leading-5 text-[#55534e]">{selected.draft.body}</p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[#d9d4ca] p-3 text-[12px] leading-5 text-[#6b6862]">
              Aucun brouillon. Cette réponse ne doit pas recevoir de message automatique.
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => mark(selected.id, !selectedValidated)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold transition ${selectedValidated ? "border border-[#c9dfd1] bg-[#eef7f1] text-[#2f6b4f]" : "bg-[#151515] text-white hover:bg-[#2a2a2a]"}`}
            >
              {selectedValidated ? <RiCheckLine className="size-4" /> : <RiShieldCheckLine className="size-4" />}
              {selectedValidated ? "Validé par un humain" : selected.draft ? "Valider le brouillon" : "Marquer comme relu"}
            </button>
            {selected.draft && !selectedValidated ? (
              <button type="button" onClick={() => setSelectedId(filtered.find((reply) => reply.draft && !validated.has(reply.id))?.id ?? selected.id)} className="rounded-xl border border-[#e7e4dd] px-4 py-2 text-[12px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
                Passer au brouillon suivant
              </button>
            ) : null}
            {selected.draft && selectedValidated ? <p className="text-center text-[11px] text-[#2f6b4f]">Prêt à relire dans l’espace. Rien n’a été envoyé.</p> : null}
          </div>
        </Panel>
      </div>

      <p className="text-[12px] leading-5 text-[#8a857c]">
        Les {evaluation.total} messages sont inventés. Remplace-les par un export de vraies réponses client avant de publier un taux d’exactitude. Le laboratoire ne prétend pas que le modèle est bon ; il montre comment on le contrôle.
      </p>
    </div>
  );
}
