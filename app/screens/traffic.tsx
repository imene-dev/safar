"use client";

import { useEffect, useMemo, useState } from "react";
import StatusBar from "../components/status-bar";
import { Card } from "../components/card";
import { useToast } from "../components/toast";
import { actions, useStore } from "../lib/store";
import { useT } from "../lib/i18n";
import { P } from "../data/transit";

type Alert = { id: string; line: string; nameEn: string; level: "high" | "warn" | "low" | "info"; msg: string; msgAr: string; time: string; icon: string };

const ALERTS: Alert[] = [
  { id: "t1", line: "Tram L1", nameEn: "Es-Sénia → Bouhenni", level: "warn", msg: "Retard de 6 min entre Es-Sénia et USTO — travaux voirie.", msgAr: "تأخير ٦ دقائق بين السانيا والجامعة", time: "6 min", icon: "🚃" },
  { id: "t2", line: "Bus 34", nameEn: "Aéroport → Centre Ville", level: "high", msg: "Service interrompu arrêt Hai El Djorf — incident technique.", msgAr: "توقف الخدمة — حادث تقني", time: "35 min", icon: "🚌" },
  { id: "t3", line: "Métro L1", nameEn: "Caroubier → Centre", level: "low", msg: "Service normal. Fréquence 8 min.", msgAr: "الخدمة طبيعية — كل ٨ دقائق", time: "", icon: "🚇" },
  { id: "t4", line: "Télé", nameEn: "Murdjadjo → Panorama", level: "info", msg: "Maintenance dimanche 20/04 de 8h à 12h. Arrêt préventif.", msgAr: "صيانة الأحد ٢٠/٠٤ من ٨ص إلى ١٢م", time: "", icon: "🚡" },
];

// All levels → green or gray only (no red/orange/blue in minimal palette)
const LV: Record<Alert["level"], { c: string; bg: string; brd: string }> = {
  high: { c: P.k70, bg: P.k08, brd: "1px solid rgba(0,0,0,0.10)" },
  warn: { c: P.g100, bg: P.g10, brd: P.gBrd },
  low: { c: P.g80, bg: P.g10, brd: P.gBrdL },
  info: { c: P.k50, bg: P.k04, brd: P.kBrdL },
};

export default function TrafficScreen({ desktop = false }: { desktop?: boolean }) {
  const [filter, setFilter] = useState<"all" | Alert["level"]>("all");
  const [refreshedAt, setRefreshedAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const alertsRead = useStore((s) => s.alertsRead);
  const t = useT();
  const toast = useToast();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const lvlLabel: Record<Alert["level"], string> = { high: t("critical"), warn: t("warning"), low: t("normal"), info: t("announcement") };

  const filtered = useMemo(() => (filter === "all" ? ALERTS : ALERTS.filter((a) => a.level === filter)), [filter]);
  const counts = useMemo(() => ({
    all: ALERTS.length,
    high: ALERTS.filter((a) => a.level === "high").length,
    warn: ALERTS.filter((a) => a.level === "warn").length,
    low: ALERTS.filter((a) => a.level === "low").length,
    info: ALERTS.filter((a) => a.level === "info").length,
  }), []);

  const refresh = () => {
    setRefreshedAt(Date.now());
    setNow(Date.now());
    toast(t("refreshed"), "info");
  };

  const ago = Math.max(0, Math.floor((now - refreshedAt) / 60000));
  const agoLabel = ago === 0 ? t("updated") : `${ago} min`;

  const stats: Array<[typeof filter, string, number, string]> = [
    ["all", t("all"), counts.all, P.k70],
    ["high", t("critical"), counts.high, P.k70],
    ["warn", t("warning"), counts.warn, P.g100],
    ["low", t("ok"), counts.low, P.g80],
  ];

  return (
    <div className="screen-enter" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {!desktop && <StatusBar />}
      <div style={{ padding: "12px 20px 14px", flexShrink: 0, position: "relative", zIndex: 5 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 14 }}>
          <h2 style={{ color: P.k90, fontSize: 26, fontWeight: 800, margin: 0, letterSpacing: -0.5 }}>{t("trafficInfo")}</h2>
          <button onClick={refresh} style={{ background: "transparent", border: "none", fontSize: 12, color: P.g100, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>↻ {agoLabel}</button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {stats.map(([key, label, count, color]) => {
            const active = filter === key;
            return (
              <button key={key} onClick={() => setFilter(key)} style={{ flex: 1, background: "transparent", border: "none", padding: 0, cursor: "pointer" }}>
                <Card bg={active ? P.w90 : P.w80} border={active ? P.gBrd : P.kBrd} style={{ padding: "10px 8px", textAlign: "center", boxShadow: active ? `0 4px 16px ${P.g10}` : "0 4px 20px rgba(0,0,0,0.05)" }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color, letterSpacing: -0.5 }}>{count}</div>
                  <div style={{ fontSize: 9, color: P.k30, marginTop: 2 }}>{label}</div>
                </Card>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px", WebkitOverflowScrolling: "touch", position: "relative", zIndex: 1 }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 20px", color: P.k50, fontSize: 13 }}>—</div>
        ) : filtered.map((a) => {
          const lv = LV[a.level];
          const read = alertsRead.includes(a.id);
          return (
            <Card key={a.id} bg={lv.bg} border={lv.brd} style={{ marginBottom: 10, padding: "13px 15px", borderLeft: `3px solid ${lv.c}`, opacity: read ? 0.65 : 1 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 20 }}>{a.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: P.k90 }}>{a.line}</div>
                    <div style={{ fontSize: 11, color: P.k30 }}>{a.nameEn}</div>
                  </div>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: lv.c, background: `${lv.c}12`, padding: "3px 10px", borderRadius: 20, flexShrink: 0, marginLeft: 8 }}>{lvlLabel[a.level]}</span>
              </div>
              <div style={{ fontSize: 12, color: P.k50, lineHeight: 1.55, marginBottom: 6 }}>{a.msg}</div>
              <div style={{ fontSize: 12, color: P.k30, textAlign: "right", direction: "rtl", borderTop: "1px solid rgba(0,0,0,0.06)", paddingTop: 6, lineHeight: 1.55 }}>{a.msgAr}</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
                {a.time ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: lv.c }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: lv.c }}>{t("resume")}: +{a.time}</span>
                  </div>
                ) : <div />}
                {!read && (
                  <button onClick={() => { actions.markAlertRead(a.id); toast(t("markRead")); }} style={{ background: "transparent", border: "none", fontSize: 11, color: lv.c, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>✓ {t("markRead")}</button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
