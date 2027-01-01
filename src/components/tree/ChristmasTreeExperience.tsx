"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Lock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Snowflake,
  Sparkles,
  TreePine,
  X,
} from "lucide-react";
import { useFROExperience } from "@/components/ExperienceProvider";
import { formatOfficialDate } from "@/lib/dates";
import { OFFICE_OWNER_FIRST_NAME } from "@/lib/owner";
import { getTierConfig, MEMBERSHIP_TIERS, TIER_CONFIGS } from "@/lib/tiers";
import type { TreeApplicantEntry } from "@/lib/types";
import { ChristmasTreeCanvas } from "./ChristmasTreeCanvas";

interface ChristmasTreeExperienceProps {
  entries: TreeApplicantEntry[];
  configured: boolean;
  loadError?: string;
}

export function ChristmasTreeExperience({
  entries,
  configured,
  loadError,
}: ChristmasTreeExperienceProps) {
  const router = useRouter();
  const { playSound } = useFROExperience();
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredEntry, setHoveredEntry] = useState<TreeApplicantEntry | null>(null);
  const [focusRequestId, setFocusRequestId] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showSnow, setShowSnow] = useState(true);
  const [denseLabelsMode, setDenseLabelsMode] = useState(entries.length <= 24);
  const [resetSignal, setResetSignal] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [refreshing, setRefreshing] = useState(false);

  // Respect prefers-reduced-motion on initial load.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAutoRotate(false);
    }
  }, []);

  const selectedEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? null,
    [entries, selectedId]
  );

  const spotlightEntry = selectedEntry ?? hoveredEntry;

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (tierFilter !== "all" && entry.tier !== tierFilter) return false;
      if (!q) return true;
      return entry.name.toLowerCase().includes(q);
    });
  }, [entries, searchQuery, tierFilter]);

  const tierCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tier of MEMBERSHIP_TIERS) map[tier] = 0;
    for (const entry of entries) {
      map[entry.tier] = (map[entry.tier] ?? 0) + 1;
    }
    return map;
  }, [entries]);

  function handleSelectFromCanvas(entry: TreeApplicantEntry | null) {
    if (!entry) {
      setSelectedId(null);
      return;
    }
    playSound("click");
    setSelectedId(entry.id);
    setAutoRotate(false);
    setFocusRequestId((n) => n + 1);
  }

  function handleSelectFromDirectory(entry: TreeApplicantEntry) {
    playSound("stamp");
    setSelectedId(entry.id);
    setShowLabels(true);
    setAutoRotate(false);
    setFocusRequestId((n) => n + 1);
    viewportRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function handleReset() {
    playSound("click");
    setSelectedId(null);
    setResetSignal((n) => n + 1);
  }

  function handleRefresh() {
    playSound("click");
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 650);
  }

  return (
    <div className="space-y-8">
      {/* 3D Interactive Diorama Stage */}
      <div
        ref={viewportRef}
        className="relative h-[500px] w-full overflow-hidden rounded-xl border border-[#F04438]/30 bg-[#0d0c0e] shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:h-[600px] lg:h-[650px]"
      >
        <ChristmasTreeCanvas
          entries={entries}
          selectedId={selectedId}
          focusRequestId={focusRequestId}
          autoRotate={autoRotate}
          showLabels={showLabels}
          showSnow={showSnow}
          denseLabelsMode={denseLabelsMode}
          resetSignal={resetSignal}
          onSelectEntry={handleSelectFromCanvas}
          onHoverEntry={setHoveredEntry}
        />

        {/* Top-left telemetry badge */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#393834]/90 bg-[#141214]/85 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#E9E6DF] uppercase backdrop-blur-md">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#64C78B]" />
            <span>
              {entries.length} {entries.length === 1 ? "ORNAMENT" : "ORNAMENTS"} ON TREE
            </span>
          </div>
          <div className="hidden items-center gap-1.5 rounded-full border border-[#393834]/80 bg-[#141214]/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#A6A39D] uppercase backdrop-blur-md sm:inline-flex">
            <Lock className="h-3 w-3 text-[#F04438]" />
            <span>NAMES ONLY</span>
          </div>
        </div>

        {/* Top-right spotlight card when an ornament is hovered or selected */}
        {spotlightEntry && (
          <div className="absolute right-4 top-4 z-30 w-[235px] max-w-[calc(100%-2rem)] rounded-xl border border-[#393834] bg-[#141214]/92 p-3.5 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-[9px] tracking-[0.14em] text-[#A6A39D] uppercase">
                  {selectedEntry ? "SELECTED ORNAMENT" : "INSPECTING"}
                </p>
                <p className="mt-1 truncate text-sm font-bold text-[#E9E6DF]">
                  {spotlightEntry.name}
                </p>
              </div>
              {selectedEntry && (
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="cursor-pointer rounded p-1 text-[#A6A39D] transition-colors hover:bg-[#222222] hover:text-[#E9E6DF]"
                  aria-label="Clear selected ornament"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {(() => {
              const cfg = getTierConfig(spotlightEntry.tier);
              return (
                <div className="mt-2.5 space-y-2 border-t border-[#393834]/70 pt-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[9px] tracking-[0.08em] uppercase ${cfg.badgeClass}`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: cfg.accentHex }}
                    />
                    {spotlightEntry.tier}
                  </span>
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#A6A39D]">
                    <span>FILED</span>
                    <span className="text-[#E9E6DF]">
                      {formatOfficialDate(spotlightEntry.createdAt)}
                    </span>
                  </div>
                  <p className="flex items-center gap-1 font-mono text-[9px] tracking-[0.08em] text-[#A6A39D]/80 uppercase">
                    <Lock className="h-2.5 w-2.5 text-[#F04438]" />
                    <span>Personal note sealed in vault</span>
                  </p>
                </div>
              );
            })()}
          </div>
        )}

        {/* Empty / unconfigured state overlay */}
        {entries.length === 0 && (
          <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-4">
            <div className="pointer-events-auto max-w-sm rounded-xl border border-[#F04438]/40 bg-[#141214]/88 p-5 text-center backdrop-blur-md">
              <TreePine className="mx-auto h-6 w-6 text-[#64C78B]" />
              <p className="mt-2 font-mono text-[11px] font-medium tracking-[0.12em] text-[#E9E6DF] uppercase">
                {!configured
                  ? "Registry Not Connected"
                  : loadError
                    ? "Registry Temporarily Unavailable"
                    : `No Names Hung Yet`}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A6A39D]">
                {!configured
                  ? "Configure Supabase server credentials to hang applicant names on this tree."
                  : loadError
                    ? loadError
                    : `Be the first friend to file Form FRO-02 and claim a glowing ornament on ${OFFICE_OWNER_FIRST_NAME}'s tree.`}
              </p>
              {configured && !loadError && (
                <Link
                  href="/renew"
                  onClick={() => playSound("stamp")}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#F04438]/60 bg-[#F04438] px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase transition-colors hover:bg-[#d93a2f]"
                >
                  <span>CLAIM FIRST ORNAMENT</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Bottom centered floating control dock */}
        <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-3">
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#393834]/90 bg-[#141214]/88 p-1.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                playSound("click");
                setAutoRotate((v) => !v);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
                autoRotate
                  ? "bg-[#F04438]/20 text-[#F04438]"
                  : "text-[#A6A39D] hover:bg-[#222222] hover:text-[#E9E6DF]"
              }`}
              aria-pressed={autoRotate}
            >
              {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>Spin</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSound("click");
                setShowLabels((v) => !v);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
                showLabels
                  ? "bg-[#64C78B]/18 text-[#64C78B]"
                  : "text-[#A6A39D] hover:bg-[#222222] hover:text-[#E9E6DF]"
              }`}
              aria-pressed={showLabels}
            >
              {showLabels ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              <span>Names</span>
            </button>

            {showLabels && entries.length > 10 && (
              <button
                type="button"
                onClick={() => {
                  playSound("click");
                  setDenseLabelsMode((v) => !v);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
                  denseLabelsMode
                    ? "bg-[#E5B85C]/18 text-[#E5B85C]"
                    : "text-[#A6A39D] hover:bg-[#222222] hover:text-[#E9E6DF]"
                }`}
                aria-pressed={denseLabelsMode}
              >
                <Sparkles className="h-3 w-3" />
                <span>{denseLabelsMode ? "All" : "Clean"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playSound("click");
                setShowSnow((v) => !v);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
                showSnow
                  ? "bg-[#E9E6DF]/12 text-[#E9E6DF]"
                  : "text-[#A6A39D] hover:bg-[#222222] hover:text-[#E9E6DF]"
              }`}
              aria-pressed={showSnow}
            >
              <Snowflake className="h-3 w-3" />
              <span>Snow</span>
            </button>

            <span className="h-4 w-px bg-[#393834]" aria-hidden="true" />

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase transition-colors hover:bg-[#222222] hover:text-[#E9E6DF]"
              title="Reset camera angle"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase transition-colors hover:bg-[#222222] hover:text-[#E9E6DF]"
              title="Refresh applicant names from the registry"
            >
              <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          <p className="pointer-events-none font-mono text-[9px] tracking-[0.14em] text-[#A6A39D]/75 uppercase">
            Drag to orbit · Scroll to zoom · Click any ornament to inspect
          </p>
        </div>
      </div>

      {/* Ornament Tier Color Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#393834] bg-[#161415] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playSound("click");
              setTierFilter("all");
            }}
            className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.1em] uppercase transition-colors ${
              tierFilter === "all"
                ? "border-[#E9E6DF]/50 bg-[#262424] text-[#E9E6DF]"
                : "border-[#393834] text-[#A6A39D] hover:border-[#E9E6DF]/30 hover:text-[#E9E6DF]"
            }`}
          >
            All ({entries.length})
          </button>

          {MEMBERSHIP_TIERS.map((tierKey) => {
            const cfg = TIER_CONFIGS[tierKey];
            const active = tierFilter === tierKey;
            const isGoldRing = tierKey === "Lifetime Liability";
            return (
              <button
                key={tierKey}
                type="button"
                onClick={() => {
                  playSound("click");
                  setTierFilter(active ? "all" : tierKey);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] tracking-[0.08em] uppercase transition-colors ${
                  active
                    ? cfg.badgeClass
                    : "border-[#393834] text-[#A6A39D] hover:border-[#E9E6DF]/30 hover:text-[#E9E6DF]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${isGoldRing ? "ring-1 ring-[#FFD166] ring-offset-1 ring-offset-[#161415]" : ""}`}
                  style={{ backgroundColor: cfg.accentHex }}
                />
                <span>{cfg.id}</span>
                <span className="opacity-70">({tierCounts[tierKey] ?? 0})</span>
              </button>
            );
          })}
        </div>

        <p className="font-mono text-[10px] tracking-[0.1em] text-[#A6A39D] uppercase">
          Gold ring = Lifetime Liability
        </p>
      </div>

      {/* Searchable Public Roll Call (names & tiers only) */}
      <section className="rounded-xl border border-[#393834] bg-[#161415] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[10px] tracking-[0.14em] text-[#F04438] uppercase">
              PUBLIC ROLL CALL / CLICK TO SPOTLIGHT ON TREE
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[#E9E6DF] uppercase sm:text-2xl">
              People on {OFFICE_OWNER_FIRST_NAME}&apos;s Tree
            </h2>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A6A39D]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find a name..."
              aria-label="Search names on the tree"
              className="w-full rounded-lg border border-[#393834] bg-[#101010] py-2 pl-9 pr-3 font-mono text-xs text-[#E9E6DF] placeholder:text-[#A6A39D]/55 focus:border-[#F04438] focus:outline-none"
            />
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-[#393834] bg-[#121112] p-8 text-center">
            <p className="font-mono text-xs text-[#A6A39D]">
              Once applications are filed, each applicant&apos;s name appears here
              and on a low-poly ornament above — with zero private messages exposed.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-[#393834] bg-[#121112] p-6 text-center">
            <p className="font-mono text-xs text-[#A6A39D]">
              No names matched &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredEntries.map((entry) => {
              const cfg = getTierConfig(entry.tier);
              const isSelected = selectedId === entry.id;
              const isGoldRing = entry.tier === "Lifetime Liability";
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectFromDirectory(entry)}
                  style={{
                    borderColor: isSelected ? cfg.accentHex : undefined,
                  }}
                  className={`group flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition-all ${
                    isSelected
                      ? "bg-[#221c1e] shadow-[0_0_20px_rgba(240,68,56,0.18)]"
                      : "border-[#393834] bg-[#191919] hover:border-[#F04438]/55 hover:bg-[#1f1c1d]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${isGoldRing ? "ring-1 ring-[#FFD166] ring-offset-1 ring-offset-[#191919]" : ""}`}
                      style={{
                        backgroundColor: cfg.accentHex,
                        boxShadow: `0 0 8px ${cfg.accentHex}88`,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#E9E6DF]">
                        {entry.name}
                      </p>
                      <p className="truncate font-mono text-[9px] tracking-[0.08em] text-[#A6A39D] uppercase">
                        {cfg.code} · {formatOfficialDate(entry.createdAt)}
                      </p>
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs text-[#A6A39D] opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    ↗
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}