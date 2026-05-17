"use client";

import { useState } from "react";
import Sheet from "./sheet";
import { actions, useStore } from "../lib/store";
import { useT } from "../lib/i18n";
import { useToast } from "./toast";
import { P } from "../data/transit";

const AMOUNTS = [200, 500, 1000, 2000];

type Props = { open: boolean; onClose: () => void };

export default function RechargeSheet({ open, onClose }: Props) {
  const [amount, setAmount] = useState(500);
  const t = useT();
  const toast = useToast();
  const wallet = useStore((s) => s.walletBalance);

  const doIt = () => {
    actions.recharge(amount);
    onClose();
    toast(`${t("rechargeDone")} +${amount} DA`);
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("recharge")}>
      <div style={{ fontSize: 12, color: P.k50, marginBottom: 12 }}>
        {t("balance")}: <b style={{ color: P.k90 }}>{wallet.toLocaleString("fr-FR")} DA</b>
      </div>
      <div style={{ fontSize: 12, color: P.k50, fontWeight: 600, marginBottom: 8 }}>{t("rechargeAmount")}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 20 }}>
        {AMOUNTS.map((a) => (
          <button
            key={a}
            onClick={() => setAmount(a)}
            style={{
              padding: "16px",
              borderRadius: 16,
              border: amount === a ? P.gBrd : P.kBrd,
              background: amount === a ? P.g20 : P.w80,
              color: amount === a ? P.g100 : P.k90,
              fontSize: 16,
              fontWeight: 800,
              cursor: "pointer",
              fontFamily: "inherit",
              transition: "all 0.2s cubic-bezier(0.34,1.56,0.64,1)",
              boxShadow: amount === a ? `0 4px 20px rgba(10,104,71,0.12), inset 0 1px 0 rgba(255,255,255,0.8)` : "0 2px 8px rgba(0,0,0,0.04)",
              letterSpacing: -0.3,
            }}
          >
            +{a.toLocaleString("fr-FR")} DA
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          onClick={onClose}
          style={{ flex: 1, padding: "14px", background: P.k04, border: P.kBrd, borderRadius: 14, fontSize: 14, fontWeight: 700, color: P.k50, cursor: "pointer", fontFamily: "inherit" }}
        >
          {t("cancel")}
        </button>
        <button
          onClick={doIt}
          style={{
            flex: 2,
            padding: "14px",
            background: `linear-gradient(135deg,${P.g100} 0%,${P.g80} 100%)`,
            border: "none",
            borderRadius: 14,
            fontSize: 14,
            fontWeight: 700,
            color: "#fff",
            cursor: "pointer",
            fontFamily: "inherit",
            boxShadow: `0 10px 28px rgba(10,104,71,0.30), inset 0 1px 0 rgba(255,255,255,0.15)`,
            letterSpacing: -0.2,
          }}
        >
          +{amount.toLocaleString("fr-FR")} DA  →
        </button>
      </div>
    </Sheet>
  );
}
