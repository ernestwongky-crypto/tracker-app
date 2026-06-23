import { useState } from "react";
import { auth } from "./firebase";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { Lock } from "lucide-react";

const C = {
  bg1: "#161A24", bg2: "#212A3B",
  surface: "#252D40", surfaceHi: "#2E3850",
  line: "#333D52",
  ink: "#ECEAE3", dim: "#9AA3B7", faint: "#6A748C",
};
const JADE = "#5FB98B";
const GOLD = "#E7B45A";
const FLAME = "#FF8246";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      let msg = "Authentication failed";
      if (err.code === "auth/email-already-in-use") msg = "Email already in use";
      else if (err.code === "auth/invalid-email") msg = "Invalid email";
      else if (err.code === "auth/weak-password") msg = "Password too weak (min 6 chars)";
      else if (err.code === "auth/user-not-found") msg = "User not found";
      else if (err.code === "auth/wrong-password") msg = "Wrong password";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: C.bg1,
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: '"Inter", sans-serif',
      color: C.ink,
      padding: 20,
    }}>
      <div style={{
        width: "100%",
        maxWidth: 400,
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 56,
            height: 56,
            borderRadius: 12,
            background: "#1F423B",
            border: `1px solid ${JADE}`,
            marginBottom: 16,
          }}>
            <Lock size={28} color={JADE} strokeWidth={1.8} />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Daily Ledger</h1>
          <p style={{ fontSize: 13, color: C.dim }}>Track your habits. Build your life.</p>
        </div>

        {/* Form */}
        <form onSubmit={handleAuth} style={{
          background: C.surface,
          border: `1px solid ${C.line}`,
          borderRadius: 14,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}>
          {/* Mode toggle */}
          <div style={{
            display: "flex",
            background: C.surfaceHi,
            borderRadius: 10,
            padding: 4,
            marginBottom: 8,
          }}>
            {[
              { id: "login", label: "Sign In" },
              { id: "signup", label: "Create Account" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => { setMode(m.id); setError(""); }}
                style={{
                  flex: 1,
                  background: mode === m.id ? JADE : "transparent",
                  border: "none",
                  borderRadius: 8,
                  color: mode === m.id ? "#fff" : C.dim,
                  fontSize: 12,
                  fontWeight: 700,
                  padding: 8,
                  cursor: "pointer",
                  transition: "all .2s ease",
                }}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Email input */}
          <div>
            <label style={{ display: "block", fontSize: 11, color: C.faint, marginBottom: 6, fontWeight: 600 }}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{
                width: "100%",
                boxSizing: "border-box",
                background: C.surfaceHi,
                border: `1px solid ${C.line}`,
                borderRadius: 9,
                padding: "10px 12px",
                color: C.ink,
                fontSize: 13,
                outline: "none",
              }}
            />
          </div>

          {/* Password input */}
          <div>
            <label style={{ display: "block", fontSize: 11, color: C.faint, marginBottom: 6, fontWeight: 600 }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
              style={{
                width: "100%",
                boxSizing: "border-box",
                background: C.surfaceHi,
                border: `1px solid ${C.line}`,
                borderRadius: 9,
                padding: "10px 12px",
                color: C.ink,
                fontSize: 13,
                outline: "none",
              }}
            />
          </div>

          {/* Error message */}
          {error && (
            <div style={{
              background: "rgba(226, 85, 46, 0.1)",
              border: `1px solid ${FLAME}`,
              borderRadius: 9,
              padding: 10,
              fontSize: 12,
              color: FLAME,
            }}>
              {error}
            </div>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            style={{
              background: JADE,
              border: "none",
              borderRadius: 9,
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              padding: "12px 16px",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.7 : 1,
              transition: "opacity .2s ease",
              marginTop: 6,
            }}
          >
            {loading ? "Loading…" : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        {/* Info text */}
        <div style={{
          textAlign: "center",
          fontSize: 12,
          color: C.faint,
          lineHeight: 1.6,
        }}>
          {mode === "login" ? (
            <>
              Don't have an account? <button onClick={() => setMode("signup")} style={{ background: "none", border: "none", color: GOLD, cursor: "pointer", fontWeight: 700 }}>Sign up</button>
            </>
          ) : (
            <>
              Already have an account? <button onClick={() => setMode("login")} style={{ background: "none", border: "none", color: GOLD, cursor: "pointer", fontWeight: 700 }}>Sign in</button>
            </>
          )}
        </div>

        {/* Privacy note */}
        <div style={{
          fontSize: 10,
          color: C.faint,
          textAlign: "center",
          paddingTop: 12,
          borderTop: `1px solid ${C.line}`,
        }}>
          Your data is encrypted and stored securely in Firebase. We never share your information.
        </div>
      </div>
    </div>
  );
}