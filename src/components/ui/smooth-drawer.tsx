"use client";

/**
 * @author: @dorianbaffier
 * @description: Smooth Drawer
 * @version: 1.0.0
 * @date: 2025-06-26
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 *
 * Adapted for ICEKEY: the animation, layout and effect are the same. The name,
 * copy, logo and checkout link come from ICEKEY's page; the payment block
 * shows the monthly and quarterly plans.
 */

import { Fingerprint } from "lucide-react";
import { motion, type Variants } from "motion/react";
import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import { AppIcon } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

export type SmoothDrawerPlan = {
  id: "monthly" | "quarterly";
  label: string;
  price: string;
  originalPrice?: string;
  periodLabel: string;
  note: string;
  badge?: string;
};

function PriceTag({ plan }: { plan: SmoothDrawerPlan }) {
  return (
    <div className="mx-auto flex max-w-fit flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-around sm:gap-3">
      <div className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="whitespace-nowrap bg-gradient-to-br from-zinc-900 to-zinc-700 bg-clip-text font-bold text-4xl text-transparent dark:from-white dark:to-zinc-300">
          {plan.price}
        </span>
        {plan.originalPrice ? (
          <span className="whitespace-nowrap text-lg text-zinc-400 line-through dark:text-zinc-500">
            {plan.originalPrice}
          </span>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-center gap-0.5">
        <span className="font-medium text-sm text-zinc-900 dark:text-zinc-100">{plan.periodLabel}</span>
        <span className="text-xs text-zinc-700 dark:text-zinc-300">{plan.note}</span>
      </div>
    </div>
  );
}

interface DrawerDemoProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Set to null when the page renders its own call to action. */
  triggerLabel?: string | null;
  title?: string;
  description?: string;
  primaryButtonText?: string;
  secondaryButtonText?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  primaryHref?: string;
  plans?: SmoothDrawerPlan[];
  defaultPlan?: SmoothDrawerPlan["id"];
}

const drawerVariants: Variants = {
  hidden: {
    y: "100%",
    opacity: 0,
    rotateX: 5,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  visible: {
    y: 0,
    opacity: 1,
    rotateX: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
      mass: 0.8,
      staggerChildren: 0.07,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
  hidden: {
    y: 20,
    opacity: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
    },
  },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
      mass: 0.8,
    },
  },
};

export default function SmoothDrawer({
  open,
  onOpenChange,
  triggerLabel = "Ouvrir",
  title = "ICEKEY",
  description = "Votre espace de prospection dédié : vivier, campagnes, réponses triées et rendez-vous. Commande directe : acompte puis solde à la mise en production ; la formule se choisit dans votre espace.",
  primaryButtonText = "Acheter maintenant",
  secondaryButtonText = "Plus tard",
  onPrimaryAction,
  onSecondaryAction,
  primaryHref = "/pricing",
  plans = [],
  defaultPlan = "quarterly",
}: DrawerDemoProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<SmoothDrawerPlan["id"]>(defaultPlan);
  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) ?? plans[0];

  const handleSecondaryClick = () => {
    onSecondaryAction?.();
  };

  function handlePlanKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (plans.length < 2) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const current = plans.findIndex((plan) => plan.id === selectedPlanId);
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const next = plans[(Math.max(current, 0) + step + plans.length) % plans.length];
    if (!next) return;
    setSelectedPlanId(next.id);
    document.getElementById(`plan-${next.id}`)?.focus();
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {triggerLabel ? (
        <DrawerTrigger asChild>
          <Button variant="outline">{triggerLabel}</Button>
        </DrawerTrigger>
      ) : null}
      <DrawerContent className="mx-auto w-full max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white p-6 text-zinc-900 shadow-xl sm:max-w-[388px]">
        <motion.div
          animate="visible"
          className="mx-auto w-full max-w-[340px] space-y-6"
          initial="hidden"
          variants={drawerVariants}
        >
          <motion.div variants={itemVariants}>
            <DrawerHeader className="space-y-2.5 px-0">
              <DrawerTitle className="flex items-center gap-2.5 font-semibold text-2xl tracking-tighter">
                <motion.div variants={itemVariants}>
                  <div className="rounded-xl bg-gradient-to-br from-zinc-100 to-zinc-200 p-1.5 shadow-inner dark:from-zinc-800 dark:to-zinc-900">
                    <AppIcon small className="size-8" />
                  </div>
                </motion.div>
                <motion.span variants={itemVariants}>{title}</motion.span>
              </DrawerTitle>
              <motion.div variants={itemVariants}>
                <DrawerDescription className="text-sm text-zinc-600 leading-relaxed tracking-tighter dark:text-zinc-400">
                  {description}
                </DrawerDescription>
              </motion.div>
            </DrawerHeader>
          </motion.div>

          {plans.length > 0 ? (
            <motion.div variants={itemVariants} className="space-y-4">
              <div
                role="radiogroup"
                aria-label="Choisir la formule d’abonnement"
                className="grid grid-cols-2 gap-2"
                onKeyDown={handlePlanKeyDown}
              >
                {plans.map((plan) => {
                  const active = plan.id === selectedPlanId;
                  return (
                    <button
                      key={plan.id}
                      id={`plan-${plan.id}`}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      tabIndex={active ? 0 : -1}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`cursor-pointer rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 focus-visible:ring-offset-2 ${
                        active
                          ? "border-zinc-900 bg-zinc-50 text-zinc-900 shadow-sm"
                          : "border-zinc-200 bg-white text-zinc-500 hover:border-zinc-300 hover:text-zinc-800"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold">{plan.label}</span>
                        {plan.badge ? (
                          <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                            {plan.badge}
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-lg font-bold tracking-tight">{plan.price}</span>
                      <span className="block text-[11px] leading-tight">{plan.periodLabel}</span>
                    </button>
                  );
                })}
              </div>
              {selectedPlan ? (
                <motion.div variants={itemVariants} className="space-y-2">
                  <PriceTag plan={selectedPlan} />
                  <p className="text-center text-[11px] leading-snug text-zinc-500">
                    La formule se choisit dans votre espace à la mise en production.
                  </p>
                </motion.div>
              ) : null}
            </motion.div>
          ) : null}

          <motion.div variants={itemVariants}>
            <DrawerFooter className="flex flex-col gap-3 px-0">
              <div className="w-full">
                <Link
                  className="group relative inline-flex h-11 w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 font-semibold text-sm text-white tracking-wide shadow-lg shadow-rose-500/20 transition-all duration-500 hover:from-rose-600 hover:to-pink-600 hover:shadow-rose-500/30 hover:shadow-xl dark:from-rose-600 dark:to-pink-600 dark:hover:from-rose-500 dark:hover:to-pink-500"
                  href={primaryHref}
                  onClick={() => onPrimaryAction?.()}
                >
                  <motion.span
                    className="absolute inset-0 translate-x-[-200%] bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    transition={{
                      duration: 1.5,
                      ease: "easeInOut",
                      repeat: 0,
                    }}
                    whileHover={{
                      x: ["-200%", "200%"],
                    }}
                  />
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="relative flex items-center gap-2 tracking-tighter"
                    initial={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {primaryButtonText}
                    <motion.div
                      animate={{
                        rotate: [0, 15, -15, 0],
                        y: [0, -2, 2, 0],
                      }}
                      transition={{
                        duration: 2,
                        ease: "easeInOut",
                        repeat: Number.POSITIVE_INFINITY,
                        repeatDelay: 1,
                      }}
                    >
                      <Fingerprint className="h-4 w-4" />
                    </motion.div>
                  </motion.div>
                </Link>
              </div>
              <DrawerClose asChild>
                <Button
                  className="h-11 w-full rounded-xl border-zinc-200 font-semibold text-sm tracking-tighter transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:hover:bg-zinc-800/80"
                  onClick={handleSecondaryClick}
                  variant="outline"
                >
                  {secondaryButtonText}
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </motion.div>
        </motion.div>
      </DrawerContent>
    </Drawer>
  );
}
