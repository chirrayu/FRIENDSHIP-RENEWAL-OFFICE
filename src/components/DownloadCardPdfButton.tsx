"use client";

import { useState } from "react";
import { Check, Download, Loader2 } from "lucide-react";
import { useFROExperience } from "@/components/ExperienceProvider";
import {
  downloadFriendshipCardPdf,
  type FriendshipCardPdfInput,
} from "@/lib/pdf/friendship-card-pdf";

interface DownloadCardPdfButtonProps {
  card: FriendshipCardPdfInput;
  label?: string;
  className?: string;
}

export function DownloadCardPdfButton({
  card,
  label = "DOWNLOAD PDF ID",
  className = "",
}: DownloadCardPdfButtonProps) {
  const { playSound } = useFROExperience();
  const [state, setState] = useState<"idle" | "generating" | "done" | "error">(
    "idle"
  );

  async function handleDownload() {
    if (state === "generating") return;
    setState("generating");
    try {
      await downloadFriendshipCardPdf(card);
      playSound("stamp");
      setState("done");
      window.setTimeout(() => setState("idle"), 2400);
    } catch (err) {
      console.error("[FRO] PDF export failed:", err);
      playSound("reject");
      setState("error");
      window.setTimeout(() => setState("idle"), 2600);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={state === "generating"}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.12em] uppercase transition-colors disabled:cursor-wait disabled:opacity-70 ${
        state === "done"
          ? "border-[#64C78B]/60 bg-[#64C78B]/15 text-[#64C78B]"
          : state === "error"
            ? "border-[#F04438]/60 bg-[#F04438]/15 text-[#F04438]"
            : "border-[#F04438]/45 bg-[#101010] text-[#E9E6DF] hover:border-[#F04438] hover:bg-[#F04438]/15"
      } ${className}`}
    >
      {state === "generating" ? (
        <>
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          <span>BUILDING PDF...</span>
        </>
      ) : state === "done" ? (
        <>
          <Check className="h-3 w-3" aria-hidden="true" />
          <span>PDF SAVED</span>
        </>
      ) : state === "error" ? (
        <span>EXPORT FAILED</span>
      ) : (
        <>
          <Download className="h-3 w-3 text-[#F04438]" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
