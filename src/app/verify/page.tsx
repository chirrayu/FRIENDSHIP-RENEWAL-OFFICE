"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Search } from "lucide-react";
import { useFROExperience } from "@/components/ExperienceProvider";
import { Footer } from "@/components/Footer";
import { FROMascot } from "@/components/FROMascot";
import { MemeReaction } from "@/components/MemeReaction";
import { InteractiveTooltip } from "@/components/motion/InteractiveTooltip";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { TiltCard } from "@/components/motion/TiltCard";
import { Navbar } from "@/components/Navbar";
import { verificationLookupSchema } from "@/lib/validations";

export default function VerifyLookupPage() {
  const router = useRouter();
  const { playSound } = useFROExperience();
  const [applicationNumber, setApplicationNumber] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [navigating, setNavigating] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = verificationLookupSchema.safeParse({ applicationNumber });
    if (!parsed.success) {
      playSound("reject");
      setErrorMsg(
        parsed.error.flatten().fieldErrors.applicationNumber?.[0] ??
          "Invalid certificate number format."
      );
      return;
    }
    setNavigating(true);
    playSound("stamp");
    router.push(
      `/verify/${encodeURIComponent(parsed.data.applicationNumber.toUpperCase())}`
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#101010] text-[#E9E6DF]">
      <Navbar activeSection="verify" />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <TiltCard
          cursorLabel="REGISTRY"
          maxTilt={3}
          className="rounded-xl border border-[#F04438]/30 bg-[#171214] p-6 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <InteractiveTooltip
                align="left"
                code="PUBLIC ARCHIVE"
                explanation="Checks certificate status without leaking names, email addresses, DMs, or 2am voice note drama. Only tier, status and dates are public."
              >
                <p className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#64C78B] uppercase">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  PUBLIC CERTIFICATE REGISTRY
                </p>
              </InteractiveTooltip>
              <h1 className="fro-headline mt-2 text-3xl text-[#E9E6DF] sm:text-4xl">
                VERIFY FRIENDSHIP STATUS.
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <FROMascot size="sm" mood="verify" interactive />
              <MemeReaction meme="flower_cat" size="sm" animated />
            </div>
          </div>

          <p className="mt-3 text-sm text-[#A6A39D]">
            Enter an official application / membership number (e.g.{" "}
            <code className="font-mono text-[#E9E6DF]">FRO-2026-A1B2C3</code>) to
            inspect its public status. No account required, and no personal
            information is ever revealed.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="applicationNumber"
                className="block font-mono text-xs text-[#E9E6DF]"
              >
                Application / Membership Number
              </label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <input
                  id="applicationNumber"
                  type="text"
                  value={applicationNumber}
                  onChange={(e) => setApplicationNumber(e.target.value)}
                  placeholder="FRO-2026-A1B2C3"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(errorMsg)}
                  className="flex-1 rounded-lg border border-[#393834] bg-[#101010] px-4 py-3 font-mono text-sm uppercase text-[#E9E6DF] placeholder:text-[#A6A39D]/45 focus:border-[#F04438] focus:outline-none"
                />
                <MagneticButton
                  type="submit"
                  variant="primary"
                  loading={navigating}
                  loadingLabel="CHECKING..."
                  className="px-6 py-3"
                >
                  <Search className="h-4 w-4" />
                  <span>VERIFY ID</span>
                </MagneticButton>
              </div>
              {errorMsg && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#F04438]/40 bg-[#F04438]/10 p-3">
                  <MemeReaction meme="confused_cat" size="xs" animated />
                  <p className="font-mono text-xs text-[#F04438]">{errorMsg}</p>
                </div>
              )}
            </div>
          </form>
        </TiltCard>
      </main>

      <Footer />
    </div>
  );
}
