"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient, useListOrganizations, useSession } from "@/lib/auth/client";
import { slugify } from "@/lib/auth/slug";
import { normalizeWorkspaceSlug, workspaceAddress, workspaceSlugFromName } from "@/lib/workspace/routing";
import { AuthShell } from "@/components/auth/AuthShell";
import { ErrorCallout, Field, SecondaryButton, SubmitButton } from "@/components/auth/fields";

export default function OnboardingPage() {
  const { data: session, isPending } = useSession();
  const { data: orgs } = useListOrganizations();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [canCreate, setCanCreate] = useState<boolean | null>(null);

  useEffect(() => {
    if (!isPending && !session) window.location.href = "/sign-in?from=/onboarding";
  }, [isPending, session]);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    void fetch("/api/organizations/can-create")
      .then((response) => (response.ok ? (response.json() as Promise<{ canCreate?: boolean }>) : null))
      .then((data) => {
        if (!cancelled) setCanCreate(typeof data?.canCreate === "boolean" ? data.canCreate : true);
      })
      .catch(() => {
        if (!cancelled) setCanCreate(true);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  function onName(value: string) {
    setName(value);
    if (!slugEdited) setSlug(value.trim() ? workspaceSlugFromName(value) : "");
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    setError("");
    const finalSlug = slugify(slug);
    if (!name.trim() || !finalSlug) return setError("Enter a name for your organization.");
    const usableSlug = normalizeWorkspaceSlug(finalSlug);
    if (!usableSlug) return setError("That workspace address is reserved or invalid. Try another URL name.");
    setLoading(true);
    const check = await authClient.organization.checkSlug({ slug: usableSlug });
    if (check.error || !check.data?.status) {
      setError("That workspace address is already taken. Try another.");
      return setLoading(false);
    }
    const created = await authClient.organization.create({ name: name.trim(), slug: usableSlug });
    if (created.error || !created.data) {
      setError(created.error?.message || "Could not create the organization.");
      return setLoading(false);
    }
    const active = await authClient.organization.setActive({ organizationId: created.data.id });
    if (active.error) {
      setError(active.error.message || "Created, but could not switch into it. Reload and try again.");
      return setLoading(false);
    }
    window.location.assign("/analytics");
  }

  async function switchTo(id: string) {
    setError("");
    setSwitching(id);
    const { error: err } = await authClient.organization.setActive({ organizationId: id });
    if (err) {
      setError(err.message || "Could not switch organization.");
      return setSwitching(null);
    }
    window.location.assign("/analytics");
  }

  const hasOrgs = !!orgs && orgs.length > 0;
  // A normal account gets one organization. Only the operator's platform
  // admins may create another. While the check loads, keep the form only for
  // an account that has no organization yet.
  const showCreate = canCreate ?? !hasOrgs;
  const previewSlug = normalizeWorkspaceSlug(slugify(slug)) ?? "votre-entreprise";

  return (
    <AuthShell
      title={hasOrgs ? "Choose an organization" : "Create your organization"}
      subtitle={hasOrgs ? (showCreate ? "Pick one to continue, or create another." : "Pick one to continue.") : "Your workspace for leads, outreach and conversations."}
    >
      <div className="flex flex-col gap-4">
        {hasOrgs && (
          <div className="flex flex-col gap-2">
            {orgs.map((o) => (
              <SecondaryButton key={o.id} onClick={() => switchTo(o.id)} loading={switching === o.id} disabled={!!switching}>
                {o.name}
              </SecondaryButton>
            ))}
          </div>
        )}
        {!hasOrgs && canCreate === false && (
          <p className="text-paragraph-sm text-text-sub-600">
            Your account is not in an organization yet. Ask the operator to invite you.
          </p>
        )}
        {showCreate && (
          <>
            {hasOrgs && <div className="mt-2 text-xs uppercase tracking-widest text-slate-600">Or create a new one</div>}
            <form onSubmit={create} className="flex flex-col gap-4">
              <Field label="Organization name" type="text" autoComplete="organization" required value={name} onChange={(e) => onName(e.target.value)} />
              <Field
                label="URL name"
                type="text"
                autoComplete="off"
                required
                hint={`Lowercase letters, numbers and dashes. Opens at ${workspaceAddress(previewSlug)}.`}
                value={slug}
                onChange={(e) => {
                  setSlugEdited(true);
                  setSlug(e.target.value);
                }}
              />
              {error && <ErrorCallout>{error}</ErrorCallout>}
              <SubmitButton loading={loading} loadingLabel="Creating..." disabled={!!switching}>
                Create organization
              </SubmitButton>
            </form>
          </>
        )}
      </div>
    </AuthShell>
  );
}
