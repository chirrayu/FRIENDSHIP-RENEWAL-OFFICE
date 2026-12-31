"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useFROExperience } from "@/components/ExperienceProvider";

interface CopyActionProps {
  value: string;
  displayText?: string;
  labelPrefix?: string;
  copiedText?: string;
  variant?: "id" | "button";
  className?: string;
}

/**
 * Unified tactile copy interaction for Membership IDs and shareable tokens.
 * Displays the signature "COPIED. YOUR SECRETS ARE SAFE." confirmation.
 */
export function CopyAction({
  value,
  displayText,
  labelPrefix,
  copiedText = "COPIED. YOUR SECRETS ARE SAFE.",
  variant = "id",
  className = "",
}: CopyActionProps) {
  const [copied, setCopied] = useState(false);
  const { playSound } = useFROExperience();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      playSound("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2300);
    } catch {
      // Clipboard fallback ignored silently
    }
  }

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={handleCopy}
        data-cursor="copy"
        data-cursor-label="COPY"
        className={`inline-flex items-center gap-1.5 rounded-md border border-[#393834] bg-[#191919] px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-[#E9E6DF] uppercase transition-all hover:border-[#F04438]/65 active:scale-95 ${className}`}
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-[#64C78B]" />
            <span className="text-[#64C78B]">{copiedText}</span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3 text-[#F04438]" />
            <span>{displayText ?? "COPY"}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      data-cursor="copy"
      data-cursor-label="COPY ID"
      title={`Copy ${value}`}
      className={`inline-flex items-center gap-1.5 rounded border border-transparent px-1.5 py-0.5 font-mono text-xs text-[#E9E6DF] transition-colors hover:border-[#F04438]/45 hover:bg-[#101010] active:scale-95 ${className}`}
    >
      {labelPrefix && <span className="text-[#A6A39D]">{labelPrefix}</span>}
      <span className="text-[#F04438]">{displayText ?? value}</span>
      {copied ? (
        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64C78B]">
          <Check className="h-3 w-3" />
          <span>{copiedText}</span>
        </span>
      ) : (
        <Copy className="h-3 w-3 text-[#A6A39D]" aria-hidden="true" />
      )}
    </button>
  );
}
