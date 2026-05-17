"use client";

import { useState } from "react";
import StatusBar from "../components/status-bar";
import Sheet from "../components/sheet";
import { Card } from "../components/card";
import QR from "../components/qr";
import { useToast } from "../components/toast";
import { actions, useStore, type Ticket } from "../lib/store";
import { useT } from "../lib/i18n";
import { P } from "../data/transit";

type TicketDef = { id: string; label: string; desc: string; price: number; popular?: boolean; validDays: number };

const TICKETS: TicketDef[] = [
  { id: "single", label: "Ticket Unique", desc: "1 trajet · Tous modes", price: 50, validDays: 1 },
  { id: "day", label: "Ticket Journée", desc: "Voyages illimités 24h", price: 100, popular: true, validDays: 1 },
  { id: "10x", label: "Carnet 10 voyages", desc: "Valable 30 jours", price: 450, validDays: 30 },
  { id: "month", label: "Abonnement Mensuel", desc: "Voyages illimités", price: 2500, validDays: 30 },
];

const METHODS = [
  { id: "baridimob", label: "BaridiMob", icon: "📱", desc: "Algérie Poste · CCP" },
  { id: "ccp", label: "CCP Direct", icon: "🏦", desc: "Virement compte CCP" },
  { id: "visa", label: "Carte Visa / CIB", icon: "💳", desc: "Paiement par carte bancaire" },
];

function genCode() {
  return `SAFAR-${Math.random().toString(36).slice(2, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
}

export default function AchatsScreen({ desktop = false, onGoTab }: { desktop?: boolean; onGoTab?: (id: string) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Ticket | null>(null);

  const wallet = useStore((s) => s.walletBalance);
  const t = useT();
  const toast = useToast();

  const canBuy = !!(selected && payMethod);
  const selDef = TICKETS.find((x) => x.id === selected);

  const confirm = () => {
    if (!selDef || !payMethod) return;
    if (payMethod === "ccp" || payMethod === "baridimob") {
      if (wallet < selDef.price) { toast(t("insufficient"), "error"); return; }
      actions.deduct(selDef.price);
    }
    const ticket: Ticket = {
      id: `t_${Date.now()}`,
      label: selDef.label,
      price: selDef.price,
      purchasedAt: Date.now(),
      expiresAt: Date.now() + selDef.validDays * 86400000,
      method: METHODS.find((m) => m.id === payMethod)!.label,
      code: genCode(),
    };
    actions.addTicket(ticket);
    setSelected(null);
    setPayMethod(null);
    setReceipt(ticket);
    toast(t("purchased"));
  };

  return (
    <div className="screen-enter" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {!desktop && <StatusBar />}
      <div style={{ padding: "12px 20px 14px", flexShrink: 0, position: "relative", zIndex: 5 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h2 style={{ color: P.k90, fontSize: 26, fontWeight: 800, margin: "0 0 4px", letterSpacing: -0.5 }}>{t("achats")}</h2>
            <p style={{ color: P.k30, fontSize: 13, margin: 0 }}>{t("chooseTicket")}</p>
          </div>
          <Card bg={P.w90} border={P.kBrd} style={{ padding: "8px 12px", textAlign: "right" }}>
            <div style={{ fontSize: 9, color: P.k30, letterSpacing: 0.5, textTransform: "uppercase", fontWeight: 500 }}>{t("balance")}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: P.g100, letterSpacing: -0.3 }}>{wallet.toLocaleString("fr-FR")} <span style={{ fontSize: 11, fontWeight: 500, color: P.k50 }}>DA</span></div>
          </Card>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 16px", WebkitOverflowScrolling: "touch", position: "relative", zIndex: 1 }}>
        <div style={{ fontSize: 11, color: P.k30, fontWeight: 600, letterSpacing: 0.5, marginBottom: 8, textTransform: "uppercase" }}>{t("ticketTypes")}</div>
        {TICKETS.map((x, i) => {
          const sel = selected === x.id;
          return (
            <button key={x.id} onClick={() => setSelected(x.id)} className={`stagger-${i + 1}`} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, marginBottom: 8, cursor: "pointer", display: "block" }}>
              <Card bg={sel ? P.w90 : P.w60} border={sel ? P.gBrd : P.kBrd} style={{ padding: 0, overflow: "hidden", transition: "all 0.22s", boxShadow: sel ? `0 6px 28px ${P.g10}` : "0 2px 8px rgba(0,0,0,0.03)" }}>
                <div style={{ display: "flex", alignItems: "stretch" }}>
                  {/* Left accent stripe */}
                  <div style={{ width: 4, flexShrink: 0, background: sel ? `linear-gradient(to bottom,${P.g100},${P.g80})` : "rgba(0,0,0,0.06)", transition: "background 0.22s" }} />
                  <div style={{ flex: 1, padding: "13px 15px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${sel ? P.g100 : "rgba(0,0,0,0.15)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "border-color 0.2s", background: sel ? P.g20 : "transparent" }}>
                        {sel && <div style={{ width: 9, height: 9, borderRadius: "50%", background: P.g100 }} />}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 14, fontWeight: 700, color: P.k90 }}>{x.label}</span>
                          {x.popular && <span style={{ fontSize: 8, background: `linear-gradient(135deg,${P.g100},${P.g80})`, color: "#fff", borderRadius: 20, padding: "2px 7px", fontWeight: 700, letterSpacing: 0.3 }}>{t("popular")}</span>}
                        </div>
                        <div style={{ fontSize: 11, color: P.k30, marginTop: 2 }}>{x.desc}</div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0, marginLeft: 10 }}>
                      <div style={{ fontSize: 16, fontWeight: 800, color: sel ? P.g100 : P.k50, letterSpacing: -0.3, transition: "color 0.2s" }}>{x.price}</div>
                      <div style={{ fontSize: 9, color: P.k30, fontWeight: 500 }}>DA</div>
                    </div>
                  </div>
                </div>
              </Card>
            </button>
          );
        })}

        <div style={{ fontSize: 11, color: P.k30, fontWeight: 600, letterSpacing: 0.5, margin: "14px 0 8px", textTransform: "uppercase" }}>{t("paymentMethod")}</div>
        {METHODS.map((m) => {
          const sel = payMethod === m.id;
          return (
            <button key={m.id} onClick={() => setPayMethod(m.id)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, marginBottom: 8, cursor: "pointer" }}>
              <Card bg={sel ? P.w90 : P.w60} border={sel ? P.gBrd : P.kBrd} style={{ padding: "12px 15px", display: "flex", alignItems: "center", gap: 12, transition: "all 0.22s", boxShadow: sel ? `0 6px 24px ${P.g10}` : "0 2px 8px rgba(0,0,0,0.03)" }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: sel ? P.g20 : P.k08, border: sel ? P.gBrd : P.kBrd, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0, transition: "background 0.2s" }}>{m.icon}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: P.k90 }}>{m.label}</div>
                  <div style={{ fontSize: 11, color: P.k30, marginTop: 2 }}>{m.desc}</div>
                </div>
                <div style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${sel ? P.g100 : "rgba(0,0,0,0.15)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, background: sel ? P.g20 : "transparent", transition: "all 0.2s" }}>
                  {sel && <div style={{ width: 10, height: 10, borderRadius: "50%", background: P.g100 }} />}
                </div>
              </Card>
            </button>
          );
        })}

        <button onClick={confirm} disabled={!canBuy} style={{
          width: "100%",
          padding: "17px",
          marginTop: 8,
          background: canBuy ? `linear-gradient(135deg,${P.g100} 0%,${P.g80} 100%)` : P.k04,
          border: canBuy ? "none" : P.kBrd,
          borderRadius: 18,
          color: canBuy ? "#fff" : P.k30,
          fontSize: 15,
          fontWeight: 700,
          cursor: canBuy ? "pointer" : "not-allowed",
          fontFamily: "inherit",
          transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
          boxShadow: canBuy ? `0 10px 32px rgba(10,104,71,0.32), 0 2px 8px rgba(10,104,71,0.14), inset 0 1px 0 rgba(255,255,255,0.15)` : "none",
          letterSpacing: canBuy ? -0.2 : 0,
        }}>
          {canBuy ? `${t("confirmPurchase")} — ${selDef?.price} DA  →` : t("selectTicketAndPay")}
        </button>
        <p style={{ textAlign: "center", fontSize: 10, color: P.k30, marginTop: 10 }}>🔒 {t("securePay")}</p>
      </div>

      <Sheet open={!!receipt} onClose={() => setReceipt(null)} title="✓ Ticket confirmé">
        {receipt && (
          <>
            <Card bg={P.w90} border={P.gBrd} style={{ padding: 20, textAlign: "center", marginBottom: 14, boxShadow: `0 8px 32px ${P.g10}` }}>
              <div style={{ display: "inline-block", background: "#fff", padding: 12, borderRadius: 14, boxShadow: "0 2px 8px rgba(0,0,0,0.06)" }}>
                <QR value={receipt.code} size={180} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 800, color: P.k90, marginTop: 12 }}>{receipt.label}</div>
              <div style={{ fontSize: 11, color: P.k50, marginTop: 2 }}>{receipt.price} DA · {receipt.method}</div>
            </Card>
            <div style={{ fontSize: 11, color: P.k50, marginBottom: 14 }}>
              <div><b>{t("ticketCode")}:</b> <span style={{ fontFamily: "monospace", color: P.k90 }}>{receipt.code}</span></div>
              <div style={{ marginTop: 4 }}><b>{t("expiresOn")}:</b> {new Date(receipt.expiresAt).toLocaleString("fr-FR")}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setReceipt(null)} style={{ flex: 1, padding: "13px", background: P.k04, border: P.kBrd, borderRadius: 12, fontSize: 14, fontWeight: 700, color: P.k50, cursor: "pointer", fontFamily: "inherit" }}>{t("close")}</button>
              <button onClick={() => { setReceipt(null); onGoTab?.("profil"); }} style={{ flex: 1, padding: "13px", background: `linear-gradient(135deg,${P.g100},${P.g80})`, border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit", boxShadow: "0 8px 20px rgba(10,104,71,0.25)" }}>{t("myTickets")}</button>
            </div>
          </>
        )}
      </Sheet>
    </div>
  );
}
