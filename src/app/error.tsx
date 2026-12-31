"use client";

import { ErrorState } from "@/components/StateViews";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#101010] px-4 py-12">
      <ErrorState
        code="FRO-500 / BUREAUCRATIC MELTDOWN"
        meme="angry_cat"
        title="SOMETHING BROKE IN TRANSIT."
        description={
          error.message ||
          "An unexpected error disrupted the compliance department."
        }
        retryLabel="RETRY REQUEST"
        onRetry={reset}
        homeHref="/"
        homeLabel="RETURN HOME"
      />
    </div>
  );
}
