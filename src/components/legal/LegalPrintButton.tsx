"use client";

export function LegalPrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#dcd6ca] bg-white px-3 text-[13px] font-medium text-[#151515] transition hover:border-[#bfb7a7] hover:bg-[#f7f3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#151515]/30"
    >
      Imprimer / PDF
    </button>
  );
}
