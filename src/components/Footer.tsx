"use client";

import Link from "next/link";
import { OFFICE_OWNER_LINE, OFFICE_OWNER_NAME } from "@/lib/owner";
import { useFROExperience } from "./ExperienceProvider";

export function Footer() {
  const { triggerEasterEgg } = useFROExperience();

  return (
    <footer className="border-t border-[#393834]/80 bg-[#101010]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-mono text-xs font-medium tracking-[0.12em] text-[#E9E6DF] uppercase">
            FRIENDSHIP RENEWAL OFFICE™ · {OFFICE_OWNER_LINE}
          </p>
          <p className="mt-1 text-xs text-[#A6A39D]">
            Not a real agency. No accounts, no passwords — just paperwork for{" "}
            {OFFICE_OWNER_NAME}. Unfortunately, the feelings are real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-mono text-[11px] tracking-[0.12em] text-[#A6A39D] uppercase">
          <Link
            href="/renew"
            className="fro-link-underline py-0.5 transition-colors hover:text-[#E9E6DF]"
          >
            FILE FORM FRO-02
          </Link>
          <Link
            href="/tree"
            className="fro-link-underline py-0.5 transition-colors hover:text-[#64C78B]"
          >
            3D TREE
          </Link>
          <Link
            href="/verify"
            className="fro-link-underline py-0.5 transition-colors hover:text-[#E9E6DF]"
          >
            PUBLIC VERIFICATION
          </Link>
          <button
            type="button"
            onClick={() =>
              triggerEasterEgg(
                "REDACTED FILE #00-B: YOU ACTUALLY READ THE FOOTER. +10 COMPLIANCE POINTS.",
                { asset: "flower_cat", code: "SECRET AUDIT" }
              )
            }
            className="cursor-pointer rounded bg-transparent p-0 font-mono text-[11px] tracking-[0.12em] text-[#A6A39D] uppercase transition-colors hover:text-[#F04438] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F04438]"
          >
            INTERNET JURISDICTION / EST. 2025
          </button>
        </div>
      </div>
    </footer>
  );
}
