import type { VisualAssetKey } from "./assets";

export const MEMBERSHIP_TIERS = [
  "Certified Bestie",
  "Professional Menace",
  "Emotional Support Human",
  "Lifetime Liability",
] as const;

export type MembershipTier = (typeof MEMBERSHIP_TIERS)[number];

export interface TierConfig {
  id: MembershipTier;
  code: string;
  badgeText: string;
  tagline: string;
  description: string;
  legalNote: string;
  asset: VisualAssetKey;
  accentHex: string;
  borderClass: string;
  badgeClass: string;
}

export const TIER_CONFIGS: Record<MembershipTier, TierConfig> = {
  "Certified Bestie": {
    id: "Certified Bestie",
    code: "TIER-01",
    badgeText: "STANDARD CLEARANCE",
    tagline: "Someone you can send six reels to before they've answered the first.",
    description:
      "Full authorization for unprompted voice notes, mutual gossip audits, and emergency coffee runs.",
    legalNote: "Clause 14: Leaving on read does not revoke status unless exceeding 9 business days.",
    asset: "crown_cat",
    accentHex: "#F04438",
    borderClass: "border-[#F04438]/40",
    badgeClass: "bg-[#F04438]/15 text-[#F04438] border-[#F04438]/40",
  },
  "Professional Menace": {
    id: "Professional Menace",
    code: "TIER-02",
    badgeText: "CHAOS PERMIT",
    tagline: "Joint liability for terrible plans initiated after 11:30 PM.",
    description:
      "Covers spontaneous bad decisions, chaotic group chat instigation, and plausible deniability.",
    legalNote: "Clause 88: Bribery with iced lattes or fries is explicitly encouraged.",
    asset: "sunglasses_panda",
    accentHex: "#E5B85C",
    borderClass: "border-[#E5B85C]/40",
    badgeClass: "bg-[#E5B85C]/15 text-[#E5B85C] border-[#E5B85C]/40",
  },
  "Emotional Support Human": {
    id: "Emotional Support Human",
    code: "TIER-03",
    badgeText: "WHOLESOME PRIORITY",
    tagline: "Designated crisis debrief officer and unconditional hype squad.",
    description:
      "Grants priority overthinking calls, validating pep talks, and mandatory post-disaster debriefing.",
    legalNote: "Clause 22: Includes unlimited reassurance that you were definitely in the right.",
    asset: "flower_cat",
    accentHex: "#64C78B",
    borderClass: "border-[#64C78B]/40",
    badgeClass: "bg-[#64C78B]/15 text-[#64C78B] border-[#64C78B]/40",
  },
  "Lifetime Liability": {
    id: "Lifetime Liability",
    code: "TIER-04",
    badgeText: "IRREVOCABLE CHAOS",
    tagline: "You know too much about each other to ever stop being friends.",
    description:
      "Maximum clearance tier. Neither party can safely leave due to mutually assured screenshot history.",
    legalNote: "Clause 999: No refunds. Still requires annual paperwork to keep the lawyers happy.",
    asset: "angry_cat",
    accentHex: "#F04438",
    borderClass: "border-[#F04438]/60",
    badgeClass: "bg-[#F04438]/20 text-[#E9E6DF] border-[#F04438]/60",
  },
};

export const DURATION_OPTIONS = [
  { years: 1, label: "1 Year — Standard Annual Compliance" },
  { years: 2, label: "2 Years — Biennial Overcommitment" },
  { years: 3, label: "3 Years — Bold Forecast" },
  { years: 5, label: "5 Years — Delusional Optimism" },
] as const;

export function getTierConfig(tier?: string | null): TierConfig {
  if (tier && tier in TIER_CONFIGS) {
    return TIER_CONFIGS[tier as MembershipTier];
  }
  return TIER_CONFIGS["Certified Bestie"];
}
