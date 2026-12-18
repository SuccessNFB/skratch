import { CHANNEL_META } from "@/components/analytics/theme";
import { LiquidMetalButton } from "@/components/ui/liquid-metal-button";
import { MarketingGradient } from "@/components/ui/marketing-gradient";
import type { DemoBrief } from "@/lib/demo/personalize";

/**
 * The step between the form and the demo. The answers are already stored and
 * the plan is already written (src/lib/demo/personalize.ts), so this screen
 * shows the result and opens the demo with one click. No timer, no invented
 * analysis: the only work left is the sign-in that /demo does.
 */
export function DemoPreparation({ leadId, brief }: { leadId: string; brief: DemoBrief }) {
  const objective = brief.focus.objective;
  const team = brief.focus.team;

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[#fbfaf7] text-[#151515]">
      <MarketingGradient />
      <div className="relative z-10 flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6">
        <span className="text-[22px] font-semibold tracking-[-0.035em]">
          ICEKEY
          <span className="relative -top-1.5 ml-0.5 align-top text-[11px] text-[#6b6862]">°</span>
        </span>
        <span className="text-[13px] text-[#6b6862]">Étape 2 sur 2</span>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-12 px-5 pb-20 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#6b6862]">Votre plan</p>
          <h1 className="mt-4 max-w-[18ch] text-[42px] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-[56px]">
            Votre espace est prêt, {brief.firstName}.
          </h1>
          <p className="mt-5 max-w-[48ch] text-[16px] leading-7 text-[#55534e]">{brief.summary}</p>
          <p className="mt-2 text-[13px] leading-5 text-[#6b6862]">{brief.startNote}</p>

          <div className="mt-8 space-y-3">
            {brief.plans.map((plan) => {
              const meta = CHANNEL_META[plan.channel];
              const Icon = meta.icon;
              return (
                <div key={plan.channel} className="rounded-2xl border border-[#e7e4dd] bg-white p-5">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex size-7 items-center justify-center rounded-lg"
                      style={{ backgroundColor: meta.color }}
                    >
                      <Icon className="size-4 text-white" aria-hidden="true" />
                    </span>
                    <p className="text-[15px] font-semibold">{plan.label}</p>
                  </div>
                  <p className="mt-2 text-[15px] leading-6 text-[#55534e]">{plan.why}</p>
                  <ol className="mt-3 space-y-1.5">
                    {plan.steps.map((step, index) => (
                      <li key={step} className="flex gap-2.5 text-[15px] leading-6 text-[#55534e]">
                        <span className="font-semibold tabular-nums text-[#151515]">{index + 1}.</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </div>
        </div>

        <aside className="pt-1">
          <p className="text-[13px] font-semibold tracking-[0.14em] text-[#6b6862]">{brief.segment}</p>

          <div className="mt-5 space-y-4 border-t border-[#e7e4dd] pt-5">
            <div>
              <p className="text-[15px] font-semibold">{objective.title}</p>
              <p className="mt-1 text-[15px] leading-6 text-[#55534e]">{objective.body}</p>
            </div>
            <div>
              <p className="text-[15px] font-semibold">{team.title}</p>
              <p className="mt-1 text-[15px] leading-6 text-[#55534e]">{team.body}</p>
            </div>
            <div>
              <p className="text-[15px] font-semibold">Vos outils</p>
              <p className="mt-1 text-[15px] leading-6 text-[#55534e]">{brief.stack}</p>
            </div>
          </div>

          {brief.note ? (
            <p className="mt-5 rounded-lg bg-[#f6f3ec] px-3 py-2.5 text-[13px] leading-5 text-[#55534e]">{brief.note}</p>
          ) : null}

          <div className="mt-6 w-full sm:max-w-[320px]">
            <LiquidMetalButton
              href={`/demo?lead=${leadId}`}
              label="Ouvrir ma démo"
              width="full"
              height={48}
            />
          </div>
          <p className="mt-3 text-center text-[13px] leading-5 text-[#6b6862]">
            Vos réponses sont enregistrées. Les personnes et les entreprises de la démo sont fictives.
          </p>
        </aside>
      </main>
      </div>
    </div>
  );
}
