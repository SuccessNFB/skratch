"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { RiAlertLine, RiCheckLine, RiDatabase2Line, RiRefreshLine, RiShieldCheckLine, RiUpload2Line, RiUserLine } from "@remixicon/react";
import type { ContactIssue, ImportedContacts } from "@/lib/pilot/types";
import { PILOT_CLIENTS, RAW_CONTACTS } from "@/lib/pilot/data";
import { auditContacts, cleanContacts, parseContactsCsv } from "@/lib/pilot/quality";
import { Panel, Pill, Progress, SectionHeading, Stat } from "./ui";

const ISSUE_LABEL: Record<ContactIssue, string> = {
  duplicate: "Doublon",
  missing_email: "Email manquant",
  invalid_email: "Email invalide",
  invalid_phone: "Téléphone invalide",
  missing_role: "Rôle manquant",
  missing_company: "Société manquante",
  do_not_contact: "Ne pas contacter",
  unsubscribed: "Désinscrit",
};

function issueTone(issue: ContactIssue): "neutral" | "orange" | "red" | "green" {
  if (issue === "do_not_contact" || issue === "unsubscribed") return "green";
  if (issue === "invalid_email" || issue === "invalid_phone") return "red";
  if (issue === "duplicate") return "orange";
  return "neutral";
}

function count(value: number, singular: string, plural: string): string {
  return `${value} ${value === 1 ? singular : plural}`;
}

export function DataTab({ cleaned, setCleaned, imported, setImported }: {
  cleaned: boolean;
  setCleaned: (next: boolean) => void;
  imported: ImportedContacts | null;
  setImported: (next: ImportedContacts | null) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const contacts = imported?.contacts ?? RAW_CONTACTS;
  const audit = useMemo(() => auditContacts(contacts), [contacts]);
  const result = useMemo(() => cleanContacts(contacts), [contacts]);
  const keptOptOuts = result.contacts.filter((contact) => contact.doNotContact || contact.unsubscribed).length;
  const visible = cleaned ? result.contacts.slice(0, 12) : audit.flagged.slice(0, 12);

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 5_000_000) {
      setImportError("Fichier trop lourd : 5 Mo maximum pour le laboratoire.");
      return;
    }
    const parsed = parseContactsCsv(await file.text());
    if (parsed.error) {
      setImportError(parsed.error);
      return;
    }
    setImported({ name: file.name, contacts: parsed.contacts, skipped: parsed.skipped });
    setCleaned(false);
    setImportError(null);
  }

  function resetImport() {
    setImported(null);
    setCleaned(false);
    setImportError(null);
  }

  return (
    <div className="space-y-6">
      <SectionHeading
        eyebrow="Qualité des données"
        title="Une base sale. Nettoyée sans perdre les opt-outs."
        description={imported
          ? `Fichier local : ${imported.name}. Le même audit s’applique : doublons, emails invalides, rôles manquants, opt-outs. Rien n’est envoyé ni enregistré.`
          : "Le test part d’un export réaliste : doublons, emails invalides, rôles manquants, contacts qui ne veulent plus être contactés. Le nettoyage ne supprime jamais un refus."}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone={imported ? "green" : "orange"}>{imported ? "BASE IMPORTÉE" : "BASE SIMULÉE"}</Pill>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] bg-white px-3 py-2 text-[11px] font-semibold text-[#55534e] hover:border-[#b45309]">
              <RiUpload2Line className="size-4" /> {imported ? "Changer de CSV" : "Importer un CSV"}
            </button>
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="sr-only" aria-label="Importer un fichier CSV de contacts" onChange={importFile} />
          </div>
        }
      />

      {importError ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-[#e8c4bd] bg-[#fdf1ee] p-3 text-[12px] leading-5 text-[#8a3a2b]">
          <RiAlertLine className="mt-0.5 size-4 shrink-0" /> {importError}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Lignes importées" value={cleaned ? result.contacts.length : audit.total} hint={cleaned ? "Après nettoyage" : "Avant nettoyage"} />
        <Stat label="Doublons" value={cleaned ? 0 : audit.duplicates} hint="Même email ou même nom + société" tone={cleaned ? "green" : "orange"} />
        <Stat label="Emails à corriger" value={cleaned ? 0 : audit.issues.missing_email + audit.issues.invalid_email} hint="Manquants ou invalides" tone={cleaned ? "green" : "red"} />
        <Stat label="Opt-outs conservés" value={keptOptOuts} hint="Ne pas contacter ou désinscrits" tone="green" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e4dd] bg-white p-4">
        <div className="flex items-start gap-3">
          <RiDatabase2Line className="mt-0.5 size-5 text-[#b45309]" />
          <div>
            <p className="text-[14px] font-semibold">{cleaned ? "Base nettoyée" : "Base brute"}</p>
            <p className="mt-0.5 text-[12px] text-[#6b6862]">
              {cleaned
                ? `${count(result.removed, "doublon retiré", "doublons retirés")}, ${count(result.fixedEmails, "email invalide vidé", "emails invalides vidés")}, ${count(result.fixedPhones, "téléphone invalide vidé", "téléphones invalides vidés")}.`
                : `${count(audit.duplicates, "doublon", "doublons")}, ${count(audit.flagged.length, "ligne à regarder", "lignes à regarder")}.`}
            </p>
            {imported ? <p className="mt-1 text-[11px] text-[#8a857c]">{imported.name} · {imported.contacts.length} lignes lues · lignes vides ignorées : {imported.skipped}</p> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {imported ? (
            <button type="button" onClick={resetImport} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] px-3.5 py-2 text-[12px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
              Revenir à la base simulée
            </button>
          ) : null}
          {cleaned ? (
            <button type="button" onClick={() => setCleaned(false)} className="inline-flex items-center gap-2 rounded-xl border border-[#e7e4dd] px-3.5 py-2 text-[12px] font-semibold text-[#55534e] hover:bg-[#fbfaf7]">
              <RiRefreshLine className="size-4" /> Revoir la base brute
            </button>
          ) : (
            <button type="button" onClick={() => setCleaned(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#151515] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#2a2a2a]">
              <RiCheckLine className="size-4" /> {imported ? "Nettoyer la base importée" : "Nettoyer la base simulée"}
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_.7fr]">
        <Panel className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#eeeae2] px-4 py-3">
            <p className="text-[13px] font-semibold">{cleaned ? "Après nettoyage" : "Lignes à regarder"}</p>
            <p className="text-[12px] text-[#6b6862]">{cleaned ? `${result.contacts.length} contacts propres` : count(audit.flagged.length, "signalée", "signalées")}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead className="bg-[#fbfaf7] text-[10px] uppercase tracking-[0.1em] text-[#8a857c]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Contact</th>
                  <th className="px-4 py-2.5 font-semibold">Société</th>
                  <th className="px-4 py-2.5 font-semibold">Email</th>
                  <th className="px-4 py-2.5 font-semibold">Signal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0ede7]">
                {cleaned
                  ? (visible as (typeof result.contacts)).map((contact) => (
                    <tr key={contact.id}>
                      <td className="px-4 py-2.5 text-[12px] font-medium">{contact.firstName} {contact.lastName}</td>
                      <td className="px-4 py-2.5 text-[12px] text-[#55534e]">{contact.company}</td>
                      <td className="px-4 py-2.5 text-[12px] text-[#55534e]">{contact.email ?? "—"}</td>
                      <td className="px-4 py-2.5"><Pill tone="green">Propre</Pill></td>
                    </tr>
                  ))
                  : (visible as typeof audit.flagged).map(({ contact, issues }) => (
                    <tr key={contact.id}>
                      <td className="px-4 py-2.5 text-[12px] font-medium">{contact.firstName} {contact.lastName}</td>
                      <td className="px-4 py-2.5 text-[12px] text-[#55534e]">{contact.company || "—"}</td>
                      <td className="px-4 py-2.5 text-[12px] text-[#55534e]">{contact.email || "—"}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {issues.slice(0, 3).map((issue) => <Pill key={issue} tone={issueTone(issue)}>{ISSUE_LABEL[issue]}</Pill>)}
                          {issues.length > 3 ? <Pill>+{issues.length - 3}</Pill> : null}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {!cleaned ? <p className="border-t border-[#eeeae2] px-4 py-3 text-[11px] text-[#8a857c]">Aperçu des 12 premières lignes. Le reste est compté dans les totaux.</p> : null}
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <p className="flex items-center gap-2 text-[14px] font-semibold"><RiShieldCheckLine className="size-4 text-[#2f6b4f]" /> Règles d’import</p>
            <ul className="mt-3 space-y-2.5 text-[12px] leading-5 text-[#55534e]">
              <li>Un email valide ou un nom + société suffit pour dédoublonner.</li>
              <li>Les emails et téléphones invalides sont vidés, pas devinés.</li>
              <li>Les rôles manquants deviennent « À qualifier ».</li>
              <li>Do Not Contact et désinscription restent, même dans un doublon.</li>
              <li>Un doublon retiré ne perd jamais son opt-out : les deux flags sont fusionnés.</li>
            </ul>
          </Panel>

          <Panel className="p-5">
            <p className="flex items-center gap-2 text-[14px] font-semibold"><RiUserLine className="size-4 text-[#b45309]" /> Rôles et permissions</p>
            <div className="mt-3 overflow-hidden rounded-xl border border-[#eeeae2] text-[11px]">
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 bg-[#fbfaf7] px-3 py-2 font-semibold text-[#8a857c]">
                <span>Rôle</span><span>Inviter</span><span>Connecter</span><span>Envoyer</span>
              </div>
              {[["Owner", "Oui", "Oui", "Oui"], ["Admin", "Oui", "Oui", "Oui"], ["Membre", "Non", "Non", "Oui"]].map((row) => (
                <div key={row[0]} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 border-t border-[#eeeae2] px-3 py-2 text-[#55534e]">
                  <span className="font-semibold text-[#151515]">{row[0]}</span><span>{row[1]}</span><span>{row[2]}</span><span>{row[3]}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] leading-4 text-[#8a857c]">Matrice cible. Le laboratoire ne gère pas encore de comptes : aucune permission n’est appliquée ici.</p>
          </Panel>
        </div>
      </div>

      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[14px] font-semibold">Limites de l’offre</p>
            <p className="mt-1 text-[12px] text-[#6b6862]">25 utilisateurs, 50 000 contacts, jusqu’à 10 comptes connectés au choix, 2 campagnes actives. {imported ? "Les trois bases de référence restent dessous." : "Les trois bases simulées restent dessous."}</p>
          </div>
          <Pill tone="orange">25 users · 50 000 contacts</Pill>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {PILOT_CLIENTS.map((client) => {
            const percent = (client.baseContacts / 50_000) * 100;
            return (
              <div key={client.id} className="rounded-xl border border-[#eeeae2] p-3">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-semibold">{client.name}</span>
                  <span className="text-[#6b6862]">{client.baseContacts.toLocaleString("fr-FR")}</span>
                </div>
                <div className="mt-2"><Progress value={percent} tone="dark" /></div>
                <p className="mt-1.5 text-[11px] text-[#8a857c]">{Math.round(percent)} % de la limite contacts</p>
              </div>
            );
          })}
        </div>
      </Panel>

      <p className="flex items-start gap-2 text-[12px] leading-5 text-[#8a857c]">
        <RiAlertLine className="mt-0.5 size-4 shrink-0 text-[#b45309]" />
        {imported
          ? "Ce fichier reste dans ton navigateur : il n’est ni envoyé ni enregistré. Vérifie les opt-outs avant la première campagne."
          : "Cette base est inventée. Pour un vrai pilote, importe l’export du client, lance le même audit, puis vérifie les opt-outs avant la première campagne."}
      </p>
    </div>
  );
}
