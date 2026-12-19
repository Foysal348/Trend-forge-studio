export default function Loading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(circle at 50% 42%, rgba(255,107,44,0.14), rgba(10,12,18,0.98) 58%)",
        color: "#f8fafc",
        fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div style={{ display: "grid", justifyItems: "center", gap: "14px" }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            display: "grid",
            placeItems: "center",
            background: "linear-gradient(135deg, #ff6b2c, #f43f5e)",
            boxShadow: "0 0 36px rgba(255,107,44,0.45)",
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2.5C8.2 7.2 6.5 10.1 6.5 13.6C6.5 16.9 9 19.5 12 19.5C15 19.5 17.5 16.9 17.5 13.6C17.5 11.4 16.4 9.3 14.8 7.5C14.7 9.4 13.8 10.6 12.6 11.2C13.3 8.9 13.1 5.6 12 2.5Z"
              fill="#fff7ed"
            />
          </svg>
        </div>
        <div style={{ fontSize: "1.1rem", fontWeight: 700, letterSpacing: "-0.02em" }}>
          TrendForge Studio
        </div>
        <div
          style={{
            fontSize: "0.72rem",
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: "#94a3b8",
          }}
        >
          Igniting workspace…
        </div>
      </div>
    </div>
  );
}
