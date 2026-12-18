"use client";

import { useEffect, useState } from "react";
import { OrderCtaButton } from "@/components/ui/order-cta-button";

/**
 * The phone's persistent call button while a visitor reads the landing.
 *
 * It appears after the hero and disappears as soon as the pricing section
 * enters the screen, so it never competes with the price card's own CTA. On
 * desktop it is hidden: the hero and section CTAs are always close enough.
 */
export function StickyCallCta({ label, href }: { label: string; href: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("top");
    const pricing = document.getElementById("pricing");
    if (!hero || !pricing) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const heroBottom = hero.getBoundingClientRect().bottom;
      const pricingTop = pricing.getBoundingClientRect().top;
      setVisible(heroBottom < 64 && pricingTop > window.innerHeight - 16);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
      style={{ paddingBottom: "max(0.7rem, env(safe-area-inset-bottom))" }}
    >
      <div className="border-t border-[#e7e4dd]/90 bg-[#fbfaf7] px-4 pt-3 shadow-[0_-14px_34px_-22px_rgba(40,35,25,.45)]">
        <div className="mx-auto w-full max-w-xl">
          <OrderCtaButton href={href} label={label} width="full" height={50} />
        </div>
      </div>
    </div>
  );
}
