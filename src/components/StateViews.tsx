"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Wrench } from "lucide-react";
import { MagneticButton } from "@/components/motion/MagneticButton";
import type { MemeKey } from "@/lib/assets";
import { MemeReaction } from "./MemeReaction";

interface LoadingStateProps {
  title?: string;
  subtitle?: string;
  footnote?: string;
  meme?: MemeKey;
  codeLabel?: string;
}

/**
 * Animated processing state featuring laptop cat / Doge and segmented crimson progress bars.
 */
export function LoadingState({
  title = "CONSULTING THE GROUP CHAT...",
  subtitle = "Filing interpersonal paperwork...",
  footnote = "very processing. much suspense.",
  meme = "laptop_cat",
  codeLabel = "REQUEST DISPATCHED / BUREAU PROCESSING",
}: LoadingStateProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22 }}
      className="mx-auto flex w-full max-w-lg flex-col items-center rounded-xl border border-[#F04438]/30 bg-[#171214] p-8 text-center"
    >
      <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#F04438]" />
        <span>{codeLabel}</span>
      </div>

      <motion.div
        animate={shouldReduceMotion ? undefined : { y: [0, -4, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="mt-6 rounded-xl border border-[#393834] bg-[#101010] p-3"
      >
        <MemeReaction meme={meme} size="sm" animated />
      </motion.div>

      <h2 className="fro-headline mt-6 text-2xl text-[#E9E6DF] sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-sm text-[#A6A39D]">{subtitle}</p>

      <div
        className="mt-6 flex items-center gap-1.5"
        role="progressbar"
        aria-label="Processing request"
      >
        {Array.from({ length: 10 }).map((_, idx) => (
          <span
            key={idx}
            className={`h-2 w-4 rounded-xs transition-opacity ${
              idx < 7 ? "animate-pulse bg-[#F04438]" : "bg-[#393834]"
            }`}
            style={{ animationDelay: `${idx * 90}ms` }}
          />
        ))}
      </div>

      <p className="mt-4 font-mono text-[11px] text-[#A6A39D]">{footnote}</p>
    </motion.div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  meme?: MemeKey;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  meme = "pepe",
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#393834] bg-[#191919] px-6 py-10 text-center transition-colors hover:border-[#F04438]/40">
      <MemeReaction meme={meme} size="md" showDefaultCaption />
      <h3 className="mt-5 text-lg font-bold tracking-tight text-[#E9E6DF] uppercase">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-[#A6A39D]">{description}</p>
      {actionLabel && actionHref && (
        <div className="mt-5">
          <MagneticButton
            href={actionHref}
            variant="primary"
            className="px-5 py-2.5"
          >
            {actionLabel}
          </MagneticButton>
        </div>
      )}
      {actionLabel && onAction && !actionHref && (
        <div className="mt-5">
          <MagneticButton
            type="button"
            variant="primary"
            onClick={onAction}
            className="px-5 py-2.5"
          >
            {actionLabel}
          </MagneticButton>
        </div>
      )}
    </div>
  );
}

interface ErrorStateProps {
  title: string;
  description: string;
  meme?: MemeKey;
  code?: string;
  retryLabel?: string;
  onRetry?: () => void;
  homeHref?: string;
  homeLabel?: string;
}

export function ErrorState({
  title,
  description,
  meme = "confused_cat",
  code = "FRO-ERR-400",
  retryLabel,
  onRetry,
  homeHref = "/renew",
  homeLabel = "FILE AN APPLICATION",
}: ErrorStateProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? undefined : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="mx-auto flex max-w-lg flex-col items-center rounded-xl border border-[#F04438]/35 bg-[#171214] p-8 text-center"
    >
      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
        <AlertTriangle className="h-3.5 w-3.5" />
        {code}
      </span>
      <motion.div
        animate={
          shouldReduceMotion ? undefined : { rotate: [0, -3, 3, -2, 0] }
        }
        transition={{ duration: 0.45 }}
        className="mt-5"
      >
        <MemeReaction meme={meme} size="md" showDefaultCaption />
      </motion.div>
      <h2 className="fro-headline mt-5 text-2xl text-[#E9E6DF] sm:text-3xl">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
        {description}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {retryLabel && onRetry && (
          <MagneticButton
            type="button"
            variant="primary"
            onClick={onRetry}
            className="px-5 py-2.5"
          >
            {retryLabel}
          </MagneticButton>
        )}
        <MagneticButton
          href={homeHref}
          variant="ghost"
          className="px-5 py-2.5"
        >
          {homeLabel}
        </MagneticButton>
      </div>
    </motion.div>
  );
}

export function ConfigurationNotice({
  context = "this portal feature",
}: {
  context?: string;
}) {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-[#E5B85C]/40 bg-[#191919] p-6 sm:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <MemeReaction meme="laptop_cat" size="sm" animated />
        <div className="flex-1">
          <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[#E5B85C] uppercase">
            <Wrench className="h-3.5 w-3.5" />
            <span>SUPABASE CONFIGURATION REQUIRED</span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-[#E9E6DF] uppercase">
            Backend Credentials Not Connected Yet
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#A6A39D]">
            To enable {context}, set{" "}
            <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-xs text-[#E9E6DF]">
              NEXT_PUBLIC_SUPABASE_URL
            </code>
            ,{" "}
            <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-xs text-[#E9E6DF]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            and the server-only{" "}
            <code className="rounded bg-[#222222] px-1.5 py-0.5 font-mono text-xs text-[#E9E6DF]">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            in{" "}
            <code className="font-mono text-xs text-[#E9E6DF]">.env.local</code>{" "}
            (or your Vercel project settings), then run{" "}
            <code className="font-mono text-xs text-[#E9E6DF]">
              supabase/migrations/0001_renewal_applications.sql
            </code>{" "}
            in the Supabase SQL Editor.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/"
              className="rounded-lg border border-[#393834] bg-[#222222] px-4 py-2 font-mono text-xs uppercase text-[#E9E6DF] transition-colors hover:border-[#F04438]/50"
            >
              BACK TO THE OFFICE
            </Link>
            <Link
              href="/renew"
              className="rounded-lg border border-[#393834] bg-[#101010] px-4 py-2 font-mono text-xs uppercase text-[#A6A39D] transition-colors hover:text-[#E9E6DF]"
            >
              RENEWAL APPLICATION
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
