"use client";

import { useState, FormEvent } from "react";
import { P } from "../data/transit";
import { getSupabaseClient, createProfile } from "../lib/supabase";

type AuthMode = "login" | "register";

export default function AuthScreen({ onAuthSuccess }: { onAuthSuccess: () => void }) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [focusField, setFocusField] = useState<string | null>(null);

  const isRegister = mode === "register";

  // Password strength score (0-3)
  const strength = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 10) s++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return Math.min(3, Math.floor(s / 1.7));
  })();
  const strengthLabel = ["", "Faible", "Moyen", "Fort"][strength];
  const strengthColor = ["", "#E29A3D", "#D4AF37", P.g100][strength];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const sb = getSupabaseClient();
    if (!sb) {
      setError("Service indisponible. Vérifiez votre connexion.");
      setLoading(false);
      return;
    }

    try {
      if (isRegister) {
        const { data, error: signUpError } = await sb.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (signUpError) throw signUpError;

        if (data.user) {
          try {
            await createProfile({
              id: data.user.id,
              name: name || email.split("@")[0],
              email,
              premium: false,
              avatar_url: null,
              created_at: new Date().toISOString(),
            });
          } catch {}
          if (data.session) {
            onAuthSuccess();
          } else {
            setMessage("Compte créé ! Vérifiez votre email pour confirmer.");
            setMode("login");
          }
        }
      } else {
        const { error: signInError } = await sb.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        onAuthSuccess();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Une erreur est survenue.";
      if (/fetch|network|load/i.test(msg)) {
        setError("Connexion impossible. Vérifiez votre internet.");
      } else if (/invalid.*credentials|invalid.*login/i.test(msg)) {
        setError("Email ou mot de passe incorrect.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMagicLink = async () => {
    if (!email.trim()) {
      setError("Entrez votre email pour recevoir un lien.");
      return;
    }
    setLoading(true);
    setError(null);
    setMessage(null);
    const sb = getSupabaseClient();
    if (!sb) {
      setError("Service indisponible.");
      setLoading(false);
      return;
    }
    const { error: e } = await sb.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true },
    });
    if (e) setError(e.message);
    else setMessage("✨ Lien magique envoyé ! Vérifiez votre boîte mail.");
    setLoading(false);
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      setError("Service indisponible.");
      setLoading(false);
      return;
    }
    const { error: e } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: typeof window !== "undefined" ? window.location.origin : undefined },
    });
    if (e) setError(e.message);
    setLoading(false);
  };

  const fieldFloating = (field: string, value: string) => focusField === field || value.length > 0;

  return (
    <div
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 20px",
        position: "relative",
        fontFamily: "'DM Sans', sans-serif",
        background: "linear-gradient(160deg,#f2f8f5 0%,#fafffe 30%,#f5f7f6 65%,#eef5f1 100%)",
        overflow: "hidden",
      }}
    >
      {/* Animated background blobs */}
      <div className="blob-1" aria-hidden style={{ position: "absolute", top: -100, right: -100, width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(10,104,71,0.13) 0%, transparent 65%)", filter: "blur(60px)", pointerEvents: "none" }} />
      <div className="blob-2" aria-hidden style={{ position: "absolute", bottom: -80, left: -80, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle, rgba(16,163,127,0.10) 0%, transparent 65%)", filter: "blur(50px)", pointerEvents: "none" }} />
      <div className="blob-3" aria-hidden style={{ position: "absolute", top: "30%", left: "60%", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(10,104,71,0.06) 0%, transparent 65%)", filter: "blur(40px)", pointerEvents: "none" }} />

      {/* Subtle dot grid */}
      <div className="dot-grid" aria-hidden style={{ position: "absolute", inset: 0, opacity: 0.45, maskImage: "radial-gradient(circle at center, black 40%, transparent 75%)", WebkitMaskImage: "radial-gradient(circle at center, black 40%, transparent 75%)", pointerEvents: "none" }} />

      {/* Floating transit emojis */}
      <div aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", opacity: 0.55 }}>
        <span className="float-1" style={{ position: "absolute", top: "12%", left: "8%", fontSize: 22, filter: "grayscale(0.3)" }}>🚃</span>
        <span className="float-2" style={{ position: "absolute", top: "22%", right: "10%", fontSize: 20 }}>🚇</span>
        <span className="float-3" style={{ position: "absolute", bottom: "20%", left: "12%", fontSize: 22 }}>🚌</span>
        <span className="float-4" style={{ position: "absolute", bottom: "14%", right: "12%", fontSize: 24 }}>🚡</span>
      </div>

      {/* Brand mark with rotating conic ring */}
      <div style={{ textAlign: "center", marginBottom: 28, position: "relative", zIndex: 2 }}>
        <div style={{ position: "relative", display: "inline-block", marginBottom: 14 }}>
          {/* Conic gradient ring */}
          <div className="logo-ring" aria-hidden style={{
            position: "absolute",
            inset: -5,
            borderRadius: 26,
            background: `conic-gradient(from 0deg, ${P.g100}, ${P.g80}, ${P.g100} 50%, ${P.g80}, ${P.g100})`,
            filter: "blur(8px)",
            opacity: 0.6,
          }} />
          {/* Logo */}
          <div style={{
            position: "relative",
            width: 72,
            height: 72,
            borderRadius: 22,
            background: `linear-gradient(135deg,${P.g100} 0%,${P.g80} 100%)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 32,
            fontWeight: 900,
            color: "#fff",
            boxShadow: `0 16px 48px rgba(10,104,71,0.40), inset 0 1px 0 rgba(255,255,255,0.25)`,
            letterSpacing: -1,
          }}>
            S
          </div>
        </div>
        <div style={{
          fontSize: 32,
          fontWeight: 900,
          color: P.k90,
          letterSpacing: -1,
          background: `linear-gradient(135deg,${P.k90} 0%,${P.g100} 100%)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}>
          Safar
        </div>
        <div style={{ fontSize: 12, color: P.k50, marginTop: 4, letterSpacing: 0.3, fontWeight: 500 }}>
          Transport intelligent · Oran 🇩🇿
        </div>
      </div>

      {/* Auth Card */}
      <div
        style={{
          width: "100%",
          maxWidth: 410,
          padding: "26px 24px 22px",
          position: "relative",
          zIndex: 2,
          background: "rgba(255,255,255,0.78)",
          backdropFilter: "blur(40px) saturate(200%)",
          WebkitBackdropFilter: "blur(40px) saturate(200%)",
          border: "1px solid rgba(255,255,255,0.85)",
          borderRadius: 26,
          boxShadow: `0 20px 60px rgba(0,0,0,0.10), 0 4px 12px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.95)`,
        }}
      >
        {/* Mode switcher — sliding pill */}
        <div className="mode-track" style={{ display: "flex", padding: 4, background: "rgba(0,0,0,0.04)", borderRadius: 14, marginBottom: 22, position: "relative" }}>
          <div className="mode-pill" style={{ left: isRegister ? "calc(50%)" : 4 }} />
          <button
            type="button"
            onClick={() => { setMode("login"); setError(null); setMessage(null); }}
            style={{
              flex: 1,
              padding: "10px 0",
              border: "none",
              background: "transparent",
              color: !isRegister ? "#fff" : P.k50,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              position: "relative",
              zIndex: 1,
              transition: "color 0.3s",
              letterSpacing: -0.2,
            }}
          >
            Connexion
          </button>
          <button
            type="button"
            onClick={() => { setMode("register"); setError(null); setMessage(null); }}
            style={{
              flex: 1,
              padding: "10px 0",
              border: "none",
              background: "transparent",
              color: isRegister ? "#fff" : P.k50,
              fontSize: 14,
              fontWeight: 700,
              cursor: "pointer",
              fontFamily: "inherit",
              position: "relative",
              zIndex: 1,
              transition: "color 0.3s",
              letterSpacing: -0.2,
            }}
          >
            Inscription
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Name field (register only) */}
          {isRegister && (
            <FloatingInput
              label="Nom complet"
              value={name}
              onChange={setName}
              floating={fieldFloating("name", name)}
              onFocus={() => setFocusField("name")}
              onBlur={() => setFocusField(null)}
              icon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={P.k50} strokeWidth="1.8" strokeLinecap="round">
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21v-1a8 8 0 0116 0v1" />
                </svg>
              }
            />
          )}

          {/* Email field */}
          <FloatingInput
            type="email"
            label="Adresse email"
            value={email}
            onChange={setEmail}
            floating={fieldFloating("email", email)}
            onFocus={() => setFocusField("email")}
            onBlur={() => setFocusField(null)}
            required
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={P.k50} strokeWidth="1.8" strokeLinecap="round">
                <rect x="2" y="4" width="20" height="16" rx="3" />
                <path d="M2 7l10 7 10-7" />
              </svg>
            }
          />

          {/* Password field with show/hide */}
          <div style={{ position: "relative", marginBottom: isRegister && password ? 6 : 18 }}>
            <FloatingInput
              type={showPwd ? "text" : "password"}
              label="Mot de passe"
              value={password}
              onChange={setPassword}
              floating={fieldFloating("password", password)}
              onFocus={() => setFocusField("password")}
              onBlur={() => setFocusField(null)}
              required
              minLength={6}
              icon={
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={P.k50} strokeWidth="1.8" strokeLinecap="round">
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 018 0v4" />
                </svg>
              }
              rightAdornment={
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  aria-label={showPwd ? "Cacher" : "Afficher"}
                  style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, color: P.k50, display: "flex", alignItems: "center" }}
                >
                  {showPwd ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              }
            />
          </div>

          {/* Password strength meter (register only) */}
          {isRegister && password && (
            <div style={{ marginBottom: 18, padding: "0 2px" }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 5 }}>
                {[1, 2, 3].map((i) => (
                  <div key={i} className={`strength-bar ${strength >= i ? "on" : ""}`}>
                    <span style={{ background: strengthColor }} />
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 10, color: P.k50, fontWeight: 600, letterSpacing: 0.3 }}>
                {strength === 0 ? "" : `Sécurité : ${strengthLabel}`}
              </div>
            </div>
          )}

          {/* Error / Message */}
          {error && (
            <div style={{
              background: "linear-gradient(135deg,rgba(239,68,68,0.08),rgba(239,68,68,0.04))",
              border: "1px solid rgba(239,68,68,0.20)",
              borderRadius: 12,
              padding: "11px 13px",
              fontSize: 12,
              color: "#B91C1C",
              marginBottom: 14,
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontWeight: 500,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <circle cx="12" cy="16" r="0.5" fill="#B91C1C" />
              </svg>
              {error}
            </div>
          )}

          {message && (
            <div style={{
              background: `linear-gradient(135deg,${P.g10},${P.g20})`,
              border: P.gBrd,
              borderRadius: 12,
              padding: "11px 13px",
              fontSize: 12,
              color: P.g100,
              marginBottom: 14,
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontWeight: 500,
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={P.g100} strokeWidth="2" strokeLinecap="round" style={{ flexShrink: 0 }}>
                <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              {message}
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "15px",
              background: loading ? P.k08 : `linear-gradient(135deg,${P.g100} 0%,${P.g80} 100%)`,
              color: loading ? P.k30 : "#fff",
              border: "none",
              borderRadius: 14,
              fontSize: 15,
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: "inherit",
              boxShadow: loading ? "none" : `0 12px 32px rgba(10,104,71,0.32), inset 0 1px 0 rgba(255,255,255,0.18)`,
              transition: "all 0.3s cubic-bezier(0.34,1.56,0.64,1)",
              letterSpacing: -0.2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {loading ? (
              <>
                <Spinner />
                <span>Connexion en cours…</span>
              </>
            ) : (
              <>
                <span>{isRegister ? "Créer mon compte" : "Se connecter"}</span>
                <span style={{ fontSize: 17 }}>→</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "20px 0 16px" }}>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, transparent, rgba(0,0,0,0.10), transparent)" }} />
          <span style={{ fontSize: 10, color: P.k30, fontWeight: 600, letterSpacing: 1.2, textTransform: "uppercase" }}>ou</span>
          <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg, transparent, rgba(0,0,0,0.10), transparent)" }} />
        </div>

        {/* Social buttons grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={loading}
            style={socialBtnStyle(loading)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Google</span>
          </button>
          <button
            type="button"
            onClick={handleMagicLink}
            disabled={loading}
            style={socialBtnStyle(loading)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={P.g100} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 1l-2 2 2 2M9 23l2-2-2-2M5 5l2-2-2-2M19 19l-2 2 2 2"/>
              <path d="M7 7h10v10H7z" stroke={P.g100} strokeWidth="1.5"/>
            </svg>
            <span>Lien magique</span>
          </button>
        </div>

        {/* Legal */}
        <div style={{ fontSize: 10, color: P.k30, textAlign: "center", marginTop: 18, lineHeight: 1.5 }}>
          {isRegister ? (
            <>En créant un compte, vous acceptez nos<br /><span style={{ color: P.g100, fontWeight: 600 }}>conditions d&apos;utilisation</span> et notre <span style={{ color: P.g100, fontWeight: 600 }}>confidentialité</span></>
          ) : (
            <>Mot de passe oublié ? <span style={{ color: P.g100, fontWeight: 600, cursor: "pointer" }}>Récupérer</span></>
          )}
        </div>
      </div>

      {/* Footer */}
      <div style={{ fontSize: 10, color: P.k30, marginTop: 22, textAlign: "center", position: "relative", zIndex: 2, letterSpacing: 0.3 }}>
        🔒 Chiffré · Powered by Supabase · © 2026
      </div>
    </div>
  );
}

// ── Floating Label Input ──────────────────────────
function FloatingInput({
  type = "text", label, value, onChange, floating, onFocus, onBlur, required, minLength, icon, rightAdornment,
}: {
  type?: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  floating: boolean;
  onFocus: () => void;
  onBlur: () => void;
  required?: boolean;
  minLength?: number;
  icon?: React.ReactNode;
  rightAdornment?: React.ReactNode;
}) {
  return (
    <div style={{
      position: "relative",
      marginBottom: 14,
      background: "rgba(255,255,255,0.65)",
      border: floating ? `1.5px solid ${P.g100}` : "1.5px solid rgba(0,0,0,0.08)",
      borderRadius: 14,
      transition: "border-color 0.2s, box-shadow 0.2s",
      boxShadow: floating ? `0 0 0 4px ${P.g10}` : "none",
      display: "flex",
      alignItems: "center",
      paddingLeft: icon ? 12 : 0,
    }}>
      {icon && <div style={{ flexShrink: 0, opacity: floating ? 1 : 0.55, transition: "opacity 0.2s" }}>{icon}</div>}
      <div style={{ position: "relative", flex: 1 }}>
        <label className={`floating-label ${floating ? "is-floating" : ""}`} style={{
          fontSize: 14,
          color: floating ? P.g100 : P.k50,
          fontWeight: floating ? 600 : 500,
          left: 12,
          top: floating ? 4 : 16,
          background: floating ? "rgba(255,255,255,0.92)" : "transparent",
          padding: floating ? "0 6px" : 0,
          borderRadius: 4,
        }}>
          {label}
        </label>
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          required={required}
          minLength={minLength}
          style={{
            width: "100%",
            padding: "16px 12px 14px",
            background: "transparent",
            border: "none",
            outline: "none",
            fontSize: 14,
            color: P.k90,
            fontFamily: "inherit",
            fontWeight: 500,
          }}
        />
      </div>
      {rightAdornment && <div style={{ flexShrink: 0, paddingRight: 8 }}>{rightAdornment}</div>}
    </div>
  );
}

// ── Inline spinner ────────────────────────────────
function Spinner() {
  return (
    <>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ animation: "ringSpin 0.9s linear infinite" }}>
        <circle cx="12" cy="12" r="9" stroke="rgba(0,0,0,0.10)" strokeWidth="3" />
        <path d="M21 12a9 9 0 00-9-9" stroke={P.g100} strokeWidth="3" strokeLinecap="round" />
      </svg>
    </>
  );
}

const socialBtnStyle = (loading: boolean): React.CSSProperties => ({
  padding: "12px",
  background: "rgba(255,255,255,0.85)",
  backdropFilter: "blur(12px)",
  WebkitBackdropFilter: "blur(12px)",
  border: "1px solid rgba(0,0,0,0.08)",
  borderRadius: 13,
  fontSize: 13,
  fontWeight: 600,
  color: P.k90,
  cursor: loading ? "not-allowed" : "pointer",
  fontFamily: "inherit",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  transition: "all 0.2s",
  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
});
