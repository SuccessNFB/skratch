import { NextRequest, NextResponse } from "next/server";
import { authContextErrorResponse, withOrgContext } from "@/lib/auth/context";
import { upsertManualPerson, type ManualPersonInput } from "@/lib/leads/manualImport";
import type { ProspectImportResult } from "@/lib/prospecting/types";

export const dynamic = "force-dynamic";
const MAX_CANDIDATES = 25;

type ImportBody = {
  candidates?: unknown;
};

type CandidateInput = {
  linkedinUrl?: unknown;
  firstName?: unknown;
  lastName?: unknown;
  fullName?: unknown;
  name?: unknown;
  title?: unknown;
  companyName?: unknown;
  companyDomain?: unknown;
  reason?: unknown;
};

function text(value: unknown, max = 500): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

function personInput(candidate: CandidateInput): ManualPersonInput | null {
  const linkedinUrl = text(candidate.linkedinUrl, 500);
  if (!linkedinUrl) return null;
  const fullName = text(candidate.fullName, 200) ?? text(candidate.name, 200);
  const reason = text(candidate.reason, 500);
  return {
    linkedinUrl,
    firstName: text(candidate.firstName, 120),
    lastName: text(candidate.lastName, 120),
    fullName,
    title: text(candidate.title, 200),
    companyName: text(candidate.companyName, 200),
    companyDomain: text(candidate.companyDomain, 300),
    notes: reason ? `Prospecting: ${reason}` : "Added from Prospecting",
  };
}

export async function POST(req: NextRequest) {
  try {
    return await withOrgContext(req, () => importProspects(req));
  } catch (error) {
    const auth = authContextErrorResponse(error);
    if (auth) return auth;
    console.error("prospecting import failed", error);
    return NextResponse.json({ error: "Unable to import leads." }, { status: 500 });
  }
}

async function importProspects(req: NextRequest) {
  const body = await req.json().catch(() => null) as ImportBody | null;
  const rawCandidates = Array.isArray(body?.candidates) ? body.candidates : [];
  if (!rawCandidates.length) {
    return NextResponse.json({ error: "Select at least one lead to import." }, { status: 400 });
  }
  if (rawCandidates.length > MAX_CANDIDATES) {
    return NextResponse.json({ error: `Import at most ${MAX_CANDIDATES} leads at a time.` }, { status: 400 });
  }
  const result: ProspectImportResult = { imported: 0, updated: 0, failed: [] };

  for (const raw of rawCandidates) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      result.failed.push({ name: "Unknown lead", error: "Invalid lead data." });
      continue;
    }
    const candidate = raw as CandidateInput;
    const name = text(candidate.fullName, 200) ?? text(candidate.name, 200) ?? "Unknown lead";
    try {
      const input = personInput(candidate);
      if (!input) throw new Error("A LinkedIn profile URL is required.");
      const saved = await upsertManualPerson(input, { source: "prospecting" });
      if (saved.created) result.imported += 1;
      else result.updated += 1;
    } catch (error) {
      result.failed.push({
        name,
        error: error instanceof Error ? error.message : "Unable to import this lead.",
      });
    }
  }

  return NextResponse.json(result);
}
