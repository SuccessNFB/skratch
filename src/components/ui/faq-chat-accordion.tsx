"use client";

import * as React from "react";
import { motion } from "framer-motion";
import * as Accordion from "@radix-ui/react-accordion";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/utils/cn";

export interface FAQItem {
  id: number;
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  data: FAQItem[];
  className?: string;
  questionClassName?: string;
  answerClassName?: string;
  /** Keep the question cards optically centred when the plus sits outside. */
  reserveControlSpace?: boolean;
}

/**
 * The FAQ as a conversation: one question open at a time, the answer in a
 * dark bubble, and a plus/minus that follows the state. Colours follow the
 * offer page, not the shadcn theme.
 */
export function FaqAccordion({
  data,
  className,
  questionClassName,
  answerClassName,
  reserveControlSpace = false,
}: FaqAccordionProps) {
  const [openItem, setOpenItem] = React.useState<string | null>(null);

  return (
    <div className={cn(className)}>
      <Accordion.Root
        type="single"
        collapsible
        value={openItem || ""}
        onValueChange={(value) => setOpenItem(value)}
      >
        {data.map((item) => {
          const open = openItem === item.id.toString();
          return (
            <Accordion.Item value={item.id.toString()} key={item.id} className="mb-2 sm:mb-2.5">
              <Accordion.Header>
                <Accordion.Trigger className="group flex w-full items-center gap-2 text-start sm:gap-3">
                  {reserveControlSpace ? (
                    <span aria-hidden="true" className="hidden size-8 shrink-0 sm:block" />
                  ) : null}
                  <span
                    className={cn(
                      "flex-1 rounded-xl border px-3.5 py-3 text-[14px] font-medium leading-5 transition-colors sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-[15px] sm:leading-6",
                      open
                        ? "border-[#141414] bg-[#141414] text-white"
                        : "border-[#e7e4dd] bg-white text-[#151515] hover:border-[#cfc8ba] hover:bg-[#f6f3ec]",
                      questionClassName,
                    )}
                  >
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-full border transition-colors",
                      open
                        ? "border-[#141414] bg-[#141414] text-white"
                        : "border-[#e7e4dd] bg-white text-[#55534e] group-hover:border-[#cfc8ba]",
                    )}
                  >
                    {open ? <Minus className="size-4" /> : <Plus className="size-4" />}
                  </span>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content asChild forceMount>
                <motion.div
                  aria-hidden={!open}
                  initial="collapsed"
                  animate={open ? "open" : "collapsed"}
                  variants={{
                    open: { opacity: 1, height: "auto" },
                    collapsed: { opacity: 0, height: 0 },
                  }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <div
                    className={cn(
                      "ml-2 mt-2 max-w-[62ch] rounded-xl rounded-tl-md bg-[#141414] px-3.5 py-3 text-[14px] leading-6 text-white/90 sm:ml-8 sm:rounded-2xl sm:px-4 sm:py-3.5 sm:text-[15px]",
                      answerClassName,
                    )}
                  >
                    {item.answer}
                  </div>
                </motion.div>
              </Accordion.Content>
            </Accordion.Item>
          );
        })}
      </Accordion.Root>
    </div>
  );
}
