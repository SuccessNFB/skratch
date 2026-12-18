"use client";

import { useState } from "react";
import Link from "next/link";
import {
  RiBuilding2Line,
  RiExternalLinkLine,
  RiLinkedinBoxLine,
  RiLoader4Line,
  RiMapPin2Line,
  RiSearchLine,
  RiSparklingLine,
  RiUserSearchLine,
} from "@remixicon/react";
import * as Button from "@/components/alignui/button";
import * as Checkbox from "@/components/alignui/checkbox";
import * as Modal from "@/components/alignui/modal";
import { useToast } from "@/components/ui/toast-provider";
import {
  PROSPECTING_DEFAULT_TITLES,
  PROSPECTING_LIMITS,
  prospectingCreditEstimate,
  type ProspectImportResult,
  type ProspectSearchResult,
} from "@/lib/prospecting/types";

const DEFAULT_TITLES = PROSPECTING_DEFAULT_TITLES.join(", ");

type FindResponse = ProspectSearchResult & { error?: string; code?: string };
type ImportResponse = ProspectImportResult & { error?: string };

export function FindLeadsDialog({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [titles, setTitles] = useState(DEFAULT_TITLES);
  const [limit, setLimit] = useState(10);
  const [result, setResult] = useState<ProspectSearchResult | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searching, setSearching] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [imported, setImported] = useState<ProspectImportResult | null>(null);

  const estimatedCredits = prospectingCreditEstimate(limit);
  const demo = result?.demo === true;
  const picked = result?.candidates.filter((candidate) => selected.has(candidate.id)) ?? [];

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function search() {
    setSearching(true);
    setError("");
    setSetupRequired(false);
    setImported(null);
    try {
      const response = await fetch("/api/prospecting/find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          titles: titles.split(/[,\n]/).map((title) => title.trim()).filter(Boolean),
          limit,
        }),
      });
      const data = await response.json() as FindResponse;
      if (!response.ok) {
        setSetupRequired(data.code === "setup_required");
        throw new Error(data.error ?? "Unable to search for leads.");
      }
      setResult(data);
      setSelected(new Set(data.candidates.map((candidate) => candidate.id)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to search for leads.");
    } finally {
      setSearching(false);
    }
  }

  async function runImport() {
    if (!result || !picked.length) return;
    setImporting(true);
    setError("");
    try {
      const response = await fetch("/api/prospecting/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidates: picked.map((candidate) => ({
            linkedinUrl: candidate.linkedinUrl,
            firstName: candidate.firstName,
            lastName: candidate.lastName,
            fullName: candidate.name,
            title: candidate.title,
            companyName: candidate.companyName,
            companyDomain: candidate.companyDomain,
            reason: candidate.reason,
          })),
        }),
      });
      const data = await response.json() as ImportResponse;
      if (!response.ok) throw new Error(data.error ?? "Unable to import leads.");
      setImported(data);
      onImported();
      const added = data.imported + data.updated;
      toast({
        variant: data.failed.length ? "warning" : "success",
        title: data.failed.length ? "Leads imported with some errors" : "Leads added",
        description: `${added} ${added === 1 ? "lead" : "leads"} in Leads.`,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to import leads.");
    } finally {
      setImporting(false);
    }
  }

  async function connect() {
    if (!apiKey.trim()) return;
    setConnecting(true);
    setError("");
    try {
      const response = await fetch("/api/grid/integrations/companyenrich/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "CompanyEnrich", credentials: { apiKey: apiKey.trim() } }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not connect CompanyEnrich.");
      setApiKey("");
      setSetupRequired(false);
      await search();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not connect CompanyEnrich.");
    } finally {
      setConnecting(false);
    }
  }

  function resetSearch() {
    setResult(null);
    setSelected(new Set());
    setImported(null);
    setError("");
    setSetupRequired(false);
  }

  return (
    <Modal.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Modal.Content size="max-w-3xl">
        <Modal.Header icon={RiUserSearchLine}>
          <Modal.Title>Find leads</Modal.Title>
          <Modal.Description>
            Describe your ideal customer. We search companies and people in your connected CompanyEnrich account, show why each profile fits, and only add the profiles you select. Nothing is messaged.
          </Modal.Description>
        </Modal.Header>

        <Modal.Body className="space-y-4">
          {!result && (
            <>
              <div>
                <label htmlFor="prospecting-query" className="text-label-sm text-text-strong-950">Who do you sell to?</label>
                <textarea
                  id="prospecting-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="General contractors in Lyon that manage office and retail renovation projects."
                  className="mt-1.5 w-full resize-y rounded-xl bg-bg-white-0 px-3 py-2.5 text-paragraph-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 outline-none transition placeholder:text-text-soft-400 focus:ring-2 focus:ring-primary-base"
                />
                <div className="mt-1 flex items-center justify-between gap-3 text-paragraph-xs text-text-soft-400">
                  <span>Describe the customer, the problem, and any signal to look for.</span>
                  <span className="tabular-nums">{query.length}/500</span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
                <div>
                  <label htmlFor="prospecting-titles" className="text-label-sm text-text-strong-950">Roles</label>
                  <input
                    id="prospecting-titles"
                    value={titles}
                    onChange={(event) => setTitles(event.target.value)}
                    placeholder={DEFAULT_TITLES}
                    className="mt-1.5 h-10 w-full rounded-xl bg-bg-white-0 px-3 text-paragraph-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 outline-none transition placeholder:text-text-soft-400 focus:ring-2 focus:ring-primary-base"
                  />
                  <p className="mt-1 text-paragraph-xs text-text-soft-400">Separate up to five roles with commas.</p>
                </div>
                <div>
                  <label htmlFor="prospecting-limit" className="text-label-sm text-text-strong-950">People</label>
                  <select
                    id="prospecting-limit"
                    value={limit}
                    onChange={(event) => setLimit(Number(event.target.value))}
                    className="mt-1.5 h-10 w-full rounded-xl bg-bg-white-0 px-3 text-paragraph-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 outline-none focus:ring-2 focus:ring-primary-base"
                  >
                    {PROSPECTING_LIMITS.map((value) => <option key={value} value={value}>{value} people</option>)}
                  </select>
                </div>
              </div>

              <div className="rounded-xl bg-bg-weak-50 px-3 py-2.5 text-paragraph-xs text-text-sub-600">
                <p className="font-medium text-text-strong-950">Before you search</p>
                <p className="mt-0.5">
                  CompanyEnrich charges up to {estimatedCredits} credits (1 per company, 2 per person). Results include LinkedIn profiles, not emails. CompanyEnrich reads your connected account; no message is sent.
                </p>
              </div>

              {setupRequired && (
                <div role="alert" className="rounded-xl bg-error-lighter px-3 py-3 text-paragraph-sm text-error-dark">
                  <p className="font-medium">CompanyEnrich is not connected</p>
                  <p className="mt-1">Paste your API key to connect it here. The key is sent once, verified, and stored encrypted.</p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="password"
                      autoComplete="off"
                      value={apiKey}
                      onChange={(event) => setApiKey(event.target.value)}
                      placeholder="CompanyEnrich API key"
                      aria-label="CompanyEnrich API key"
                      className="h-9 min-w-0 flex-1 rounded-lg bg-bg-white-0 px-3 text-paragraph-sm text-text-strong-950 ring-1 ring-inset ring-stroke-soft-200 outline-none focus:ring-2 focus:ring-primary-base"
                    />
                    <Button.Root variant="primary" mode="filled" size="small" onClick={connect} disabled={!apiKey.trim() || connecting}>
                      {connecting ? <><Button.Icon as={RiLoader4Line} className="animate-spin" />Connecting…</> : "Connect"}
                    </Button.Root>
                  </div>
                  <p className="mt-2 text-paragraph-xs">
                    You need permission to manage integrations.{" "}
                    <a href="https://companyenrich.com" target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">Get a CompanyEnrich key</a>
                    {" "}or connect from <Link href="/tables" className="font-medium underline underline-offset-2">Tables</Link>.
                  </p>
                  {error && <p role="alert" className="mt-2 text-paragraph-sm font-medium">{error}</p>}
                </div>
              )}
              {error && !setupRequired && <p role="alert" className="text-paragraph-sm text-error-base">{error}</p>}
            </>
          )}

          {result && !imported && (
            <>
              {result.demo && (
                <div className="flex gap-2.5 rounded-xl bg-primary-lighter px-3 py-2.5 text-paragraph-sm text-primary-dark">
                  <RiSparklingLine className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <p><span className="font-medium">Demo results.</span> This is a static sample, not a live match for your query. These profiles are fictional and use no credits. Connect CompanyEnrich for a real search.</p>
                </div>
              )}

              {result.companies.length > 0 && (
                <div className="rounded-xl border border-stroke-soft-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-label-sm text-text-strong-950">Companies found</p>
                    <span className="text-paragraph-xs tabular-nums text-text-soft-400">{result.companies.length}</span>
                  </div>
                  <div className="mt-2 max-h-36 space-y-2 overflow-y-auto">
                    {result.companies.map((company) => (
                      <div key={company.id} className="rounded-lg bg-bg-weak-50 px-2.5 py-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <p className="font-medium text-text-strong-950">{company.name}</p>
                          <p className="text-paragraph-xs text-text-soft-400">{company.domain}</p>
                        </div>
                        <p className="mt-0.5 text-paragraph-xs text-text-sub-600">{company.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p aria-live="polite" className="text-paragraph-sm text-text-sub-600">
                  <span className="font-medium text-text-strong-950">{result.candidates.length}</span> {result.candidates.length === 1 ? "lead" : "leads"} to review
                  {!result.demo && <span className="text-text-soft-400"> · {result.provider}</span>}
                </p>
                {!demo && (
                  <button type="button" onClick={() => setSelected(selected.size === result.candidates.length ? new Set() : new Set(result.candidates.map((candidate) => candidate.id)))} className="text-label-sm text-primary-base hover:underline">
                    {selected.size === result.candidates.length ? "Clear all" : "Select all"}
                  </button>
                )}
              </div>

              {result.candidates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stroke-soft-200 px-4 py-8 text-center">
                  <RiUserSearchLine className="mx-auto size-6 text-text-soft-400" aria-hidden="true" />
                  <p className="mt-2 text-paragraph-sm font-medium text-text-strong-950">No importable profiles found</p>
                  <p className="mt-1 text-paragraph-sm text-text-sub-600">Try broader roles, fewer constraints, or a different customer description.</p>
                </div>
              ) : (
                <div className="max-h-[40vh] space-y-2 overflow-y-auto pr-1">
                  {result.candidates.map((candidate) => (
                    <div key={candidate.id} className="flex gap-3 rounded-xl bg-bg-weak-50 p-3 ring-1 ring-inset ring-stroke-soft-200">
                      {!demo && (
                        <Checkbox.Root
                          aria-label={`Select ${candidate.name}`}
                          checked={selected.has(candidate.id)}
                          onCheckedChange={() => toggle(candidate.id)}
                          className="mt-0.5"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <p className="font-medium text-text-strong-950">{candidate.name}</p>
                          {candidate.title && <p className="text-paragraph-sm text-text-sub-600">{candidate.title}</p>}
                        </div>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-paragraph-sm text-text-sub-600">
                          <span className="inline-flex items-center gap-1"><RiBuilding2Line className="size-3.5" aria-hidden="true" />{candidate.companyName}</span>
                          {candidate.location && <span className="inline-flex items-center gap-1"><RiMapPin2Line className="size-3.5" aria-hidden="true" />{candidate.location}</span>}
                          <a href={candidate.linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary-base hover:underline">
                            <RiLinkedinBoxLine className="size-3.5" aria-hidden="true" />LinkedIn<RiExternalLinkLine className="size-3" aria-hidden="true" />
                          </a>
                        </p>
                        <p className="mt-1.5 text-paragraph-xs text-text-sub-600">{candidate.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="rounded-xl bg-bg-weak-50 px-3 py-2.5 text-paragraph-xs text-text-sub-600">
                {demo
                  ? "The public demo is read-only, so these fictional profiles cannot be imported. Connect CompanyEnrich in your workspace to import real leads."
                  : "These arrive as leads. A CRM deal starts when one of them replies, as everywhere else in ICEKEY."}
              </p>

              {error && <p role="alert" className="text-paragraph-sm text-error-base">{error}</p>}
            </>
          )}

          {imported && (
            <div role="status" className="rounded-xl bg-success-lighter px-4 py-4 text-paragraph-sm text-success-dark">
              <p className="font-medium">{imported.imported + imported.updated} {imported.imported + imported.updated === 1 ? "lead" : "leads"} added to Leads.</p>
              {imported.updated > 0 && <p className="mt-1">{imported.updated} existing {imported.updated === 1 ? "lead was" : "leads were"} updated instead of duplicated.</p>}
              {imported.failed.length > 0 && (
                <div className="mt-2 text-error-dark">
                  <p>{imported.failed.length} {imported.failed.length === 1 ? "lead" : "leads"} could not be imported:</p>
                  <ul className="mt-1 max-h-28 overflow-auto">
                    {imported.failed.map((failure) => <li key={`${failure.name}:${failure.error}`}>{failure.name}: {failure.error}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          {imported ? (
            <Button.Root variant="primary" mode="filled" size="small" onClick={onClose}>Done</Button.Root>
          ) : result ? (
            <>
              <Button.Root variant="neutral" mode="stroke" size="small" onClick={resetSearch} disabled={importing}>Search again</Button.Root>
              {demo ? (
                <Button.Root variant="primary" mode="filled" size="small" onClick={onClose}>Done</Button.Root>
              ) : (
                <Button.Root variant="primary" mode="filled" size="small" onClick={runImport} disabled={!picked.length || importing}>
                  {importing ? <><Button.Icon as={RiLoader4Line} className="animate-spin" />Importing…</> : `Import ${picked.length} ${picked.length === 1 ? "lead" : "leads"}`}
                </Button.Root>
              )}
            </>
          ) : (
            <>
              <Button.Root variant="neutral" mode="stroke" size="small" onClick={onClose} disabled={searching}>Cancel</Button.Root>
              <Button.Root variant="primary" mode="filled" size="small" onClick={search} disabled={query.trim().length < 10 || searching}>
                {searching ? <><Button.Icon as={RiLoader4Line} className="animate-spin" />Searching…</> : <><Button.Icon as={RiSearchLine} />Find leads</>}
              </Button.Root>
            </>
          )}
        </Modal.Footer>
      </Modal.Content>
    </Modal.Root>
  );
}
