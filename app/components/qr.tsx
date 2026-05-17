"use client";

import { useEffect, useRef } from "react";
import QRCode from "qrcode";

export default function QR({ value, size = 200 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    QRCode.toCanvas(ref.current, value, {
      width: size,
      margin: 1,
      color: { dark: "#053D2B", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    }).catch(() => {});
  }, [value, size]);
  return <canvas ref={ref} style={{ borderRadius: 12, display: "block" }} />;
}
