"use client";

import { createContext, useCallback, useContext, useState } from "react";

type Toast = { id: number; message: string; type: "success" | "error" | "info" };
type Push = (msg: string, type?: Toast["type"]) => void;

const Ctx = createContext<Push>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback<Push>((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2800);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        style={{
          position: "fixed",
          top: "calc(12px + env(safe-area-inset-top))",
          left: 0,
          right: 0,
          zIndex: 11000,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          pointerEvents: "none",
          padding: "0 16px",
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              background:
                t.type === "error"
                  ? "rgba(28,28,30,0.92)"
                  : t.type === "info"
                  ? "rgba(10,104,71,0.92)"
                  : "rgba(10,104,71,0.92)",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              color: "#fff",
              padding: "11px 18px",
              borderRadius: 16,
              fontSize: 13,
              fontWeight: 600,
              boxShadow: "0 10px 28px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.12)",
              maxWidth: 340,
              fontFamily: "'DM Sans', sans-serif",
              animation: "safarToastIn 0.25s ease",
            }}
          >
            {t.message}
          </div>
        ))}
        <style>{`@keyframes safarToastIn { from { opacity:0; transform: translateY(-12px) } to { opacity:1; transform: translateY(0) } }`}</style>
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
