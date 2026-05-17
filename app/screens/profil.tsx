"use client";

import { useState } from "react";
import StatusBar from "../components/status-bar";
import Sheet from "../components/sheet";
import { Card } from "../components/card";
import QR from "../components/qr";
import { useToast } from "../components/toast";
import { getSupabaseClient } from "../lib/supabase";
import { actions, useStore, type Ticket } from "../lib/store";
import { useT, useLang } from "../lib/i18n";
import { P } from "../data/transit";

type MenuItem = { key: string; icon: string };

export default function ProfilScreen({ desktop = false, onGoTab }: { desktop?: boolean; onGoTab?: (id: string) => void }) {
  const [openSheet, setOpenSheet] = useState<null | "tickets" | "trips" | "notif" | "lang" | "pay" | "help" | "logout">(null);
  const [ticketView, setTicketView] = useState<Ticket | null>(null);

  const user = useStore((s) => s.user);
  const tickets = useStore((s) => s.tickets);
  const lang = useLang();
  const t = useT();
  const toast = useToast();

  const totalSpent = tickets.reduce((acc, x) => acc + x.price, 0);
  const stats = [
    { label: t("trips"), value: String(tickets.length + 142) },
    { label: t("spent"), value: (7200 + totalSpent).toLocaleString("fr-FR") },
    { label: t("co2"), value: "18kg" },
  ];

  const menu: MenuItem[] = [
    { key: "tickets", icon: "🎫" },
    { key: "trips", icon: "📍" },
    { key: "notif", icon: "🔔" },
    { key: "lang", icon: "🌐" },
    { key: "pay", icon: "💳" },
    { key: "help", icon: "❓" },
  ];

  const labelFor = (k: string) => {
    switch (k) {
      case "tickets": return t("myTickets");
      case "trips": return t("myTrips");
      case "notif": return t("notifications");
      case "lang": return t("language");
      case "pay": return t("payments");
      case "help": return t("help");
      default: return "";
    }
  };
  const subFor = (k: string) => {
    switch (k) {
      case "tickets": return tickets.length === 0 ? t("noTickets") : `${tickets.length} ${t("active")}`;
      case "trips": return "Historique complet";
      case "notif": return "Alertes & horaires";
      case "lang": return lang === "fr" ? "Français · العربية" : "العربية · Français";
      case "pay": return "BaridiMob, CCP, Visa";
      case "help": return "FAQ · Contact";
      default: return "";
    }
  };

  const doLogout = async () => {
    const sb = getSupabaseClient();
    if (sb) {
      try { await sb.auth.signOut(); } catch {}
    }
    actions.logout();
    setOpenSheet(null);
    toast(t("loggedOut"), "info");
    onGoTab?.("home");
  };

  return (
    <div className="screen-enter" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {!desktop && <StatusBar />}
      <div style={{ padding: "12px 20px 20px", flexShrink: 0, position: "relative", zIndex: 5 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div style={{ flexShrink: 0, position: "relative" }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: 20,
              background: `linear-gradient(135deg,${P.g100},${P.g80})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 28,
              fontWeight: 800,
              color: "#fff",
              boxShadow: `0 8px 24px rgba(10,104,71,0.30), 0 0 0 3px rgba(10,104,71,0.12), 0 0 0 6px rgba(10,104,71,0.06)`,
            }}>
              {user.name.charAt(0).toUpperCase()}
            </div>
            {user.premium && (
              <div style={{ position: "absolute", bottom: -4, right: -4, width: 20, height: 20, borderRadius: "50%", background: `linear-gradient(135deg,${P.g100},${P.g80})`, border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9 }}>✦</div>
            )}
          </div>
          <div>
            <div style={{ fontSize: 21, fontWeight: 800, color: P.k90, letterSpacing: -0.5 }}>{user.name}</div>
            <div style={{ fontSize: 12, color: P.k30, marginTop: 1 }}>{user.email}</div>
            {user.premium && (
              <span style={{ display: "inline-block", background: `linear-gradient(135deg,${P.g100},${P.g80})`, borderRadius: 20, padding: "3px 10px", fontSize: 9, fontWeight: 700, color: "#fff", marginTop: 5, letterSpacing: 0.5 }}>✦ PREMIUM</span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {stats.map((s, i) => (
            <Card key={s.label} bg={P.w80} border={P.kBrd} className={`stagger-${i + 1}`} style={{ flex: 1, padding: "12px 8px", textAlign: "center" }}>
              <div style={{ fontSize: 19, fontWeight: 800, color: P.k90, letterSpacing: -0.8, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 9, color: P.k30, marginTop: 4, fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.3 }}>{s.label}</div>
            </Card>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px", WebkitOverflowScrolling: "touch", position: "relative", zIndex: 1 }}>
        <Card bg={P.w90} border={P.kBrd} style={{ overflow: "hidden" }}>
          {menu.map((item, i) => (
            <button key={item.key} onClick={() => setOpenSheet(item.key as any)} className={`stagger-${i + 1}`} style={{ width: "100%", textAlign: "left", padding: "13px 16px", display: "flex", alignItems: "center", gap: 12, borderBottom: i < menu.length - 1 ? "1px solid rgba(0,0,0,0.05)" : "none", cursor: "pointer", border: "none", background: "transparent", fontFamily: "inherit" }}>
              <div style={{ width: 40, height: 40, borderRadius: 13, background: i % 2 === 0 ? P.g10 : P.k08, border: i % 2 === 0 ? P.gBrdL : P.kBrdL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, flexShrink: 0 }}>{item.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: P.k90 }}>{labelFor(item.key)}</div>
                <div style={{ fontSize: 11, color: P.k30, marginTop: 1 }}>{subFor(item.key)}</div>
              </div>
              <svg width="7" height="12" viewBox="0 0 7 12" fill="none"><path d="M1 1l5 5-5 5" stroke={P.k30} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          ))}
        </Card>
        <button onClick={() => setOpenSheet("logout")} style={{ width: "100%", marginTop: 14, padding: "14px", background: "rgba(255,255,255,0.72)", backdropFilter: P.blur, WebkitBackdropFilter: P.blur, borderRadius: 16, border: "1px solid rgba(0,0,0,0.07)", color: "#C0392B", fontFamily: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer", boxShadow: "0 2px 12px rgba(0,0,0,0.04)" }}>
          {t("logout")}
        </button>
      </div>

      <Sheet open={openSheet === "tickets"} onClose={() => setOpenSheet(null)} title={t("myTickets")}>
        {tickets.length === 0 ? (
          <div style={{ textAlign: "center", padding: "30px 20px" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎫</div>
            <div style={{ fontSize: 13, color: P.k50, marginBottom: 16 }}>{t("noTickets")}</div>
            <button onClick={() => { setOpenSheet(null); onGoTab?.("achats"); }} style={{ padding: "12px 24px", background: `linear-gradient(135deg,${P.g100},${P.g80})`, border: "none", borderRadius: 12, color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 8px 20px rgba(10,104,71,0.25)" }}>{t("achats")} →</button>
          </div>
        ) : tickets.map((x) => {
          const expired = x.expiresAt < Date.now();
          return (
            <Card key={x.id} bg={expired ? P.k04 : P.w90} border={expired ? P.kBrdL : P.gBrdL} style={{ padding: "13px 15px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: expired ? P.k08 : P.g10, border: expired ? P.kBrdL : P.gBrdL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>🎫</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: P.k90 }}>{x.label}</div>
                <div style={{ fontSize: 10, color: P.k30, marginTop: 2 }}>{x.price} DA · {new Date(x.purchasedAt).toLocaleDateString("fr-FR")}</div>
                {expired && <div style={{ fontSize: 10, color: P.k70, fontWeight: 700, marginTop: 2 }}>EXPIRÉ</div>}
              </div>
              <button onClick={() => setTicketView(x)} disabled={expired} style={{ background: expired ? P.k08 : `linear-gradient(135deg,${P.g100},${P.g80})`, color: expired ? P.k30 : "#fff", border: "none", borderRadius: 10, padding: "8px 12px", fontSize: 12, fontWeight: 700, cursor: expired ? "not-allowed" : "pointer", fontFamily: "inherit" }}>QR</button>
              <button onClick={() => actions.removeTicket(x.id)} style={{ background: "transparent", border: "none", color: P.k50, fontSize: 18, cursor: "pointer", padding: "4px 6px" }} aria-label="Delete">×</button>
            </Card>
          );
        })}
      </Sheet>

      <Sheet open={!!ticketView} onClose={() => setTicketView(null)} title={ticketView?.label}>
        {ticketView && (
          <div style={{ textAlign: "center" }}>
            <Card bg={P.w90} border={P.gBrd} style={{ display: "inline-block", padding: 14, borderRadius: 18, boxShadow: `0 8px 32px ${P.g10}` }}>
              <div style={{ background: "#fff", padding: 10, borderRadius: 12 }}>
                <QR value={ticketView.code} size={200} />
              </div>
            </Card>
            <div style={{ fontSize: 13, color: P.k50, marginTop: 14 }}>{t("ticketCode")}</div>
            <div style={{ fontSize: 15, fontFamily: "monospace", color: P.g100, fontWeight: 700, marginTop: 4 }}>{ticketView.code}</div>
            <div style={{ fontSize: 11, color: P.k30, marginTop: 12 }}>{t("expiresOn")}: {new Date(ticketView.expiresAt).toLocaleString("fr-FR")}</div>
          </div>
        )}
      </Sheet>

      <Sheet open={openSheet === "trips"} onClose={() => setOpenSheet(null)} title={t("myTrips")}>
        {tickets.length === 0 ? (
          <div style={{ fontSize: 13, color: P.k50, textAlign: "center", padding: 20 }}>—</div>
        ) : tickets.map((x) => (
          <div key={x.id} style={{ padding: "12px 4px", borderBottom: "1px solid rgba(0,0,0,0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: P.k90 }}>{x.label}</div>
              <div style={{ fontSize: 11, color: P.k30 }}>{new Date(x.purchasedAt).toLocaleString("fr-FR")}</div>
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: P.g100 }}>{x.price} DA</div>
          </div>
        ))}
      </Sheet>

      <Sheet open={openSheet === "notif"} onClose={() => setOpenSheet(null)} title={t("notifications")}>
        <NotifToggles />
      </Sheet>

      <Sheet open={openSheet === "lang"} onClose={() => setOpenSheet(null)} title={t("language")}>
        {([["fr", "Français"], ["ar", "العربية"]] as const).map(([code, label]) => (
          <button key={code} onClick={() => { actions.setLanguage(code); toast(t("languageChanged")); setOpenSheet(null); }} style={{ width: "100%", textAlign: "left", padding: "14px 16px", background: lang === code ? P.g20 : P.w80, border: lang === code ? P.gBrd : P.kBrd, borderRadius: 12, marginBottom: 8, fontSize: 14, fontWeight: 700, color: lang === code ? P.g100 : P.k90, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: "inherit" }}>
            <span>{label}</span>
            {lang === code && <span style={{ color: P.g100 }}>✓</span>}
          </button>
        ))}
      </Sheet>

      <Sheet open={openSheet === "pay"} onClose={() => setOpenSheet(null)} title={t("payments")}>
        {[
          { label: "BaridiMob", sub: "Algérie Poste · CCP", icon: "📱" },
          { label: "CCP Direct", sub: "Compte CCP enregistré", icon: "🏦" },
          { label: "Carte CIB", sub: "•••• 4521", icon: "💳" },
        ].map((m) => (
          <div key={m.label} style={{ padding: "13px 4px", borderBottom: "1px solid rgba(0,0,0,0.05)", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: P.g10, border: P.gBrdL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>{m.icon}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: P.k90 }}>{m.label}</div>
              <div style={{ fontSize: 11, color: P.k30 }}>{m.sub}</div>
            </div>
            <span style={{ fontSize: 11, color: P.g100, fontWeight: 700 }}>✓ Actif</span>
          </div>
        ))}
      </Sheet>

      <Sheet open={openSheet === "help"} onClose={() => setOpenSheet(null)} title={t("help")}>
        <div style={{ fontSize: 13, color: P.k90, lineHeight: 1.6, marginBottom: 14 }}>
          <b>FAQ</b>
          <ul style={{ paddingInlineStart: 18, margin: "6px 0 12px" }}>
            <li>Comment acheter un ticket ?</li>
            <li>Modes de paiement acceptés ?</li>
            <li>Que faire en cas de retard ?</li>
          </ul>
          <b>Contact</b>
          <div style={{ fontSize: 12, color: P.k50, marginTop: 4 }}>support@safar.dz · +213 41 00 00 00</div>
        </div>
      </Sheet>

      <Sheet open={openSheet === "logout"} onClose={() => setOpenSheet(null)} title={t("confirmLogout")}>
        <div style={{ fontSize: 13, color: P.k50, marginBottom: 18 }}>Vos tickets et préférences locales seront effacés.</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setOpenSheet(null)} style={{ flex: 1, padding: "13px", background: P.k04, border: P.kBrd, borderRadius: 12, fontSize: 14, fontWeight: 700, color: P.k50, cursor: "pointer", fontFamily: "inherit" }}>{t("cancel")}</button>
          <button onClick={doLogout} style={{ flex: 1, padding: "13px", background: P.k70, border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}>{t("logout")}</button>
        </div>
      </Sheet>
    </div>
  );
}

function NotifToggles() {
  const [alerts, setAlerts] = useState(true);
  const [hors, setHors] = useState(true);
  const [promo, setPromo] = useState(false);
  const rows = [
    { label: "Alertes trafic", value: alerts, set: setAlerts },
    { label: "Rappels horaires", value: hors, set: setHors },
    { label: "Offres & promotions", value: promo, set: setPromo },
  ];
  return (
    <>
      {rows.map((r) => (
        <div key={r.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 4px", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
          <span style={{ fontSize: 13, color: P.k90, fontWeight: 600 }}>{r.label}</span>
          <button onClick={() => r.set(!r.value)} aria-pressed={r.value} style={{ width: 46, height: 26, borderRadius: 999, background: r.value ? P.g100 : "rgba(0,0,0,0.15)", border: "none", cursor: "pointer", position: "relative", transition: "background 0.2s" }}>
            <div style={{ position: "absolute", top: 3, left: r.value ? 23 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
          </button>
        </div>
      ))}
    </>
  );
}
