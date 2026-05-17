"use client";

import { useEffect, useState } from "react";
import { Background, Card } from "./components/card";
import RechargeSheet from "./components/recharge-sheet";
import { actions, useStore } from "./lib/store";
import { getSupabaseClient } from "./lib/supabase";
import { useT, useLang } from "./lib/i18n";
import { P } from "./data/transit";
import HomeScreen from "./screens/home";
import HoraireScreen from "./screens/horaire";
import TrafficScreen from "./screens/traffic";
import AchatsScreen from "./screens/achats";
import ProfilScreen from "./screens/profil";
import AuthScreen from "./screens/auth";

type TabId = "home" | "horaire" | "trafic" | "achats" | "profil";

type ScreenProps = { desktop?: boolean; onGoTab?: (id: string) => void };

type NavIcon = (a: boolean) => React.ReactElement;

const NAV_ICONS: Record<TabId, NavIcon> = {
  home: (a) => (
    <svg width={a ? 20 : 18} height={a ? 20 : 18} viewBox="0 0 24 24" fill={a ? P.g100 : "none"} stroke={a ? P.g100 : "rgba(0,0,0,0.28)"} strokeWidth="1.8" strokeLinecap="round">
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" />
      <rect x="9" y="14" width="6" height="7" rx="1" fill="none" />
    </svg>
  ),
  horaire: (a) => (
    <svg width={a ? 20 : 18} height={a ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke={a ? P.g100 : "rgba(0,0,0,0.28)"} strokeWidth="1.8" strokeLinecap="round">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <circle cx="12" cy="15" r="2" fill={a ? P.g100 : "none"} />
    </svg>
  ),
  trafic: (a) => (
    <svg width={a ? 20 : 18} height={a ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke={a ? P.g100 : "rgba(0,0,0,0.28)"} strokeWidth="1.8" strokeLinecap="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <circle cx="12" cy="17" r=".5" fill={a ? P.g100 : "none"} />
    </svg>
  ),
  achats: (a) => (
    <svg width={a ? 20 : 18} height={a ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke={a ? P.g100 : "rgba(0,0,0,0.28)"} strokeWidth="1.8" strokeLinecap="round">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  ),
  profil: (a) => (
    <svg width={a ? 20 : 18} height={a ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke={a ? P.g100 : "rgba(0,0,0,0.28)"} strokeWidth="1.8" strokeLinecap="round">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
};

const SCREENS: { id: TabId; Screen: (p: ScreenProps) => React.ReactElement; labelKey: "home" | "horaire" | "trafic" | "achats" | "profil" }[] = [
  { id: "home", labelKey: "home", Screen: HomeScreen },
  { id: "horaire", labelKey: "horaire", Screen: HoraireScreen },
  { id: "trafic", labelKey: "trafic", Screen: TrafficScreen },
  { id: "achats", labelKey: "achats", Screen: AchatsScreen },
  { id: "profil", labelKey: "profil", Screen: ProfilScreen },
];


export default function SafarApp() {
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [isStandalone, setIsStandalone] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const isAuthenticated = useStore((s) => s.isAuthenticated);
  const lang = useLang();

  // ── Safety timeout: show auth screen after 8s even if loading ──
  useEffect(() => {
    const timer = setTimeout(() => setAuthLoading(false), 8000);
    return () => clearTimeout(timer);
  }, []);

  // ── Supabase auth session check ──
  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;
    let cancelled = false;

    const initAuth = async () => {
      try {
        const sb = getSupabaseClient();
        if (!sb) {
          // During SSR, no client available — skip auth check until client mounts
          return;
        }
        const { data: { session } } = await sb.auth.getSession();
        if (cancelled) return;
        if (session?.user) {
          actions.setAuthUser(session.user);
        }
        const { data: { subscription: sub } } = sb.auth.onAuthStateChange((event: string, session: any) => {
          if (session?.user) {
            actions.setAuthUser(session.user);
          } else if (event === "SIGNED_OUT") {
            actions.clearAuth();
          }
        });
        subscription = sub;
      } catch (err) {
        console.error("Auth init error:", err);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    };
    initAuth();

    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const standaloneMq = window.matchMedia("(display-mode: standalone)");
    const desktopMq = window.matchMedia("(min-width: 900px)");
    const updateStandalone = () =>
      setIsStandalone(standaloneMq.matches || (window.navigator as any).standalone === true);
    const updateDesktop = () => setIsDesktop(desktopMq.matches);
    updateStandalone();
    updateDesktop();

    const hash = (window.location.hash || "").replace("#", "") as TabId;
    if (SCREENS.some((s) => s.id === hash)) setActiveTab(hash);
    const onHash = () => {
      const h = (window.location.hash || "").replace("#", "") as TabId;
      if (SCREENS.some((s) => s.id === h)) setActiveTab(h);
    };
    window.addEventListener("hashchange", onHash);

    setMounted(true);
    standaloneMq.addEventListener("change", updateStandalone);
    desktopMq.addEventListener("change", updateDesktop);
    return () => {
      window.removeEventListener("hashchange", onHash);
      standaloneMq.removeEventListener("change", updateStandalone);
      desktopMq.removeEventListener("change", updateDesktop);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  // ── Auth guard ──
  if (authLoading) {
    return (
      <div style={{
        minHeight: "100dvh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f2f8f5",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 16,
            background: `linear-gradient(135deg,${P.g100},${P.g80})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 12px",
            fontSize: 22,
            fontWeight: 900,
            color: "#fff",
          }}>
            S
          </div>
          <div style={{ fontSize: 13, color: P.k30 }}>Chargement…</div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen onAuthSuccess={() => {}} />;
  }

  const goTab = (id: string) => {
    if (!SCREENS.some((s) => s.id === id)) return;
    setActiveTab(id as TabId);
    if (typeof window !== "undefined") history.replaceState(null, "", `#${id}`);
  };

  const active = SCREENS.find((s) => s.id === activeTab)!;
  const showDesktop = mounted && isDesktop && !isStandalone;

  if (showDesktop) {
    return (
      <>
        <DesktopShell activeTab={activeTab} setActiveTab={goTab} onRecharge={() => setRechargeOpen(true)}>
          <active.Screen desktop onGoTab={goTab} />
        </DesktopShell>
        <RechargeSheet open={rechargeOpen} onClose={() => setRechargeOpen(false)} />
      </>
    );
  }

  return (
    <>
      <MobileShell activeTab={activeTab} setActiveTab={goTab} standalone={isStandalone}>
        <active.Screen onGoTab={goTab} />
      </MobileShell>
      <RechargeSheet open={rechargeOpen} onClose={() => setRechargeOpen(false)} />
    </>
  );
}

function DesktopShell({
  activeTab, setActiveTab, onRecharge, children,
}: {
  activeTab: TabId;
  setActiveTab: (id: string) => void;
  onRecharge: () => void;
  children: React.ReactNode;
}) {
  const wallet = useStore((s) => s.walletBalance);
  const user = useStore((s) => s.user);
  const t = useT();
  return (
    <div style={{ minHeight: "100vh", position: "relative", fontFamily: "'DM Sans', sans-serif", display: "flex", flexDirection: "column" }}>
      <Background />
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(255,255,255,0.78)",
          backdropFilter: P.blurH,
          WebkitBackdropFilter: P.blurH,
          borderBottom: "1px solid rgba(0,0,0,0.06)",
          padding: "0 32px",
          height: 68,
          display: "flex",
          alignItems: "center",
          gap: 28,
          boxShadow: "0 2px 20px rgba(0,0,0,0.04)",
        }}
      >
        <button
          onClick={() => setActiveTab("home")}
          style={{ display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", cursor: "pointer" }}
        >
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: `linear-gradient(135deg,${P.g100},${P.g80})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: 900,
              color: "#fff",
              boxShadow: "0 4px 14px rgba(10,104,71,0.3)",
            }}
          >
            S
          </div>
          <div style={{ textAlign: "left" }}>
            <div style={{ fontSize: 16, fontWeight: 800, color: P.k90, lineHeight: 1, letterSpacing: -0.3 }}>Safar</div>
            <div style={{ fontSize: 10, color: P.k30, marginTop: 2, letterSpacing: 0.5 }}>ORAN · DZ</div>
          </div>
        </button>
        <nav style={{ display: "flex", gap: 4, flex: 1 }}>
          {SCREENS.map((s) => {
            const a = activeTab === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActiveTab(s.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  border: "none",
                  background: a ? P.g20 : "transparent",
                  color: a ? P.g100 : P.k50,
                  padding: "9px 16px",
                  borderRadius: 12,
                  cursor: "pointer",
                  fontSize: 14,
                  fontWeight: a ? 700 : 500,
                  transition: "all 0.15s",
                  fontFamily: "inherit",
                }}
              >
                {NAV_ICONS[s.id](a)}<span>{t(s.labelKey)}</span>
              </button>
            );
          })}
        </nav>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ color: P.k90, fontSize: 12, textAlign: "right", lineHeight: 1.2 }}>
            <div style={{ color: P.k30, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 }}>{t("balance")}</div>
            <div style={{ fontWeight: 800, color: P.g100, fontSize: 14 }}>{wallet.toLocaleString("fr-FR")} DA</div>
          </div>
          <button
            onClick={onRecharge}
            style={{
              background: `linear-gradient(135deg,${P.g100},${P.g80})`,
              color: "#fff",
              border: "none",
              borderRadius: 12,
              padding: "9px 16px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              boxShadow: "0 4px 14px rgba(10,104,71,0.25)",
            }}
          >
            {t("recharge")}
          </button>
          <button
            onClick={() => setActiveTab("profil")}
            style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}
          >
            <Card bg={P.g20} border={P.gBrd} style={{ width: 40, height: 40, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: P.g100 }}>
              {user.name.charAt(0)}
            </Card>
          </button>
        </div>
      </header>
      <main style={{ maxWidth: 1200, width: "100%", margin: "0 auto", padding: "28px 20px 48px", flex: 1, position: "relative", zIndex: 1 }}>
        <Card
          bg={P.w90}
          border={P.kBrd}
          style={{
            overflow: "hidden",
            borderRadius: 28,
            boxShadow: "0 12px 48px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.95)",
            height: "calc(100vh - 68px - 92px)",
            minHeight: 640,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {children}
        </Card>
        <footer style={{ textAlign: "center", fontSize: 11, color: P.k30, marginTop: 20 }}>
          Safar · Transport Oran · © 2026 — Tram, Métro, Bus & Télécabine
        </footer>
      </main>
    </div>
  );
}

function MobileShell({
  activeTab, setActiveTab, standalone, children,
}: {
  activeTab: TabId;
  setActiveTab: (id: string) => void;
  standalone: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const tabIndex = SCREENS.findIndex((s) => s.id === activeTab);
  return (
    <div
      style={{
        width: "100vw",
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "fixed",
        inset: 0,
        fontFamily: "'DM Sans', sans-serif",
        paddingTop: standalone ? "env(safe-area-inset-top)" : 0,
      }}
    >
      <Background />
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", position: "relative", zIndex: 1 }}>{children}</div>
      <nav
        role="navigation"
        aria-label="Navigation principale"
        style={{
          background: "rgba(255,255,255,0.84)",
          backdropFilter: P.blurH,
          WebkitBackdropFilter: P.blurH,
          borderTop: "1px solid rgba(0,0,0,0.05)",
          boxShadow: "0 -1px 0 rgba(0,0,0,0.04), 0 -6px 24px rgba(0,0,0,0.04)",
          padding: `6px 6px calc(${standalone ? 10 : 8}px + env(safe-area-inset-bottom))`,
          display: "flex",
          alignItems: "center",
          flexShrink: 0,
          position: "relative",
          zIndex: 100,
        }}
      >
        {/* Sliding pill indicator */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: 6,
            left: `calc(6px + ${tabIndex} * (100% - 12px) / 5)`,
            width: "calc((100% - 12px) / 5)",
            height: 50,
            borderRadius: 14,
            background: P.g20,
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 10px rgba(10,104,71,0.10)`,
            transition: "left 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)",
            pointerEvents: "none",
            zIndex: 0,
          }}
        />
        {SCREENS.map((s) => {
          const a = activeTab === s.id;
          return (
            <button
              key={s.id}
              onClick={() => setActiveTab(s.id)}
              aria-current={a ? "page" : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 3,
                border: "none",
                background: "transparent",
                padding: "7px 8px",
                borderRadius: 14,
                cursor: "pointer",
                fontFamily: "inherit",
                flex: 1,
                minWidth: 0,
                position: "relative",
                zIndex: 1,
              }}
            >
              {NAV_ICONS[s.id](a)}
              <span style={{ fontSize: 10, fontWeight: a ? 700 : 500, color: a ? P.g100 : "rgba(0,0,0,0.30)", transition: "color 0.2s" }}>
                {t(s.labelKey)}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

