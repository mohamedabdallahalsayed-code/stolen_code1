"use client";

import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <div
      style={{
        height: "100dvh",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--noir-bg, #111310)",
        fontFamily: "var(--font-cairo), 'Cairo', system-ui, sans-serif",
        padding: 24,
        textAlign: "center",
        gap: 12,
      }}
    >
      <span style={{ fontSize: 48 }}>🕵️</span>
      <h1
        style={{
          color: "#F3F4F6",
          fontSize: 22,
          fontWeight: 800,
          margin: 0,
        }}
      >
        حدث خطأ غير متوقع
      </h1>
      <p style={{ color: "#9CA3AF", fontSize: 14, maxWidth: 320, lineHeight: 1.6 }}>
        واجه المحقق مشكلة في تحميل القضية. حاول مرة أخرى.
      </p>
      <button
        onClick={reset}
        style={{
          marginTop: 12,
          padding: "12px 32px",
          borderRadius: 12,
          border: "1px solid rgba(212,148,74,0.4)",
          background: "linear-gradient(135deg, rgba(212,148,74,0.15), rgba(212,148,74,0.05))",
          color: "#D4944A",
          fontSize: 14,
          fontWeight: 700,
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        🔄 إعادة المحاولة
      </button>
    </div>
  );
}
