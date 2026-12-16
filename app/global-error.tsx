"use client";

/** Shown only when the root layout itself fails, so it cannot rely on the site's styles or settings. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#fbf7ee", color: "#231a1c", fontFamily: "Georgia, serif", textAlign: "center" }}>
        <title>Something went wrong</title>
        <div style={{ padding: 24 }}>
          <h1>Something went wrong</h1>
          <p>The website could not load. Please try again in a moment.</p>
          <button type="button" onClick={retry} style={{ minHeight: 44, padding: "0 24px", border: 0, borderRadius: 8, background: "#6d1a2d", color: "#fff", fontSize: 16, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
