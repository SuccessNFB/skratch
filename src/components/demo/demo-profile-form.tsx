"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { REVENUE_OPTIONS, TEAM_OPTIONS, TOOL_OPTIONS } from "@/lib/demo/profile";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { MarketingGradient } from "@/components/ui/marketing-gradient";
import { DemoPreparationLoader } from "@/components/demo/demo-preparation-loader";

/**
 * The demo request form. One page, six answers, then the preparation screen.
 * The copy stays on the landing page's warm palette so the brand does not
 * change between "/" and the demo.
 */

const field =
  "h-11 w-full rounded-lg border border-[#e2ddd2] bg-white px-3 text-[15px] text-[#151515] outline-none transition placeholder:text-[#7a756b] focus:border-[#141414] focus:ring-2 focus:ring-[#141414]/10";
const label = "text-xs font-semibold uppercase tracking-[0.12em] text-[#6b6862]";

export function DemoProfileForm() {
  const [tools, setTools] = useState<string[]>([]);
  const [team, setTeam] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState<{
    id: string;
    firstName: string;
    company: string;
  } | null>(null);

  function toggleTool(value: string) {
    setTools((current) => {
      if (value === "none") return current.includes("none") ? [] : ["none"];
      const next = current.filter((tool) => tool !== "none");
      return next.includes(value) ? next.filter((tool) => tool !== value) : [...next, value];
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const fullName = String(form.get("fullName") ?? "").trim();
    const company = String(form.get("company") ?? "").trim();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/demo-lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: form.get("email"),
          phone: form.get("phone"),
          company,
          revenue: form.get("revenue"),
          targetRevenue: form.get("targetRevenue"),
          tools,
          team,
          website: form.get("website"),
        }),
      });
      const body = (await response.json().catch(() => null)) as { id?: string; error?: string } | null;
      if (!response.ok || !body?.id) {
        setError(body?.error ?? "Vos réponses n’ont pas pu être envoyées. Réessayez.");
        setBusy(false);
        return;
      }
      setPreparing({
        id: body.id,
        firstName: fullName.split(/\s+/)[0] || "",
        company,
      });
    } catch {
      setError("Connexion interrompue. Vérifiez votre réseau et réessayez.");
      setBusy(false);
    }
  }

  if (preparing) {
    return (
      <DemoPreparationLoader
        leadId={preparing.id}
        firstName={preparing.firstName}
        company={preparing.company}
      />
    );
  }

  return (
    <div className="relative isolate min-h-screen bg-[#fbfaf7] text-[#151515]">
      <MarketingGradient />
      <div className="relative z-10">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <Link href="/" className="text-[22px] font-semibold tracking-[-0.035em]">
          ICEKEY
          <span className="relative -top-1.5 ml-0.5 align-top text-[11px] text-[#6b6862]">°</span>
        </Link>
        <Link
          href="/"
          className="text-[13px] text-[#6b6862] underline decoration-[#d8d2c6] underline-offset-4 hover:text-[#151515]"
        >
          Retour à la page
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 pb-20 pt-4 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:pt-10">
        <div className="lg:sticky lg:top-10 lg:self-start">
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#6b6862]">Votre démo</p>
          <h1 className="mt-4 max-w-[18ch] text-[38px] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-[48px]">
            Vos réponses. Une démo à votre image.
          </h1>
          <p className="mt-5 max-w-[46ch] text-[16px] leading-7 text-[#55534e]">
            Dites-nous où en est votre gestion des prospects. Nous préparons ensuite un espace ICEKEY qui parle de vos
            canaux, de votre objectif et de votre équipe.
          </p>
          <ul className="mt-6 space-y-2 text-[15px] text-[#55534e]">
            <li>· 40 secondes, sans compte à créer.</li>
            <li>· Vos réponses servent à préparer la démo, rien d’autre.</li>
            <li>· Les personnes et les entreprises de la démo sont fictives.</li>
          </ul>
          <p className="mt-8 hidden text-[13px] leading-5 text-[#6b6862] lg:block">
            Un problème ? Écrivez à{" "}
            <a href="mailto:contact@successnfb.fr" className="underline decoration-[#d8d2c6] underline-offset-4">
              contact@successnfb.fr
            </a>
            .
          </p>
        </div>

        <form
          onSubmit={submit}
          className="rounded-2xl border border-[#e7e4dd] bg-white p-5 shadow-[0_24px_50px_-34px_rgba(40,35,25,.35)] sm:p-7"
        >
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className={label}>Prénom et nom</span>
              <input name="fullName" required minLength={2} maxLength={80} autoComplete="name" className={`mt-2 ${field}`} />
            </label>
            <label className="block">
              <span className={label}>E-mail professionnel</span>
              <input
                name="email"
                type="email"
                required
                maxLength={120}
                autoComplete="email"
                placeholder="vous@entreprise.fr"
                className={`mt-2 ${field}`}
              />
            </label>
            <label className="block">
              <span className={label}>Téléphone</span>
              <input
                name="phone"
                type="tel"
                required
                maxLength={30}
                autoComplete="tel"
                placeholder="06 12 34 56 78"
                className={`mt-2 ${field}`}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className={label}>Société</span>
              <input name="company" maxLength={80} autoComplete="organization" className={`mt-2 ${field}`} />
            </label>

            <label className="block">
              <span className={label}>Chiffre d’affaires</span>
              <select name="revenue" required defaultValue="" className={`mt-2 ${field}`}>
                <option value="" disabled>
                  Choisir
                </option>
                {REVENUE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>Objectif 12 mois</span>
              <select name="targetRevenue" required defaultValue="" className={`mt-2 ${field}`}>
                <option value="" disabled>
                  Choisir
                </option>
                {REVENUE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <fieldset className="mt-6">
            <legend className={label}>Vos outils aujourd’hui</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {TOOL_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[15px] transition ${
                    tools.includes(option.value)
                      ? "border-[#141414] bg-[#f6f3ec]"
                      : "border-[#e7e4dd] hover:border-[#cfc8ba]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={tools.includes(option.value)}
                    onChange={() => toggleTool(option.value)}
                    className="h-4 w-4 shrink-0 accent-[#141414]"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className={label}>Votre équipe</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {TEAM_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-[15px] transition ${
                    team === option.value ? "border-[#141414] bg-[#f6f3ec]" : "border-[#e7e4dd] hover:border-[#cfc8ba]"
                  }`}
                >
                  <input
                    type="radio"
                    name="team"
                    value={option.value}
                    checked={team === option.value}
                    onChange={() => setTeam(option.value)}
                    required
                    className="h-4 w-4 shrink-0 accent-[#141414]"
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          {error ? (
            <p role="alert" className="mt-5 rounded-lg border border-[#f3c9a8] bg-[#fdf3ea] px-3 py-2 text-sm text-[#8a3b0b]">
              {error}
            </p>
          ) : null}

          <LiquidMetalButton
            type="submit"
            disabled={busy}
            label={busy ? "Envoi…" : "Préparer ma démo"}
            width="full"
            height={48}
            className="mt-6"
          />
          <p className="mt-3 text-center text-[13px] leading-5 text-[#6b6862]">
            Vos réponses servent à préparer la démo et à vous recontacter. Pas de newsletter.{" "}
            <Link href="/legal/confidentialite" className="underline decoration-[#d8d2c6] underline-offset-4 hover:text-[#151515]">
              Politique de confidentialité
            </Link>
            . Pour les supprimer : contact@successnfb.fr.
          </p>
        </form>
      </main>
      </div>
    </div>
  );
}
