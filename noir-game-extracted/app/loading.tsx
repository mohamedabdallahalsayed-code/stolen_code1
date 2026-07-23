export default function Loading() {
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
        gap: 20,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: "3px solid rgba(212,148,74,0.15)",
          borderTopColor: "#D4944A",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p style={{ color: "#9CA3AF", fontSize: 13, letterSpacing: "0.06em" }}>
        جاري التحميل…
      </p>
      <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
    </div>
  );
}
