"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import StatusBar from "../components/status-bar";
import Sheet from "../components/sheet";
import { Card } from "../components/card";
import { useToast } from "../components/toast";
import { actions, useStore } from "../lib/store";
import { useT } from "../lib/i18n";
import { ALL_STATIONS, BUS_STATIONS, METRO_STATIONS, P, TRAM_STATIONS, type Station } from "../data/transit";

declare global {
  interface Window { L: any }
}

type Annonce = { id: string; title: string; desc: string; type: "alert" | "info" | "warn"; time: string };

const ANNONCES: Annonce[] = [
  { id: "a1", title: "Tram — retard ligne 1", desc: "Es-Sénia → USTO — +6 min cause travaux", type: "warn", time: "12 min" },
  { id: "a2", title: "Nouveau ticket famille", desc: "Pack 4 voyages à 160 DA — dispo maintenant", type: "info", time: "2h" },
  { id: "a3", title: "Bus 34 suspendu", desc: "Arrêt temporaire Hai El Djorf — incident", type: "alert", time: "35 min" },
];

const NETWORK_STATUS = [
  { icon: "🚃", label: "Tram L1",     status: "Retard",    c: P.g100, bg: P.g10, brd: P.gBrdL },
  { icon: "🚇", label: "Métro L1",    status: "Normal",    c: P.g80,  bg: P.g10, brd: P.gBrdL },
  { icon: "🚌", label: "Bus 34",      status: "Suspendu",  c: P.k70,  bg: P.k08, brd: P.kBrd  },
  { icon: "🚡", label: "Télécabine", status: "Normal",    c: P.k50,  bg: P.k04, brd: P.kBrdL },
];

const NEXT_DEPARTURES = [
  { line: "Tram L1",  dest: "→ Bouhenni",   min: 3,  station: "USTO",      color: P.g100, icon: "🚃" },
  { line: "Métro L1", dest: "→ Centre",     min: 5,  station: "Caroubier", color: P.g80,  icon: "🚇" },
  { line: "Bus 34",   dest: "→ Aéroport",   min: 8,  station: "Hai Sabah", color: P.k70,  icon: "🚌" },
  { line: "Tram L1",  dest: "→ Es-Sénia",   min: 12, station: "USTO",      color: P.g100, icon: "🚃" },
];

function getGreeting(): { text: string; emoji: string } {
  const h = new Date().getHours();
  if (h < 6)  return { text: "Bonne nuit", emoji: "🌙" };
  if (h < 12) return { text: "Bonjour",    emoji: "🌅" };
  if (h < 18) return { text: "Bon après-midi", emoji: "☀️" };
  if (h < 22) return { text: "Bonsoir",    emoji: "🌆" };
  return { text: "Bonne nuit", emoji: "🌙" };
}

export default function HomeScreen({ desktop = false, onGoTab }: { desktop?: boolean; onGoTab?: (id: string) => void }) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [activeLayer, setActiveLayer] = useState<"all" | "tram" | "metro" | "bus">("all");
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addType, setAddType] = useState("Tram");
  const [annonceOpen, setAnnonceOpen] = useState<Annonce | null>(null);
  const [placesOpen, setPlacesOpen] = useState(false);

  const savedPlaces = useStore((s) => s.savedPlaces);
  const alertsRead = useStore((s) => s.alertsRead);
  const wallet = useStore((s) => s.walletBalance);
  const user = useStore((s) => s.user);
  const tickets = useStore((s) => s.tickets);
  const t = useT();
  const toast = useToast();

  useEffect(() => {
    let mounted = true;
    const initMap = () => {
      if (!mapRef.current || mapInstanceRef.current || !mounted) return;
      const L = window.L;
      const map = L.map(mapRef.current, { center: [35.7056, -0.638], zoom: 13, zoomControl: false, attributionControl: false });
      L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", { subdomains: "abcd", maxZoom: 19 }).addTo(map);

      const mkIcon = (color: string, size = 10) => L.divIcon({
        html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.18)"></div>`,
        className: "", iconSize: [size, size], iconAnchor: [size / 2, size / 2],
      });
      const pop = (name: string, line: string, color: string) =>
        `<div style="font-family:-apple-system,sans-serif;min-width:140px"><b style="color:${color};font-size:13px">${name}</b><br><small style="color:#6B7280">${line}</small><br><span style="font-size:11px;color:${color};background:${color}14;padding:2px 8px;border-radius:5px;display:inline-block;margin-top:5px">⏱ 4 min</span></div>`;

      const tramLine = L.polyline(TRAM_STATIONS.map((s) => [s.lat, s.lng]), { color: P.g100, weight: 5, opacity: 0.9 });
      const metroLine = L.polyline(METRO_STATIONS.map((s) => [s.lat, s.lng]), { color: P.k50, weight: 4, opacity: 0.85, dashArray: "8 4" });
      const busLine = L.polyline(BUS_STATIONS.map((s) => [s.lat, s.lng]), { color: P.k30, weight: 3.5, opacity: 0.8, dashArray: "4 4" });

      const tG = L.layerGroup([tramLine, ...TRAM_STATIONS.map((s, i) => L.marker([s.lat, s.lng], { icon: mkIcon(P.g100, i === 0 || i === TRAM_STATIONS.length - 1 ? 14 : 10) }).bindPopup(pop(s.name, `Tram · ${i + 1}/${TRAM_STATIONS.length}`, P.g100)))]).addTo(map);
      const mG = L.layerGroup([metroLine, ...METRO_STATIONS.map((s) => L.marker([s.lat, s.lng], { icon: mkIcon(P.k50) }).bindPopup(pop(s.name, "Métro L1", P.k50)))]).addTo(map);
      const bG = L.layerGroup([busLine, ...BUS_STATIONS.map((s) => L.marker([s.lat, s.lng], { icon: mkIcon(P.k30, 8) }).bindPopup(pop(s.name, "Bus 34", P.k30)))]).addTo(map);

      const userIcon = L.divIcon({
        html: `<div style="width:16px;height:16px;border-radius:50%;background:${P.g100};border:3px solid white;box-shadow:0 0 0 5px rgba(10,104,71,0.18),0 3px 10px rgba(0,0,0,0.18)"></div>`,
        className: "", iconSize: [16, 16], iconAnchor: [8, 8],
      });
      L.marker([35.714, -0.6412], { icon: userIcon }).addTo(map).bindPopup("<b>Votre position</b><br><small style='color:#6B7280'>Hai Sabah</small>").openPopup();
      mapInstanceRef.current = map;
      (map as any).layers = { tG, mG, bG };
      setTimeout(() => { map.invalidateSize(); setMapReady(true); }, 200);
    };

    const loadLeaflet = () => {
      if (window.L) return initMap();
      if (document.getElementById("leaflet-css")) {
        const s = document.getElementById("leaflet-js");
        if (s) return s.addEventListener("load", initMap);
      }
      const css = document.createElement("link");
      css.id = "leaflet-css"; css.rel = "stylesheet";
      css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(css);
      const js = document.createElement("script");
      js.id = "leaflet-js";
      js.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
      js.onload = initMap;
      document.head.appendChild(js);
    };

    loadLeaflet();
    return () => {
      mounted = false;
      if (mapInstanceRef.current) { mapInstanceRef.current.remove(); mapInstanceRef.current = null; }
    };
  }, []);

  const toggleLayer = (type: typeof activeLayer) => {
    setActiveLayer(type);
    const map = mapInstanceRef.current;
    if (!map || !map.layers) return;
    const { tG, mG, bG } = map.layers;
    const show = (g: any, on: boolean) => on ? map.addLayer(g) : map.removeLayer(g);
    show(tG, type === "all" || type === "tram");
    show(mG, type === "all" || type === "metro");
    show(bG, type === "all" || type === "bus");
  };

  const flyTo = (lat: number, lng: number) => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo([lat, lng], 16, { duration: 0.8 });
  };

  const results = useMemo<Station[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_STATIONS.filter((s) => s.name.toLowerCase().includes(q)).slice(0, 6);
  }, [query]);

  const handleAddPlace = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const center = map.getCenter();
    const nearest = ALL_STATIONS.reduce((best, s) => {
      const d = Math.hypot(s.lat - center.lat, s.lng - center.lng);
      return !best || d < best.d ? { s, d } : best;
    }, null as null | { s: Station; d: number });
    setAddName(nearest ? nearest.s.name : "");
    setAddType("Tram");
    setAddOpen(true);
  };

  const savePlace = () => {
    const map = mapInstanceRef.current;
    if (!map || !addName.trim()) return;
    const c = map.getCenter();
    actions.addPlace({
      id: `p_${Date.now()}`,
      name: addName.trim(),
      type: addType,
      icon: addType === "Bus" ? "🚌" : addType === "Métro" ? "🚇" : addType === "Télé" ? "🚡" : "📍",
      lat: c.lat,
      lng: c.lng,
    });
    setAddOpen(false);
    toast(t("placeSaved"));
  };

  const annonceAccent: Record<Annonce["type"], { dot: string; bg: string; brd: string }> = {
    alert: { dot: P.k70, bg: P.k08, brd: P.kBrd },
    info:  { dot: P.k50, bg: P.k04, brd: P.kBrdL },
    warn:  { dot: P.g100, bg: P.g10, brd: P.gBrd },
  };

  // ── Shared layer chips ──────────────────────────────────────────────────────
  const LayerChips = (
    <div style={{ display: "flex", gap: 5 }}>
      {([["all", t("all"), P.g100], ["tram", "Tram", P.g100], ["metro", "Métro", P.k50], ["bus", "Bus", P.k30]] as const).map(([id, label, color]) => {
        const a = activeLayer === id;
        const greenish = id === "all" || id === "tram";
        return (
          <button key={id} onClick={() => toggleLayer(id as any)} style={{ background: a ? (greenish ? P.g20 : P.k08) : "rgba(255,255,255,0.90)", backdropFilter: P.blurS, WebkitBackdropFilter: P.blurS, color: a ? color : P.k50, border: a ? (greenish ? P.gBrd : P.kBrd) : "1px solid rgba(255,255,255,0.7)", borderRadius: 20, padding: "6px 13px", fontSize: 11, fontWeight: 700, cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.08)", transition: "all 0.2s", fontFamily: "inherit" }}>{label}</button>
        );
      })}
    </div>
  );

  // ── Shared sheets ───────────────────────────────────────────────────────────
  const Sheets = (
    <>
      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title={t("newPlace")}>
        <label style={{ fontSize: 12, color: P.k50, fontWeight: 600, display: "block", marginBottom: 6 }}>{t("placeName")}</label>
        <input value={addName} onChange={(e) => setAddName(e.target.value)} style={{ width: "100%", padding: "12px 14px", fontSize: 14, border: "1.5px solid rgba(0,0,0,0.10)", borderRadius: 12, outline: "none", marginBottom: 14, fontFamily: "inherit", background: P.w80 }} />
        <label style={{ fontSize: 12, color: P.k50, fontWeight: 600, display: "block", marginBottom: 6 }}>{t("placeType")}</label>
        <div style={{ display: "flex", gap: 6, marginBottom: 18, flexWrap: "wrap" }}>
          {["Tram", "Métro", "Bus", "Télé", "Autre"].map((x) => (
            <button key={x} onClick={() => setAddType(x)} style={{ padding: "7px 12px", borderRadius: 20, border: addType === x ? P.gBrd : P.kBrd, background: addType === x ? P.g20 : P.w80, color: addType === x ? P.g100 : P.k70, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>{x}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setAddOpen(false)} style={{ flex: 1, padding: "13px", background: P.k04, border: P.kBrd, borderRadius: 12, fontSize: 14, fontWeight: 700, color: P.k50, cursor: "pointer", fontFamily: "inherit" }}>{t("cancel")}</button>
          <button onClick={savePlace} disabled={!addName.trim()} style={{ flex: 1, padding: "13px", background: addName.trim() ? `linear-gradient(135deg,${P.g100},${P.g80})` : P.k04, border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: addName.trim() ? "#fff" : P.k30, cursor: addName.trim() ? "pointer" : "not-allowed", fontFamily: "inherit", boxShadow: addName.trim() ? "0 8px 20px rgba(10,104,71,0.25)" : "none" }}>{t("save")}</button>
        </div>
      </Sheet>

      <Sheet open={!!annonceOpen} onClose={() => setAnnonceOpen(null)} title={annonceOpen?.title}>
        {annonceOpen && (
          <>
            <div style={{ fontSize: 14, color: P.k90, lineHeight: 1.6, marginBottom: 12 }}>{annonceOpen.desc}</div>
            <div style={{ fontSize: 11, color: P.k30, marginBottom: 18 }}>Publié il y a {annonceOpen.time}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setAnnonceOpen(null)} style={{ flex: 1, padding: "13px", background: P.k04, border: P.kBrd, borderRadius: 12, fontSize: 14, fontWeight: 700, color: P.k50, cursor: "pointer", fontFamily: "inherit" }}>{t("close")}</button>
              <button onClick={() => { actions.markAlertRead(annonceOpen.id); toast(t("markRead")); setAnnonceOpen(null); }} style={{ flex: 1, padding: "13px", background: `linear-gradient(135deg,${P.g100},${P.g80})`, border: "none", borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit", boxShadow: "0 8px 20px rgba(10,104,71,0.25)" }}>{t("markRead")}</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={placesOpen} onClose={() => setPlacesOpen(false)} title={t("savedPlaces")}>
        {savedPlaces.length === 0 ? (
          <div style={{ fontSize: 13, color: P.k50, textAlign: "center", padding: 20 }}>—</div>
        ) : savedPlaces.map((p) => (
          <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 4px", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: P.g10, border: P.gBrdL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>{p.icon}</div>
            <button onClick={() => { flyTo(p.lat, p.lng); setPlacesOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", cursor: "pointer" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: P.k90 }}>{p.name}</div>
              <div style={{ fontSize: 11, color: P.k50 }}>{p.type}</div>
            </button>
            <button onClick={() => { actions.removePlace(p.id); toast(t("placeRemoved")); }} aria-label="Delete" style={{ background: "transparent", border: "none", color: P.k50, fontSize: 18, cursor: "pointer", padding: "4px 8px" }}>×</button>
          </div>
        ))}
      </Sheet>
    </>
  );

  // ── Desktop layout ──────────────────────────────────────────────────────────
  if (desktop) {
    return (
      <>
        <div className="screen-enter" style={{ height: "100%", display: "flex", overflow: "hidden" }}>

          {/* ── Left: full-height map ── */}
          <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
            <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

            {/* Search bar — overlaid on map */}
            <div style={{ position: "absolute", top: 14, left: 14, right: 14, zIndex: 999 }}>
              <Card bg="rgba(255,255,255,0.96)" border={P.kBrd} style={{ padding: "11px 14px", display: "flex", alignItems: "center", gap: 8, boxShadow: "0 4px 24px rgba(0,0,0,0.12)" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke={P.k30} strokeWidth="1.5"><circle cx="7" cy="7" r="5" /><line x1="11" y1="11" x2="14" y2="14" /></svg>
                <input
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
                  onFocus={() => setShowResults(true)}
                  onBlur={() => setTimeout(() => setShowResults(false), 180)}
                  placeholder={t("searchPlaceholder")}
                  style={{ flex: 1, border: "none", outline: "none", fontSize: 14, color: P.k90, background: "transparent", fontFamily: "inherit" }}
                />
                {query && (
                  <button onClick={() => { setQuery(""); setShowResults(false); }} aria-label="Clear" style={{ background: "transparent", border: "none", color: P.k30, fontSize: 18, cursor: "pointer", padding: 0, lineHeight: 1 }}>×</button>
                )}
              </Card>
              {showResults && query && (
                <Card bg={P.w90} border={P.kBrd} style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 999, overflow: "hidden", maxHeight: 300, overflowY: "auto", padding: 0, boxShadow: "0 8px 32px rgba(0,0,0,0.14)" }}>
                  {results.length === 0 ? (
                    <div style={{ padding: 14, fontSize: 13, color: P.k50, textAlign: "center" }}>{t("searchNoResults")}</div>
                  ) : results.map((s) => {
                    const color = s.line === "tram" ? P.g100 : s.line === "metro" ? P.k50 : P.k30;
                    return (
                      <button key={`${s.line}-${s.name}`} onMouseDown={() => { flyTo(s.lat, s.lng); setQuery(s.name); setShowResults(false); }} style={{ width: "100%", textAlign: "left", padding: "11px 14px", border: "none", background: "transparent", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                        <div style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                        <div style={{ fontSize: 13, color: P.k90, fontWeight: 600 }}>{s.name}</div>
                        <div style={{ marginLeft: "auto", fontSize: 10, color: P.k30, textTransform: "uppercase" }}>{s.line}</div>
                      </button>
                    );
                  })}
                </Card>
              )}
            </div>

            {/* Layer chips — bottom left */}
            <div style={{ position: "absolute", bottom: 14, left: 14, zIndex: 999 }}>{LayerChips}</div>

            {/* Zoom controls — right */}
            <div style={{ position: "absolute", right: 14, top: 70, zIndex: 999, display: "flex", flexDirection: "column", gap: 4 }}>
              {["+", "−"].map((b, i) => (
                <button key={i} onClick={() => { const m = mapInstanceRef.current; if (m) b === "+" ? m.zoomIn() : m.zoomOut(); }} style={{ width: 36, height: 36, borderRadius: 12, background: "rgba(255,255,255,0.92)", backdropFilter: P.blurS, WebkitBackdropFilter: P.blurS, border: P.kBrd, color: P.k70, fontSize: 18, fontWeight: 300, cursor: "pointer", boxShadow: "0 2px 10px rgba(0,0,0,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>{b}</button>
              ))}
            </div>

            {/* Legend — bottom right */}
            <div style={{ position: "absolute", right: 14, bottom: 14, zIndex: 999, background: "rgba(255,255,255,0.92)", backdropFilter: P.blurS, WebkitBackdropFilter: P.blurS, borderRadius: 12, padding: "8px 12px", border: P.kBrd, boxShadow: "0 2px 10px rgba(0,0,0,0.08)" }}>
              {([[P.g100, "Tram L1"], [P.k50, "Métro L1"], [P.k30, "Bus 34"]] as const).map(([color, label]) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                  <div style={{ width: 18, height: 3, background: color, borderRadius: 2 }} />
                  <span style={{ fontSize: 10, color: P.k50, fontWeight: 600 }}>{label}</span>
                </div>
              ))}
            </div>

            {/* Loading overlay */}
            {!mapReady && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(242,248,245,0.9)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 32 }}>🗺️</div>
                  <div style={{ fontSize: 13, color: P.g100, fontWeight: 600, marginTop: 8 }}>Chargement de la carte…</div>
                </div>
              </div>
            )}
          </div>

          {/* ── Right: Sidebar ── */}
          <div style={{ width: 320, borderLeft: "1px solid rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.72)", backdropFilter: P.blurH, WebkitBackdropFilter: P.blurH, flexShrink: 0 }}>

            {/* Header: identity + network status + wallet */}
            <div style={{ padding: "18px 18px 14px", borderBottom: "1px solid rgba(0,0,0,0.05)", flexShrink: 0 }}>

              {/* User row */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                <Card bg={P.g20} border={P.gBrd} style={{ width: 40, height: 40, borderRadius: 13, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: P.g100, flexShrink: 0 }}>
                  {user.name.charAt(0)}
                </Card>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: P.k90, letterSpacing: -0.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 2 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: P.g100, flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: P.k30 }}>Oran — Hai Sabah</span>
                  </div>
                </div>
                <button onClick={() => onGoTab?.("profil")} style={{ background: "transparent", border: "none", fontSize: 11, color: P.k30, cursor: "pointer", fontFamily: "inherit", fontWeight: 600, flexShrink: 0 }}>Profil ›</button>
              </div>

              {/* Network status 2×2 grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 14 }}>
                {NETWORK_STATUS.map((m) => (
                  <button key={m.label} onClick={() => onGoTab?.("trafic")} style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer", textAlign: "left" }}>
                    <Card bg={m.bg} border={m.brd} style={{ padding: "8px 10px", display: "flex", alignItems: "center", gap: 7 }}>
                      <span style={{ fontSize: 15 }}>{m.icon}</span>
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: P.k90, lineHeight: 1.2 }}>{m.label}</div>
                        <div style={{ fontSize: 9, color: m.c, fontWeight: 600, marginTop: 1 }}>{m.status}</div>
                      </div>
                    </Card>
                  </button>
                ))}
              </div>

              {/* Wallet + CTA */}
              <Card bg={P.w90} border={P.kBrd} style={{ padding: "12px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 9, color: P.k30, letterSpacing: 1, textTransform: "uppercase", fontWeight: 500, marginBottom: 3 }}>{t("balance")}</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: P.k90, letterSpacing: -0.5 }}>
                    {wallet.toLocaleString("fr-FR")} <span style={{ fontSize: 11, color: P.k50, fontWeight: 400 }}>DA</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => onGoTab?.("horaire")} style={{ background: P.k08, border: P.kBrd, borderRadius: 10, padding: "8px 10px", color: P.k70, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>⏱</button>
                  <button onClick={() => onGoTab?.("achats")} style={{ background: `linear-gradient(135deg,${P.g100},${P.g80})`, border: "none", borderRadius: 10, padding: "8px 14px", color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(10,104,71,0.28)" }}>{t("achats")} →</button>
                </div>
              </Card>
            </div>

            {/* Scrollable body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 18px 20px", WebkitOverflowScrolling: "touch" }}>

              {/* Saved places */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: P.k90, letterSpacing: -0.2 }}>{t("savedPlaces")}</span>
                  <button onClick={() => setPlacesOpen(true)} style={{ fontSize: 11, color: P.g100, fontWeight: 600, background: "transparent", border: "none", cursor: "pointer" }}>{t("seeAll")} ›</button>
                </div>
                {savedPlaces.map((p) => (
                  <button key={p.id} onClick={() => flyTo(p.lat, p.lng)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, marginBottom: 5, cursor: "pointer" }}>
                    <Card bg={P.w80} border={P.kBrd} style={{ padding: "9px 12px", display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 11, background: P.g10, border: P.gBrdL, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>{p.icon}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: P.k90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                        <div style={{ fontSize: 10, color: P.k30, marginTop: 1 }}>{p.type}</div>
                      </div>
                      <span style={{ color: P.k30, fontSize: 14, flexShrink: 0 }}>›</span>
                    </Card>
                  </button>
                ))}
                <button onClick={handleAddPlace} style={{ width: "100%", background: "transparent", border: "none", padding: 0, cursor: "pointer", marginTop: 3 }}>
                  <div style={{ padding: "9px", border: "1.5px dashed rgba(0,0,0,0.10)", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <span style={{ fontSize: 16, color: P.g100, lineHeight: 1 }}>+</span>
                    <span style={{ fontSize: 11, color: P.k30 }}>{t("add")}</span>
                  </div>
                </button>
              </div>

              {/* Announcements */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: P.k90, letterSpacing: -0.2 }}>{t("announcementsBase")}</span>
                  <button onClick={() => onGoTab?.("trafic")} style={{ fontSize: 11, color: P.g100, fontWeight: 600, background: "transparent", border: "none", cursor: "pointer" }}>{t("seeAll")} ›</button>
                </div>
                {ANNONCES.map((a) => {
                  const read = alertsRead.includes(a.id);
                  const ac = annonceAccent[a.type];
                  return (
                    <button key={a.id} onClick={() => setAnnonceOpen(a)} style={{ width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, marginBottom: 6, cursor: "pointer", opacity: read ? 0.65 : 1 }}>
                      <Card bg={ac.bg} border={ac.brd} style={{ padding: "10px 12px", borderLeft: `3px solid ${ac.dot}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: P.k90, flex: 1, display: "flex", alignItems: "center", gap: 5 }}>
                            {!read && <span style={{ width: 6, height: 6, borderRadius: "50%", background: ac.dot, display: "inline-block", flexShrink: 0 }} />}
                            {a.title}
                          </span>
                          <span style={{ fontSize: 10, color: P.k30, flexShrink: 0, marginLeft: 6 }}>{a.time}</span>
                        </div>
                        <div style={{ fontSize: 11, color: P.k50, marginTop: 2, lineHeight: 1.4 }}>{a.desc}</div>
                      </Card>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        {Sheets}
      </>
    );
  }

  // ── Mobile layout — Uber-inspired clean redesign ────────────────────────────
  const greeting = getGreeting();
  const [selectedMode, setSelectedMode] = useState<"tram" | "metro" | "bus">("tram");

  const transportModes = [
    { id: "tram",  label: "Tram",  emoji: "🚃", min: 3,  price: 50, line: "L1 · USTO",      color: P.g100 },
    { id: "metro", label: "Métro", emoji: "🚇", min: 5,  price: 60, line: "L1 · Caroubier", color: P.g80  },
    { id: "bus",   label: "Bus",   emoji: "🚌", min: 8,  price: 40, line: "34 · Aéroport",  color: P.k70  },
  ] as const;

  const selectedDef = transportModes.find((m) => m.id === selectedMode)!;

  return (
    <div className="screen-enter" style={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden", background: "#fafdfb" }}>
      <StatusBar />

      {/* ── Compact header: avatar + bell ── */}
      <div style={{ padding: "8px 20px 4px", flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button onClick={() => onGoTab?.("profil")} aria-label="Profil" style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: `linear-gradient(135deg,${P.g100},${P.g80})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 15,
            fontWeight: 800,
            color: "#fff",
            boxShadow: `0 4px 14px rgba(10,104,71,0.28)`,
          }}>
            {user.name.charAt(0).toUpperCase()}
          </div>
        </button>
        <button onClick={() => onGoTab?.("trafic")} aria-label="Notifications" style={{
          width: 38, height: 38,
          borderRadius: 12,
          background: "rgba(255,255,255,0.92)",
          border: P.kBrd,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "inherit",
          position: "relative",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={P.k70} strokeWidth="1.8" strokeLinecap="round">
            <path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 01-3.46 0" />
          </svg>
          <span className="live-dot" style={{ position: "absolute", top: 8, right: 9, width: 7, height: 7, borderRadius: "50%", background: P.g100, border: "1.5px solid #fff" }} />
        </button>
      </div>

      {/* ── Greeting block ── */}
      <div className="stagger-1" style={{ padding: "10px 20px 16px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontSize: 15, fontWeight: 600, color: P.k50 }}>{greeting.text}</span>
          <span style={{ fontSize: 16 }}>{greeting.emoji}</span>
        </div>
        <div style={{
          fontSize: 26,
          fontWeight: 800,
          color: P.k90,
          letterSpacing: -0.8,
          marginTop: 2,
          background: `linear-gradient(135deg,${P.k90} 0%,${P.g100} 80%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}>
          {user.name}
        </div>
        <div style={{ fontSize: 13, color: P.k50, marginTop: 4, fontWeight: 500 }}>
          Où allons-nous aujourd&apos;hui ?
        </div>
      </div>

      {/* ── Search pill (rounded) ── */}
      <div className="stagger-2" style={{ padding: "0 20px 12px", flexShrink: 0, position: "relative", zIndex: 5 }}>
        <div style={{ position: "relative" }}>
          <div style={{
            background: "#fff",
            border: "1.5px solid rgba(0,0,0,0.07)",
            borderRadius: 999,
            padding: "13px 18px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            boxShadow: "0 4px 18px rgba(0,0,0,0.05)",
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={P.g100} strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="16.5" y1="16.5" x2="21" y2="21" />
            </svg>
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
              onFocus={() => setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 180)}
              placeholder="Trouver une destination"
              style={{ flex: 1, border: "none", outline: "none", fontSize: 14, color: P.k90, background: "transparent", fontFamily: "inherit", fontWeight: 500 }}
            />
            {query ? (
              <button onClick={() => { setQuery(""); setShowResults(false); }} aria-label="Clear" style={{ background: P.k08, border: "none", borderRadius: "50%", width: 22, height: 22, color: P.k50, fontSize: 14, cursor: "pointer", padding: 0, lineHeight: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6, paddingLeft: 8, borderLeft: "1px solid rgba(0,0,0,0.08)" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={P.k50} strokeWidth="1.8" strokeLinecap="round">
                  <path d="M3 11l18-8-8 18-2-8-8-2z" />
                </svg>
              </div>
            )}
          </div>
          {showResults && query && (
            <Card bg="rgba(255,255,255,0.98)" border={P.kBrd} style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, right: 0, zIndex: 999, overflow: "hidden", maxHeight: 260, overflowY: "auto", padding: 0, boxShadow: "0 12px 32px rgba(0,0,0,0.14)", borderRadius: 20 }}>
              {results.length === 0 ? (
                <div style={{ padding: 14, fontSize: 13, color: P.k50, textAlign: "center" }}>{t("searchNoResults")}</div>
              ) : results.map((s) => {
                const color = s.line === "tram" ? P.g100 : s.line === "metro" ? P.k50 : P.k30;
                return (
                  <button key={`${s.line}-${s.name}`} onMouseDown={() => { flyTo(s.lat, s.lng); setQuery(s.name); setShowResults(false); }} style={{ width: "100%", textAlign: "left", padding: "11px 14px", border: "none", background: "transparent", display: "flex", alignItems: "center", gap: 10, cursor: "pointer", borderBottom: "1px solid rgba(0,0,0,0.05)" }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
                    <div style={{ fontSize: 13, color: P.k90, fontWeight: 600 }}>{s.name}</div>
                    <div style={{ marginLeft: "auto", fontSize: 10, color: P.k30, textTransform: "uppercase" }}>{s.line}</div>
                  </button>
                );
              })}
            </Card>
          )}
        </div>

        {/* ── Saved location chips (Home/Work/Recent) ── */}
        <div style={{ display: "flex", gap: 8, marginTop: 10, overflowX: "auto", paddingBottom: 2, margin: "10px -4px 0", padding: "0 4px 2px" }} className="ribbon-scroll">
          {savedPlaces.slice(0, 4).map((p) => (
            <button key={p.id} onClick={() => flyTo(p.lat, p.lng)} style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px 8px 10px",
              borderRadius: 999,
              background: "#fff",
              border: "1px solid rgba(0,0,0,0.07)",
              cursor: "pointer",
              fontFamily: "inherit",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}>
              <span style={{ fontSize: 14 }}>{p.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: P.k90 }}>{p.name}</span>
            </button>
          ))}
          <button onClick={handleAddPlace} style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "8px 14px",
            borderRadius: 999,
            background: "rgba(10,104,71,0.06)",
            border: "1px dashed rgba(10,104,71,0.30)",
            cursor: "pointer",
            fontFamily: "inherit",
            color: P.g100,
            fontSize: 12,
            fontWeight: 700,
          }}>
            + {t("add")}
          </button>
        </div>
      </div>

      {/* ── Scrollable body ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 16px 14px", WebkitOverflowScrolling: "touch", position: "relative", zIndex: 1 }}>

        {/* ── Map (large, elevated card) ── */}
        <div className="stagger-3" style={{ marginBottom: 14 }}>
          <div style={{
            position: "relative",
            height: 240,
            borderRadius: 24,
            overflow: "hidden",
            border: "1px solid rgba(0,0,0,0.06)",
            boxShadow: "0 12px 32px rgba(0,0,0,0.10), 0 2px 8px rgba(0,0,0,0.04)",
          }}>
            <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

            {/* Floating destination chip — top center */}
            <div style={{ position: "absolute", top: 14, left: "50%", transform: "translateX(-50%)", zIndex: 999 }}>
              <div style={{
                background: "#fff",
                borderRadius: 999,
                padding: "8px 14px 8px 10px",
                display: "flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
                border: "1px solid rgba(0,0,0,0.05)",
              }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: P.g100 }} />
                <span style={{ fontSize: 12, fontWeight: 700, color: P.k90 }}>Hai Sabah</span>
                <span style={{ fontSize: 10, color: P.k30 }}>→ USTO</span>
              </div>
            </div>

            {/* Layer chips — bottom left */}
            <div style={{ position: "absolute", left: 12, bottom: 12, zIndex: 999 }}>{LayerChips}</div>

            {/* Zoom + locate — right */}
            <div style={{ position: "absolute", right: 12, bottom: 12, zIndex: 999, display: "flex", flexDirection: "column", gap: 6 }}>
              <button onClick={() => { const m = mapInstanceRef.current; if (m) m.flyTo([35.714, -0.6412], 16, { duration: 0.8 }); }} aria-label="Locate" style={{
                width: 40, height: 40,
                borderRadius: 14,
                background: `linear-gradient(135deg,${P.g100},${P.g80})`,
                border: "none",
                color: "#fff",
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: `0 6px 16px rgba(10,104,71,0.32)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
                </svg>
              </button>
            </div>

            {!mapReady && (
              <div style={{ position: "absolute", inset: 0, background: "rgba(242,248,245,0.92)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 28 }}>🗺️</div>
                  <div style={{ fontSize: 12, color: P.g100, fontWeight: 600, marginTop: 6 }}>Chargement…</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Transport selection (3 cards Uber-style) ── */}
        <div className="stagger-4" style={{ marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, padding: "0 4px" }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: P.k90, letterSpacing: -0.2 }}>Choisir le transport</span>
            <span style={{ fontSize: 11, color: P.k30, fontWeight: 500 }}>{transportModes.length} options</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {transportModes.map((m) => {
              const sel = selectedMode === m.id;
              return (
                <button key={m.id} onClick={() => setSelectedMode(m.id)} style={{
                  background: sel ? "#fff" : "rgba(255,255,255,0.55)",
                  border: sel ? `2px solid ${m.color}` : "2px solid rgba(0,0,0,0.05)",
                  borderRadius: 18,
                  padding: "14px 8px 12px",
                  cursor: "pointer",
                  fontFamily: "inherit",
                  position: "relative",
                  transition: "all 0.22s cubic-bezier(0.34,1.56,0.64,1)",
                  boxShadow: sel ? `0 8px 24px ${m.color}25, inset 0 1px 0 rgba(255,255,255,0.95)` : "0 2px 8px rgba(0,0,0,0.04)",
                  textAlign: "center",
                }}>
                  <div style={{
                    width: 44,
                    height: 44,
                    margin: "0 auto 6px",
                    borderRadius: 14,
                    background: sel ? `linear-gradient(135deg,${m.color}20,${m.color}08)` : "rgba(0,0,0,0.04)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 24,
                    transition: "all 0.22s",
                  }}>
                    {m.emoji}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: P.k90, lineHeight: 1.1 }}>{m.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: m.color, marginTop: 4, letterSpacing: -0.3, fontVariantNumeric: "tabular-nums" }}>
                    {m.min} <span style={{ fontSize: 9, fontWeight: 600, color: P.k50 }}>min</span>
                  </div>
                  <div style={{ fontSize: 9, color: P.k30, marginTop: 2, fontWeight: 500 }}>{m.price} DA</div>
                  {sel && (
                    <div style={{ position: "absolute", top: 6, right: 6, width: 18, height: 18, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 2px 6px ${m.color}40` }}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Selected trip summary card ── */}
        <div className="stagger-5" style={{
          background: "#fff",
          borderRadius: 20,
          padding: "14px 16px",
          marginBottom: 12,
          border: "1px solid rgba(0,0,0,0.06)",
          boxShadow: "0 4px 14px rgba(0,0,0,0.05)",
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}>
          <div style={{
            width: 44, height: 44,
            borderRadius: 14,
            background: `linear-gradient(135deg,${selectedDef.color}25,${selectedDef.color}08)`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22,
            flexShrink: 0,
          }}>
            {selectedDef.emoji}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: P.k90 }}>{selectedDef.label} {selectedDef.line}</div>
            <div style={{ fontSize: 11, color: P.k50, marginTop: 1 }}>Prochain dans <b style={{ color: selectedDef.color }}>{selectedDef.min} min</b> · ~18 min de trajet</div>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: P.k90, letterSpacing: -0.3, lineHeight: 1 }}>{selectedDef.price}</div>
            <div style={{ fontSize: 9, color: P.k30, fontWeight: 500 }}>DA</div>
          </div>
        </div>

        {/* ── Big CTA button (Uber-style) ── */}
        <button
          onClick={() => onGoTab?.("achats")}
          className="stagger-6"
          style={{
            width: "100%",
            padding: "17px 20px",
            background: `linear-gradient(135deg,${P.g100} 0%,${P.g80} 100%)`,
            color: "#fff",
            border: "none",
            borderRadius: 999,
            fontSize: 15,
            fontWeight: 800,
            cursor: "pointer",
            fontFamily: "inherit",
            boxShadow: `0 14px 36px rgba(10,104,71,0.36), inset 0 1px 0 rgba(255,255,255,0.18)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            letterSpacing: -0.3,
          }}
        >
          <span>Réserver ce trajet · {selectedDef.price} DA</span>
          <span style={{
            width: 26, height: 26,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.22)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 14,
          }}>
            →
          </span>
        </button>
      </div>
      {Sheets}
    </div>
  );
}
