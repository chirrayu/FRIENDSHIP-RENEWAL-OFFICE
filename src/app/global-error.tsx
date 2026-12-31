"use client";

/**
 * Last-resort boundary for errors thrown in the root layout itself. It replaces
 * the whole document, so it must render its own <html> and <body>.
 */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#101010",
          color: "#E9E6DF",
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          padding: "24px",
        }}
      >
        <main style={{ maxWidth: "560px", textAlign: "center" }}>
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#F04438",
            }}
          >
            FRO-500 / OFFICE TEMPORARILY OUT OF ORDER
          </p>
          <h1
            style={{
              margin: "14px 0 10px",
              fontSize: "32px",
              lineHeight: 1.1,
              textTransform: "uppercase",
            }}
          >
            THE BUREAU SPILLED ITS COFFEE.
          </h1>
          <p style={{ margin: "0 0 20px", fontSize: "14px", lineHeight: 1.6, color: "#A6A39D" }}>
            An unexpected error interrupted this page. Your paperwork is safe —
            try reloading the page, or file again if the error continues.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              cursor: "pointer",
              border: "1px solid #F04438",
              background: "#F04438",
              color: "#101010",
              padding: "12px 18px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            RELOAD THE PAPERWORK
          </button>
        </main>
      </body>
    </html>
  );
}
