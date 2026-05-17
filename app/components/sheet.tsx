"use client";

export default function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(8,22,14,0.48)",
        backdropFilter: "blur(16px) saturate(180%)",
        WebkitBackdropFilter: "blur(16px) saturate(180%)",
        zIndex: 10500,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        animation: "sheetFadeIn 0.22s ease both",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "rgba(246,254,250,0.96)",
          backdropFilter: "blur(40px) saturate(200%)",
          WebkitBackdropFilter: "blur(40px) saturate(200%)",
          borderRadius: "32px 32px 0 0",
          width: "100%",
          maxWidth: 520,
          padding: "20px 20px calc(28px + env(safe-area-inset-bottom))",
          maxHeight: "88vh",
          overflowY: "auto",
          boxShadow: "0 -24px 64px rgba(0,0,0,0.14), 0 -2px 8px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,1)",
          border: "1px solid rgba(255,255,255,0.85)",
          borderBottom: "none",
          animation: "sheetSlideUp 0.34s cubic-bezier(0.34,1.56,0.64,1) both",
          fontFamily: "'DM Sans', sans-serif",
          position: "relative",
        }}
      >
        {/* Top accent line */}
        <div style={{
          position: "absolute",
          top: 0,
          left: "20%",
          right: "20%",
          height: 2,
          background: "linear-gradient(90deg, transparent, rgba(10,104,71,0.35), transparent)",
          borderRadius: "0 0 4px 4px",
          pointerEvents: "none",
        }} />
        {/* Handle */}
        <div style={{
          width: 52,
          height: 5,
          background: "rgba(0,0,0,0.10)",
          borderRadius: 999,
          margin: "0 auto 20px",
        }} />
        {title && (
          <div style={{
            fontSize: 19,
            fontWeight: 800,
            color: "#1C1C1E",
            marginBottom: 16,
            letterSpacing: -0.4,
          }}>
            {title}
          </div>
        )}
        {children}
        <style>{`
          @keyframes sheetFadeIn { from { opacity: 0 } to { opacity: 1 } }
          @keyframes sheetSlideUp { from { transform: translateY(60px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        `}</style>
      </div>
    </div>
  );
}
