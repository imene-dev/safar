"use client";

import { useEffect, useMemo, useState } from "react";
import StatusBar from "../components/status-bar";
import { Card } from "../components/card";
import RechargeSheet from "../components/recharge-sheet";
import { useStore } from "../lib/store";
import { useT } from "../lib/i18n";
import { useToast } from "../components/toast";
import { P } from "../data/transit";

type Schedule = { station: string; offsetSec: number; places: number; status: "en cours" | "à l'heure" | "retard" };

const SCHEDULES: Record<string, Schedule[]> = {
  Tram: [
    { station: "Es-Sénia", offsetSec: 120, places: 24, status: "en cours" },
    { station: "USTO", offsetSec: 300, places: 38, status: "à l'heure" },
    { station: "Hai Sabah", offsetSec: 540, places: 12, status: "retard" },
    { station: "Bouamama", offsetSec: 780, places: 45, status: "à l'heure" },
    { station: "Bouhenni", offsetSec: 1080, places: 50, status: "à l'heure" },
  ],
  Métro: [
    { station: "Caroubier", offsetSec: 180, places: 60, status: "à l'heure" },
    { station: "Hai El Badr", offsetSec: 420, places: 22, status: "en cours" },
    { station: "Centre", offsetSec: 720, places: 44, status: "à l'heure" },
  ],
  Bus: [
    { station: "Ligne 34 — Aéroport", offsetSec: 240, places: 8, status: "retard" },
    { station: "Ligne 23 — Centre", offsetSec: 600, places: 30, status: "à l'heure" },
    { station: "Ligne 07 — USTO", offsetSec: 900, places: 45, status: "à l'heure" },
  ],
  Télé: [
    { station: "Station Murdjadjo", offsetSec: 900, places: 6, status: "à l'heure" },
    { station: "Station Panorama", offsetSec: 1800, places: 4, status: "en cours" },
  ],
};

// All transport types → shades of green/gray only
const TC: Record<string, string> = { Tram: P.g100, Métro: P.k70, Bus: P.k50, Télé: P.g80 };
const TG: Record<string, string> = { Tram: P.g20, Métro: P.k15, Bus: P.k08, Télé: P.g10 };
const TB: Record<string, string> = { Tram: P.gBrd, Métro: P.kBrd, Bus: P.kBrdL, Télé: P.gBrdL };
const ST: Record<string, { c: string; bg: string }> = {
  "en cours": { c: P.g100, bg: P.g10 },
  "à l'heure": { c: P.k50, bg: P.k04 },
  "retard": { c: P.k70, bg: P.k08 },
};

export default function HoraireScreen({ desktop = false }: { desktop?: boolean }) {
  const [activeType, setActiveType] = useState("Tram");
  const [baselineMs, setBaselineMs] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [rechargeOpen, setRechargeOpen] = useState(false);

  const wallet = useStore((s) => s.walletBalance);
  const tickets = useStore((s) => s.tickets);
  const t = useT();
  const toast = useToast();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const types = [
    { label: "Tram", icon: "🚃" },
    { label: "Métro", icon: "🚇" },
    { label: "Bus", icon: "🚌" },
    { label: "Télé", icon: "🚡" },
  ];

  const activeColor = TC[activeType] || P.g100;

  const items = useMemo(() => {
    const list = SCHEDULES[activeType] || [];
    return list.map((s) => {
      const arrivalMs = baselineMs + s.offsetSec * 1000;
      let remain = Math.max(0, Math.floor((arrivalMs - now) / 1000));
      if (arrivalMs < now) remain = ((s.offsetSec + 720) - Math.floor((now - baselineMs) / 1000) + 720) % 720;
      const min = Math.floor(remain / 60);
      const sec = remain % 60;
      const hh = String(new Date(arrivalMs).getHours()).padStart(2, "0");
      const mm = String(new Date(arrivalMs).getMinutes()).padStart(2, "0");
      const nextArriveMs = arrivalMs + 12 * 60 * 1000;
      const nhh = String(new Date(nextArriveMs).getHours()).padStart(2, "0");
      const nmm = String(new Date(nextArriveMs).getMinutes()).padStart(2, "0");
      return { ...s, remain, remainLabel: `${min}m ${String(sec).padStart(2, "0")}s`, arriveLabel: `${hh}:${mm}`, nextLabel: `${nhh}:${nmm}` };
    });
  }, [activeType, baselineMs, now]);

  const refresh = () => {
    setBaselineMs(Date.now());
    setNow(Date.now());
    toast(t("refreshed"), "info");
  };

  return (
    <div className="screen-enter" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {!desktop && <StatusBar />}
      <div style={{ padding: "12px 20px 0", flexShrink: 0, position: "relative", zIndex: 5 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ color: P.k90, fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: -0.5 }}>{t("horaire")}</h2>
          <button onClick={refresh} style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}>
            <Card bg={P.w90} border={P.kBrd} style={{ padding: "6px 12px", display: "flex", alignItems: "center", gap: 6 }}>
              <div className="live-dot" style={{ width: 7, height: 7, borderRadius: "50%", background: P.g100, flexShrink: 0 }} />
              <span style={{ color: P.k90, fontSize: 12, fontWeight: 600 }}>En direct</span>
            </Card>
          </button>
        </div>
        <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 0 }}>
          {types.map((x) => {
            const a = activeType === x.label;
            return (
              <button key={x.label} onClick={() => setActiveType(x.label)} style={{
                padding: "9px 14px",
                borderRadius: "14px 14px 0 0",
                border: "none",
                background: a ? P.w90 : "rgba(255,255,255,0.35)",
                backdropFilter: P.blurS,
                WebkitBackdropFilter: P.blurS,
                color: a ? TC[x.label] : P.k30,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 5,
                whiteSpace: "nowrap",
                flexShrink: 0,
                fontFamily: "inherit",
                borderTop: `2.5px solid ${a ? TC[x.label] : "transparent"}`,
                transition: "all 0.2s",
              }}>
                <span>{x.icon}</span>{x.label}
              </button>
            );
          })}
        </div>
        <div style={{ height: 1, background: "rgba(0,0,0,0.06)" }} />
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: 16, WebkitOverflowScrolling: "touch", position: "relative", zIndex: 1 }}>
        <Card bg={P.w90} border={TB[activeType]} style={{ padding: "16px 18px", marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center", boxShadow: `0 6px 24px ${TG[activeType]}` }}>
          <div>
            <div style={{ fontSize: 10, color: P.k30, letterSpacing: 1.5, marginBottom: 5, textTransform: "uppercase", fontWeight: 500 }}>{t("wallet")}</div>
            <div style={{ fontSize: 26, fontWeight: 800, color: P.k90, letterSpacing: -0.5 }}>{wallet.toLocaleString("fr-FR")} <span style={{ fontSize: 14, fontWeight: 400, color: P.k50 }}>DA</span></div>
            <div style={{ fontSize: 11, color: P.k30, marginTop: 3 }}>{tickets.length} {t("active")}</div>
          </div>
          <button onClick={() => setRechargeOpen(true)} style={{ background: P.g10, border: P.gBrd, borderRadius: 12, padding: "9px 16px", color: P.g100, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
            {t("recharge")}
          </button>
        </Card>

        <div style={{ fontSize: 11, color: P.k30, fontWeight: 600, letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>Prochains passages</div>
        {items.map((item, i) => {
          const progress = Math.min(100, Math.max(2, (1 - item.remain / 720) * 100));
          return (
            <Card key={i} bg={P.w80} border={P.kBrd} style={{ marginBottom: 8, overflow: "hidden", position: "relative" }}>
              <div style={{ padding: "13px 16px 10px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: P.k90, marginBottom: 5 }}>{item.station}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 10, fontWeight: 600, color: ST[item.status].c, background: ST[item.status].bg, padding: "3px 10px", borderRadius: 20 }}>{item.status}</span>
                    <span style={{ fontSize: 11, color: P.k30 }}>{item.places} places</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: activeColor, letterSpacing: -1, fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{item.remainLabel}</div>
                  <div style={{ fontSize: 10, color: P.k30, marginTop: 3 }}>suiv. {item.nextLabel}</div>
                </div>
              </div>
              {/* Progress bar */}
              <div style={{ height: 3, background: "rgba(0,0,0,0.04)" }}>
                <div style={{ height: "100%", width: `${progress}%`, background: `linear-gradient(90deg, ${activeColor}50, ${activeColor})`, transition: "width 1s linear" }} />
              </div>
            </Card>
          );
        })}
      </div>

      <RechargeSheet open={rechargeOpen} onClose={() => setRechargeOpen(false)} />
    </div>
  );
}
