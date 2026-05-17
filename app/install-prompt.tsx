"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "safar_install_dismissed_at";

type Platform = "ios-safari" | "ios-other" | "android" | "desktop" | "standalone" | "unknown";

function detectPlatform(): Platform {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true;
  if (standalone) return "standalone";
  const ua = window.navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  if (iOS) {
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|mercury|DuckDuckGo/.test(ua);
    return isSafari ? "ios-safari" : "ios-other";
  }
  if (/android/i.test(ua)) return "android";
  return "desktop";
}

export default function InstallPrompt() {
  const [platform, setPlatform] = useState<Platform>("unknown");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOS, setShowIOS] = useState(false);
  const [showWrongBrowser, setShowWrongBrowser] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const p = detectPlatform();
    setPlatform(p);
    if (p === "standalone") return;

    if (p === "ios-other") {
      setShowWrongBrowser(true);
      return;
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setHidden(true);
      try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Direct install — fires native prompt
  const fireInstall = async () => {
    if (!deferred) return false;
    try {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") {
        setHidden(true);
      } else {
        try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
      }
      setDeferred(null);
      return true;
    } catch {
      return false;
    }
  };

  // Click handler routes per-platform
  const handleClick = async () => {
    if (platform === "ios-safari") {
      setShowIOS(true);
      return;
    }
    if (platform === "ios-other") {
      setShowWrongBrowser(true);
      return;
    }
    // Android / Desktop — try direct install
    if (deferred) {
      const ok = await fireInstall();
      if (ok) return;
    }
    // Fallback: no deferred event available — show generic instructions
    setShowIOS(true);
  };

  if (hidden) return null;
  if (platform === "standalone" || platform === "unknown") return null;

  return (
    <>
      <InstallChip onClick={handleClick} />
      {showIOS && <InstructionsOverlay platform={platform} onClose={() => setShowIOS(false)} />}
      {showWrongBrowser && (
        <div style={banner("#B45309")} role="dialog">
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>Ouvrez dans Safari</div>
            <div style={{ fontSize: 11, opacity: 0.9, marginTop: 2 }}>
              L&apos;installation sur iPhone n&apos;est possible que dans Safari.
            </div>
          </div>
          <button onClick={() => setShowWrongBrowser(false)} style={closeBtnStyle} aria-label="Fermer">×</button>
        </div>
      )}
    </>
  );
}

/* ── Always-visible install chip (top-right, above nav) ── */
function InstallChip({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="Installer l'application"
      style={{
        position: "fixed",
        bottom: "calc(88px + env(safe-area-inset-bottom))",
        right: 12,
        zIndex: 9500,
        background: "linear-gradient(135deg,#0A6847,#10A37F)",
        color: "#FFFFFF",
        border: "none",
        borderRadius: 999,
        padding: "11px 18px",
        fontSize: 14,
        fontWeight: 800,
        boxShadow: "0 10px 28px rgba(10,104,71,0.35)",
        display: "flex",
        alignItems: "center",
        gap: 8,
        fontFamily: "'DM Sans', sans-serif",
        cursor: "pointer",
        animation: "safarChipPulse 2.4s ease-in-out infinite",
      }}
    >
      <style>{`@keyframes safarChipPulse { 0%,100% { transform: scale(1); box-shadow: 0 10px 28px rgba(10,104,71,0.35), 0 0 0 0 rgba(16,163,127,0.45) } 50% { transform: scale(1.04); box-shadow: 0 10px 28px rgba(10,104,71,0.35), 0 0 0 12px rgba(16,163,127,0) } }`}</style>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3v12" />
        <path d="M7 10l5 5 5-5" />
        <path d="M4 19h16" />
      </svg>
      Installer
    </button>
  );
}

/* ── Step-by-step instructions overlay ── */
function InstructionsOverlay({ platform, onClose }: { platform: Platform; onClose: () => void }) {
  const isIOS = platform === "ios-safari" || platform === "ios-other";
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(5, 61, 43, 0.85)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 10000,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        fontFamily: "'DM Sans', sans-serif",
        animation: "safarFadeIn 0.25s ease",
      }}
      onClick={onClose}
      role="dialog"
      aria-label="Installer Safar"
    >
      <style>{`@keyframes safarFadeIn { from { opacity: 0 } to { opacity: 1 } } @keyframes safarSlideUp { from { transform: translateY(40px); opacity: 0 } to { transform: translateY(0); opacity: 1 } } @keyframes safarBounce { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }`}</style>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#FFFFFF",
          borderRadius: "24px 24px 0 0",
          padding: "24px 20px calc(28px + env(safe-area-inset-bottom))",
          boxShadow: "0 -12px 40px rgba(0,0,0,0.2)",
          animation: "safarSlideUp 0.3s ease",
        }}
      >
        <div style={{ width: 40, height: 4, background: "#E5E7EB", borderRadius: 2, margin: "0 auto 20px" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg,#0A6847,#10A37F)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 900, color: "#FFFFFF", flexShrink: 0, boxShadow: "0 8px 24px rgba(10,104,71,0.3)" }}>S</div>
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, color: "#0C0F0A" }}>Installer Safar</div>
            <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>Ajoutez l&apos;app à votre écran d&apos;accueil</div>
          </div>
        </div>

        {isIOS ? (
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
            <li style={step}>
              <Step n={1} />
              <div style={stepText}>
                Touchez l&apos;icône <b>Partager</b>{" "}
                <span aria-hidden style={{ display: "inline-flex", animation: "safarBounce 1.4s ease-in-out infinite", verticalAlign: "middle", marginLeft: 4 }}>
                  <ShareIcon />
                </span>{" "}en bas de Safari.
              </div>
            </li>
            <li style={step}>
              <Step n={2} />
              <div style={stepText}>
                Faites défiler puis touchez <b>« Ajouter à l&apos;écran d&apos;accueil »</b>{" "}
                <span aria-hidden style={{ fontSize: 16 }}>➕</span>
              </div>
            </li>
            <li style={{ ...step, marginBottom: 16 }}>
              <Step n={3} />
              <div style={stepText}>
                Touchez <b>« Ajouter »</b>. L&apos;icône apparaît sur votre écran d&apos;accueil.
              </div>
            </li>
          </ol>
        ) : (
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>
            <li style={step}>
              <Step n={1} />
              <div style={stepText}>
                Ouvrez le menu du navigateur (icône <b>⋮</b> en haut à droite).
              </div>
            </li>
            <li style={step}>
              <Step n={2} />
              <div style={stepText}>
                Touchez <b>« Installer l&apos;application »</b> ou <b>« Ajouter à l&apos;écran d&apos;accueil »</b>.
              </div>
            </li>
            <li style={{ ...step, marginBottom: 16 }}>
              <Step n={3} />
              <div style={stepText}>
                Confirmez. Safar apparaît sur votre écran d&apos;accueil.
              </div>
            </li>
          </ol>
        )}

        <button
          onClick={onClose}
          style={{
            width: "100%",
            padding: "14px",
            background: "linear-gradient(135deg,#0A6847,#10A37F)",
            color: "#FFFFFF",
            border: "none",
            borderRadius: 14,
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
            fontFamily: "'DM Sans', sans-serif",
            boxShadow: "0 8px 20px rgba(10,104,71,0.30)",
          }}
        >
          Compris
        </button>
      </div>
    </div>
  );
}

/* ── style helpers ── */
function banner(bg: string): React.CSSProperties {
  return {
    position: "fixed",
    left: 12,
    right: 12,
    bottom: "calc(88px + env(safe-area-inset-bottom))",
    zIndex: 10000,
    background: bg,
    color: "#FFFFFF",
    borderRadius: 16,
    padding: "12px 14px",
    display: "flex",
    alignItems: "center",
    gap: 12,
    boxShadow: "0 16px 48px rgba(0,0,0,0.35)",
    fontFamily: "'DM Sans', sans-serif",
  };
}

const closeBtnStyle: React.CSSProperties = {
  background: "transparent",
  color: "#FFFFFF",
  border: "1px solid rgba(255,255,255,0.3)",
  borderRadius: 10,
  width: 32,
  height: 32,
  fontSize: 16,
  cursor: "pointer",
  flexShrink: 0,
  lineHeight: 1,
};

const step: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 14,
  padding: "14px 14px",
  background: "#F3F4F6",
  borderRadius: 14,
  marginBottom: 10,
};

const stepText: React.CSSProperties = {
  flex: 1,
  fontSize: 13,
  color: "#0C0F0A",
  lineHeight: 1.4,
};

function Step({ n }: { n: number }) {
  return (
    <div style={{ width: 30, height: 30, borderRadius: "50%", background: "#0A6847", color: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, flexShrink: 0 }}>
      {n}
    </div>
  );
}

function ShareIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0A6847" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "middle" }}>
      <path d="M12 3v12" />
      <path d="M7 8l5-5 5 5" />
      <path d="M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5" />
    </svg>
  );
}
