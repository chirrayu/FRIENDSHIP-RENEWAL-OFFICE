import { FRO_ASSETS, type VisualAssetKey } from "@/lib/assets";
import { OFFICE_OWNER_LINE } from "@/lib/owner";
import { getTierConfig, type MembershipTier } from "@/lib/tiers";

export interface FriendshipCardPdfInput {
  membershipNumber: string;
  tier: MembershipTier | string;
  statusLabel: string;
  stampLabel: string;
  stampTone: "red" | "success" | "warning" | "muted";
  issueDate: string;
  expiryDate: string;
  memberOneName: string;
  memberTwoName?: string;
  verifyUrl?: string;
  assetKey?: VisualAssetKey;
  isPublicExtract?: boolean;
  isSpecimen?: boolean;
}

const CARD_W = 148;
const CARD_H = 93;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [240, 68, 56];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function sanitizeFilenameSegment(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "CERTIFICATE";
}

function toneHex(tone: FriendshipCardPdfInput["stampTone"]): string {
  switch (tone) {
    case "success":
      return "#64C78B";
    case "warning":
      return "#E5B85C";
    case "muted":
      return "#A6A39D";
    case "red":
    default:
      return "#F04438";
  }
}

/**
 * Loads a same-origin PNG mascot/meme as a data URL so jsPDF can embed it
 * cleanly while preserving transparency and aspect ratio.
 */
async function loadAssetDataUrl(
  src: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (typeof window === "undefined") return null;

  try {
    const response = await fetch(src, { cache: "force-cache" });
    if (!response.ok) return null;
    const blob = await response.blob();

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read image blob"));
      reader.readAsDataURL(blob);
    });

    const dims = await new Promise<{ width: number; height: number }>(
      (resolve) => {
        const img = new Image();
        img.onload = () =>
          resolve({
            width: img.naturalWidth || 1,
            height: img.naturalHeight || 1,
          });
        img.onerror = () => resolve({ width: 1, height: 1 });
        img.src = dataUrl;
      }
    );

    return { dataUrl, ...dims };
  } catch {
    return null;
  }
}

/**
 * Draws a crisp, deterministic compliance barcode derived from the ID string.
 */
function drawBarcode(
  doc: import("jspdf").jsPDF,
  seedText: string,
  x: number,
  y: number,
  width: number,
  height: number
) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextBit = () => {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    return hash;
  };

  doc.setFillColor(233, 230, 223);
  let cursor = x;
  const maxX = x + width;
  let barIdx = 0;

  while (cursor < maxX - 0.5) {
    const rnd = nextBit();
    const isGuard = barIdx < 2 || cursor > maxX - 3;
    const barW = isGuard ? 0.55 : [0.32, 0.52, 0.85, 0.42][rnd % 4];
    const gapW = isGuard ? 0.45 : [0.36, 0.55, 0.72][rnd % 3];
    if (cursor + barW <= maxX) {
      doc.rect(cursor, y, barW, height, "F");
    }
    cursor += barW + gapW;
    barIdx += 1;
  }
}

/**
 * Generates and downloads a true-vector landscape Friendship License ID PDF.
 * Dynamically imports jsPDF so it adds zero bytes to the initial page bundle.
 */
export async function downloadFriendshipCardPdf(
  input: FriendshipCardPdfInput
): Promise<string> {
  const { jsPDF } = await import("jspdf");

  const tierConfig = getTierConfig(input.tier);
  const accentRgb = hexToRgb(tierConfig.accentHex);
  const stampRgb = hexToRgb(toneHex(input.stampTone));
  const assetDef = FRO_ASSETS[input.assetKey ?? tierConfig.asset];

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: [CARD_W, CARD_H],
    compress: true,
  });

  doc.setProperties({
    title: `Friendship License ${input.membershipNumber}`,
    subject: `${tierConfig.id} — ${OFFICE_OWNER_LINE}`,
    author: "Friendship Renewal Office™",
    creator: "Friendship Renewal Office™",
  });

  // 1. Deep obsidian full-bleed background
  doc.setFillColor(16, 16, 16);
  doc.rect(0, 0, CARD_W, CARD_H, "F");

  // 2. Inner dossier card surface
  const m = 4.2;
  const cw = CARD_W - m * 2;
  const ch = CARD_H - m * 2;
  doc.setFillColor(23, 18, 20);
  doc.roundedRect(m, m, cw, ch, 3.2, 3.2, "F");

  // 3. Subtle crimson tactical grid pattern inside card
  doc.setDrawColor(46, 28, 31);
  doc.setLineWidth(0.14);
  for (let gx = m + 6; gx < m + cw; gx += 6) {
    doc.line(gx, m + 0.8, gx, m + ch - 0.8);
  }
  for (let gy = m + 6; gy < m + ch; gy += 6) {
    doc.line(m + 0.8, gy, m + cw - 0.8, gy);
  }

  // Re-stroke card border over grid
  doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.setLineWidth(0.45);
  doc.roundedRect(m, m, cw, ch, 3.2, 3.2, "S");

  // Subtle inner security hairline
  doc.setDrawColor(57, 56, 52);
  doc.setLineWidth(0.2);
  doc.roundedRect(m + 1.5, m + 1.5, cw - 3, ch - 3, 2.2, 2.2, "S");

  // Top crimson accent bar
  doc.setFillColor(240, 68, 56);
  doc.rect(m + 6, m, 24, 0.85, "F");

  // Corner registration ticks
  const tickLen = 2.6;
  doc.setDrawColor(240, 68, 56);
  doc.setLineWidth(0.35);
  doc.line(2, 2, 2 + tickLen, 2);
  doc.line(2, 2, 2, 2 + tickLen);
  doc.line(CARD_W - 2, 2, CARD_W - 2 - tickLen, 2);
  doc.line(CARD_W - 2, 2, CARD_W - 2, 2 + tickLen);
  doc.line(2, CARD_H - 2, 2 + tickLen, CARD_H - 2);
  doc.line(2, CARD_H - 2, 2, CARD_H - 2 - tickLen);
  doc.line(CARD_W - 2, CARD_H - 2, CARD_W - 2 - tickLen, CARD_H - 2);
  doc.line(CARD_W - 2, CARD_H - 2, CARD_W - 2, CARD_H - 2 - tickLen);

  // 4. Header row
  const headerY = m + 7.2;
  doc.setFont("courier", "bold");
  doc.setFontSize(6.2);
  doc.setTextColor(166, 163, 157);
  const topLabel = input.isPublicExtract
    ? "PUBLIC REGISTRY EXTRACT / FRO-ID"
    : input.isSpecimen
      ? "SPECIMEN / FRIENDSHIP LICENSE"
      : "FRIENDSHIP RENEWAL OFFICE  ·  FRIENDSHIP LICENSE";
  doc.text(topLabel, m + 5.8, headerY);

  // Tier pill on top-right
  const badgeText = `${tierConfig.code} · ${tierConfig.badgeText}`;
  doc.setFont("courier", "bold");
  doc.setFontSize(5.6);
  const badgeTextW = doc.getTextWidth(badgeText);
  const badgeW = badgeTextW + 5.2;
  const badgeH = 5.2;
  const badgeX = m + cw - 5.8 - badgeW;
  const badgeY = headerY - 3.6;

  doc.setFillColor(28, 22, 24);
  doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.setLineWidth(0.28);
  doc.roundedRect(badgeX, badgeY, badgeW, badgeH, 1.0, 1.0, "FD");
  doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.text(badgeText, badgeX + badgeW / 2, badgeY + 3.5, { align: "center" });

  // Thin rule under header
  doc.setDrawColor(57, 56, 52);
  doc.setLineWidth(0.2);
  doc.line(m + 5.8, headerY + 2.8, m + cw - 5.8, headerY + 2.8);

  // 5. Left mascot portrait box
  const avatarX = m + 5.8;
  const avatarY = headerY + 6.8;
  const avatarSize = 31;
  doc.setFillColor(14, 14, 14);
  doc.setDrawColor(57, 56, 52);
  doc.setLineWidth(0.35);
  doc.roundedRect(avatarX, avatarY, avatarSize, avatarSize, 2.2, 2.2, "FD");

  const loadedImg = await loadAssetDataUrl(assetDef.src);
  if (loadedImg) {
    const pad = 2.4;
    const maxBox = avatarSize - pad * 2;
    const ratio = loadedImg.width / loadedImg.height;
    let drawW = maxBox;
    let drawH = maxBox;
    if (ratio > 1) {
      drawH = maxBox / ratio;
    } else {
      drawW = maxBox * ratio;
    }
    const imgX = avatarX + (avatarSize - drawW) / 2;
    const imgY = avatarY + (avatarSize - drawH) / 2;
    doc.addImage(loadedImg.dataUrl, "PNG", imgX, imgY, drawW, drawH, undefined, "FAST");
  } else {
    doc.setFont("courier", "bold");
    doc.setFontSize(8);
    doc.setTextColor(240, 68, 56);
    doc.text("FRO", avatarX + avatarSize / 2, avatarY + avatarSize / 2 - 1, {
      align: "center",
    });
    doc.setFontSize(5);
    doc.setTextColor(166, 163, 157);
    doc.text("CERTIFIED", avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 3, {
      align: "center",
    });
  }

  // 6. Right identity block
  const infoX = avatarX + avatarSize + 6.2;
  const maxInfoW = m + cw - 5.8 - infoX;

  doc.setFont("helvetica", "bolditalic");
  doc.setFontSize(14.5);
  doc.setTextColor(233, 230, 223);
  doc.text(tierConfig.id.toUpperCase(), infoX, avatarY + 5.6, {
    maxWidth: maxInfoW,
  });

  // Membership ID pill box
  const idLabel = `ID: ${input.membershipNumber.toUpperCase()}`;
  doc.setFont("courier", "bold");
  doc.setFontSize(8.2);
  const idBoxW = Math.min(maxInfoW, doc.getTextWidth(idLabel) + 6);
  const idBoxY = avatarY + 8.6;
  doc.setFillColor(16, 16, 16);
  doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.setLineWidth(0.28);
  doc.roundedRect(infoX, idBoxY, idBoxW, 6.4, 1.0, 1.0, "FD");
  doc.setTextColor(240, 68, 56);
  doc.text(idLabel, infoX + 3, idBoxY + 4.3);

  // Holders
  const holdersText = input.memberTwoName
    ? `${input.memberOneName} & ${input.memberTwoName}`
    : input.memberOneName;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.6);
  doc.setTextColor(166, 163, 157);
  doc.text("HOLDERS", infoX, avatarY + 19.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.4);
  doc.setTextColor(233, 230, 223);
  const wrappedHolders = doc.splitTextToSize(holdersText, maxInfoW).slice(0, 2);
  doc.text(wrappedHolders, infoX, avatarY + 23.6);

  const dateOffset = wrappedHolders.length > 1 ? 30.8 : 28.0;
  doc.setFont("courier", "normal");
  doc.setFontSize(6.1);
  doc.setTextColor(166, 163, 157);
  const issuedShort = formatShortDate(input.issueDate);
  const validShort = formatShortDate(input.expiryDate);
  doc.text(`Issued ${issuedShort}  ·  Valid until ${validShort}`, infoX, avatarY + dateOffset, {
    maxWidth: maxInfoW,
  });

  // Status badge pill
  const statusUpper = input.statusLabel.toUpperCase();
  doc.setFont("courier", "bold");
  doc.setFontSize(5.8);
  const statusW = doc.getTextWidth(statusUpper) + 7.2;
  const statusY = avatarY + dateOffset + 2.4;
  doc.setFillColor(16, 16, 16);
  doc.setDrawColor(stampRgb[0], stampRgb[1], stampRgb[2]);
  doc.setLineWidth(0.28);
  doc.roundedRect(infoX, statusY, statusW, 4.9, 2.2, 2.2, "FD");
  doc.setFillColor(stampRgb[0], stampRgb[1], stampRgb[2]);
  doc.circle(infoX + 2.6, statusY + 2.45, 0.75, "F");
  doc.setTextColor(stampRgb[0], stampRgb[1], stampRgb[2]);
  doc.text(statusUpper, infoX + 4.4, statusY + 3.35);

  // 7. Footer divider + Barcode + Micro legal text
  const divY = m + ch - 23.2;
  doc.setDrawColor(57, 56, 52);
  doc.setLineWidth(0.22);
  doc.line(m + 5.8, divY, m + cw - 5.8, divY);

  drawBarcode(doc, input.membershipNumber, m + 5.8, divY + 4.0, 66, 8.2);

  doc.setFont("courier", "normal");
  doc.setFontSize(5.0);
  doc.setTextColor(166, 163, 157);
  doc.text(`${OFFICE_OWNER_LINE}  ·  OFFICIAL NONSENSE REGISTRY`, m + 5.8, divY + 15.6);

  if (input.verifyUrl) {
    doc.setFont("courier", "normal");
    doc.setFontSize(4.7);
    doc.setTextColor(120, 118, 112);
    const shortVerify = input.verifyUrl.replace(/^https?:\/\//i, "");
    doc.text(`VERIFY: ${shortVerify}`, m + 5.8, divY + 18.6, { maxWidth: 82 });
  } else {
    doc.setFont("courier", "normal");
    doc.setFontSize(4.7);
    doc.setTextColor(120, 118, 112);
    doc.text("NOT A REAL GOVERNMENT  ·  NO REFUNDS", m + 5.8, divY + 18.6);
  }

  // 8. Tilted official double-bordered rubber stamp (bottom-right)
  const stampText = input.stampLabel.toUpperCase();
  doc.setFont("helvetica", "bold");
  const stampFontSize = stampText.length > 10 ? 8.2 : 10.6;
  doc.setFontSize(stampFontSize);
  const sTextW = doc.getTextWidth(stampText);
  const sBoxW = Math.max(30, sTextW + 9);
  const sBoxH = 11.2;
  const sCenterX = m + cw - 5.8 - sBoxW / 2 - 2;
  const sCenterY = divY + 11.6;
  const angleDeg = -8;
  const rad = (angleDeg * Math.PI) / 180;

  // Draw rotated rectangle using pure line segments so it works identically in every PDF viewer.
  const drawRotatedRect = (rw: number, rh: number, lineW: number) => {
    const hw = rw / 2;
    const hh = rh / 2;
    const corners: Array<[number, number]> = [
      [-hw, -hh],
      [hw, -hh],
      [hw, hh],
      [-hw, hh],
    ].map(([cx, cy]) => [
      sCenterX + cx * Math.cos(rad) - cy * Math.sin(rad),
      sCenterY + cx * Math.sin(rad) + cy * Math.cos(rad),
    ]);
    doc.setDrawColor(stampRgb[0], stampRgb[1], stampRgb[2]);
    doc.setLineWidth(lineW);
    doc.line(corners[0][0], corners[0][1], corners[1][0], corners[1][1]);
    doc.line(corners[1][0], corners[1][1], corners[2][0], corners[2][1]);
    doc.line(corners[2][0], corners[2][1], corners[3][0], corners[3][1]);
    doc.line(corners[3][0], corners[3][1], corners[0][0], corners[0][1]);
  };

  drawRotatedRect(sBoxW, sBoxH, 0.72);
  drawRotatedRect(sBoxW - 1.8, sBoxH - 1.8, 0.25);

  doc.setTextColor(stampRgb[0], stampRgb[1], stampRgb[2]);
  // Adjust baseline slightly down-right perpendicular to rotated angle for true visual centering
  const textOffset = stampFontSize * 0.13;
  doc.text(
    stampText,
    sCenterX - textOffset * Math.sin(rad),
    sCenterY + textOffset * Math.cos(rad),
    {
      align: "center",
      angle: -angleDeg,
    }
  );

  const prefix = input.isPublicExtract ? "FRO-PUBLIC" : "FRO-ID";
  const filename = `${prefix}-${sanitizeFilenameSegment(input.membershipNumber)}.pdf`;
  doc.save(filename);
  return filename;
}
