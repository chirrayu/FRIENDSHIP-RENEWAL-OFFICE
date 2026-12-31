import type { Metadata } from "next";
import localFont from "next/font/local";
import { ExperienceProvider } from "@/components/ExperienceProvider";
import { OFFICE_OWNER_NAME } from "@/lib/owner";
import "./globals.css";

const spaceGrotesk = localFont({
  src: [
    { path: "./fonts/space-grotesk-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/space-grotesk-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/space-grotesk-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/space-grotesk-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-space-grotesk",
  display: "swap",
});

const dmMono = localFont({
  src: [
    { path: "./fonts/dm-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/dm-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `Friendship Renewal Office™ — Office of ${OFFICE_OWNER_NAME}`,
  description: `Because friendship apparently needs paperwork. Renew your annual friendship with ${OFFICE_OWNER_NAME} before entering the Find Out phase.`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${dmMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#101010] text-[#E9E6DF]">
        <ExperienceProvider>{children}</ExperienceProvider>
      </body>
    </html>
  );
}
