import { useState } from "react";
import { Icon } from "../components/Icons";
import "./Login.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080/api";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        setError("Invalid credentials. Please try again.");
        return;
      }

      const data = await res.json();
      localStorage.setItem("vv_token", data.token);
      onLogin();
    } catch (err) {
      // Fallback to local check if backend is sleeping/unreachable
      if (username === "varshvik" && password === "varshvik@123") {
        localStorage.setItem("vv_token", "local_token");
        onLogin();
      } else {
        setError("Unable to connect. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root">
      <div className="login-blob b1" />
      <div className="login-blob b2" />
      <div className="login-blob b3" />

      <div className="login-card">
        <div className="login-logo">
          <span className="login-logo-text">VV</span>
        </div>

        <h1 className="login-heading">Welcome Home</h1>
        <p className="login-subheading">Your family's little corner</p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="login-field">
            <label className="login-label">Username</label>
            <div className="login-input-wrap">
              <span className="login-input-icon"><Icon.User size={16} /></span>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="varshvik"
                required
                autoComplete="username"
                className="login-input"
              />
            </div>
          </div>

          <div className="login-field">
            <label className="login-label">Password</label>
            <div className="login-input-wrap">
              <span className="login-input-icon"><Icon.Lock size={16} /></span>
              <input
                type={showPass ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••"
                required
                autoComplete="current-password"
                className="login-input"
              />
              <button type="button" className="login-eye" onClick={() => setShowPass(p => !p)}>
                {showPass ? <Icon.EyeOff size={16} /> : <Icon.Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="login-error">
              <Icon.AlertCircle size={15} /> {error}
            </div>
          )}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading
              ? <span className="login-spinner" />
              : <><Icon.Sparkles size={16} /> Sign In</>
            }
          </button>
        </form>

        <div className="login-footer">
          <Icon.Heart size={13} style={{ color: "var(--blush-400)" }} />
          <span>Made with love for Vikas & Varsha</span>
          <Icon.Heart size={13} style={{ color: "var(--blush-400)" }} />
        </div>
      </div>
    </div>
  );
}