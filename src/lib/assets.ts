/**
 * Canonical registry of all Friendship Renewal Office visual assets in `/public`.
 * Every path is strictly typed so components never reference broken or mismatched files.
 */

export type MascotKey = "crown_cat";

export type MemeKey =
  | "doge"
  | "crying_cat"
  | "confused_cat"
  | "angry_cat"
  | "thumbs_up_cat"
  | "screaming_cat"
  | "shocked_cat"
  | "hmm_doge"
  | "pepe"
  | "sunglasses_panda"
  | "laptop_cat"
  | "flower_cat";

export type VisualAssetKey = MascotKey | MemeKey;

export interface AssetDefinition {
  key: VisualAssetKey;
  src: string;
  alt: string;
  role: string;
  caption: string;
  category: "mascot" | "meme";
}

export const BRANDING_REFERENCE_PATH = "/branding/Untitled.png" as const;

export const FRO_ASSETS: Record<VisualAssetKey, AssetDefinition> = {
  crown_cat: {
    key: "crown_cat",
    src: "/mascots/01_crown_sunglasses_cat.png",
    alt: "The Crowned Sunglasses Cat — Primary Commissioner of the Friendship Renewal Office",
    role: "Primary FRO Mascot & Commissioner",
    caption: "Officially certified nonsense.",
    category: "mascot",
  },
  doge: {
    key: "doge",
    src: "/memes/02_doge.png",
    alt: "Doge looking sideways with mild bureaucratic suspicion",
    role: "General humorous reactions & urgent verdicts",
    caption: "very legal. much friendship.",
    category: "meme",
  },
  crying_cat: {
    key: "crying_cat",
    src: "/memes/03_crying_cat.png",
    alt: "Tearing-up cat reacting to a rejected renewal",
    role: "Rejected applications & sad states",
    caption: "bro... [ominous silence]",
    category: "meme",
  },
  confused_cat: {
    key: "confused_cat",
    src: "/memes/04_confused_cat.png",
    alt: "Confused cat surrounded by question marks",
    role: "Errors, broken tokens & confusing situations",
    caption: "Wait, what form was that again?",
    category: "meme",
  },
  angry_cat: {
    key: "angry_cat",
    src: "/memes/05_angry_black_cat.png",
    alt: "Intensely glaring black cat with comic anger mark",
    role: "Warnings, rate-limit stops & compliance violations",
    caption: "Do not test the compliance division.",
    category: "meme",
  },
  thumbs_up_cat: {
    key: "thumbs_up_cat",
    src: "/memes/06_thumbs_up_cat.png",
    alt: "Cat giving an exhausted yet sincere thumbs up",
    role: "Approvals & successful renewals",
    caption: "Legally approved. Carry on.",
    category: "meme",
  },
  screaming_cat: {
    key: "screaming_cat",
    src: "/memes/07_screaming_brown_cat.png",
    alt: "Cat screaming in total bureaucratic panic",
    role: "Expired memberships & unexpected events",
    caption: "EXPIRED?! RENEW IMMEDIATELY.",
    category: "meme",
  },
  shocked_cat: {
    key: "shocked_cat",
    src: "/memes/08_shocked_cat.png",
    alt: "Wide-eyed screaming cat reacting to breaking news",
    role: "Surprising notifications & inbox summons",
    caption: "New summons just dropped.",
    category: "meme",
  },
  hmm_doge: {
    key: "hmm_doge",
    src: "/memes/09_hmm_doge.png",
    alt: "Doge rubbing chin thoughtfully with hmm caption",
    role: "Decisions, deliberation & application processing",
    caption: "Consulting the group chat...",
    category: "meme",
  },
  pepe: {
    key: "pepe",
    src: "/memes/10_pepe_frog.png",
    alt: "Pepe frog staring solemnly",
    role: "Empty states & awkward group chat realizations",
    caption: "It will be awkward in the group chat.",
    category: "meme",
  },
  sunglasses_panda: {
    key: "sunglasses_panda",
    src: "/memes/11_sunglasses_panda.png",
    alt: "Cool panda wearing pixel sunglasses",
    role: "Cool membership states & terminal composure",
    caption: "Chill. It's just friendship.",
    category: "meme",
  },
  laptop_cat: {
    key: "laptop_cat",
    src: "/memes/12_laptop_cat.png",
    alt: "Cat working seriously on a tiny laptop",
    role: "Dashboard operations & active paperwork processing",
    caption: "Filing nonsense at 2:00 AM.",
    category: "meme",
  },
  flower_cat: {
    key: "flower_cat",
    src: "/memes/13_flower_cat.png",
    alt: "Wholesome cat offering a tiny flower",
    role: "Positive friendship moments & verification seals",
    caption: "Certified wholesome bestie moment.",
    category: "meme",
  },
};

export const ALL_PUBLIC_ASSET_PATHS: string[] = [
  ...Object.values(FRO_ASSETS).map((a) => a.src),
  BRANDING_REFERENCE_PATH,
];
