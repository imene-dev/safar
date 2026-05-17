"use client";

import { CSSProperties, ReactNode } from "react";
import { P } from "../data/transit";

type CardProps = {
  children?: ReactNode;
  style?: CSSProperties;
  bg?: string;
  border?: string;
  onClick?: () => void;
  className?: string;
  interactive?: boolean;
};

export function Card({ children, style = {}, bg = P.w80, border = P.kBrd, onClick, className, interactive }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={[className, interactive ? "card-lift" : ""].filter(Boolean).join(" ")}
      style={{
        background: bg,
        backdropFilter: P.blur,
        WebkitBackdropFilter: P.blur,
        border,
        borderRadius: 20,
        boxShadow: "0 4px 20px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.95)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Background() {
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        background: "linear-gradient(160deg,#f2f8f5 0%,#fafffe 30%,#f5f7f6 65%,#eef5f1 100%)",
      }}
    >
      <div
        className="blob-1"
        style={{
          position: "absolute",
          top: -120,
          right: -80,
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(10,104,71,0.09) 0%,transparent 65%)",
          filter: "blur(60px)",
        }}
      />
      <div
        className="blob-2"
        style={{
          position: "absolute",
          bottom: -60,
          left: -80,
          width: 340,
          height: 340,
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(16,163,127,0.07) 0%,transparent 65%)",
          filter: "blur(50px)",
        }}
      />
      <div
        className="blob-3"
        style={{
          position: "absolute",
          top: "45%",
          left: "15%",
          width: 220,
          height: 220,
          borderRadius: "50%",
          background: "radial-gradient(circle,rgba(10,104,71,0.05) 0%,transparent 65%)",
          filter: "blur(40px)",
        }}
      />
    </div>
  );
}
