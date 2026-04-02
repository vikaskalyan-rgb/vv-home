import { useState, useEffect } from "react";

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    // Check if already installed as PWA
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
      return;
    }

    // Detect iOS
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
    setIsIOS(ios);

    // Dismissed before?
    const dismissed = localStorage.getItem("vv_pwa_dismissed");
    if (dismissed) return;

    if (ios) {
      // Show iOS guide after 3s
      setTimeout(() => setShowBanner(true), 3000);
    } else {
      window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        setDeferredPrompt(e);
        setTimeout(() => setShowBanner(true), 3000);
      });
    }

    window.addEventListener("appinstalled", () => {
      setInstalled(true);
      setShowBanner(false);
    });
  }, []);

  const handleInstall = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setInstalled(true);
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  const dismiss = () => {
    setShowBanner(false);
    localStorage.setItem("vv_pwa_dismissed", "1");
  };

  if (installed || !showBanner) return null;

  return (
    <>
      {/* Install Banner */}
      <div style={{
        position: "fixed",
        bottom: "1.5rem",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 3000,
        width: "min(92vw, 400px)",
        background: "linear-gradient(135deg, #2d2420, #3d2c27)",
        borderRadius: 20,
        padding: "1.2rem 1.4rem",
        boxShadow: "0 20px 60px rgba(45,36,32,0.45)",
        display: "flex",
        alignItems: "center",
        gap: "1rem",
        animation: "slideUpIn 0.4s cubic-bezier(0.4,0,0.2,1)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{
          width: 48, height: 48,
          background: "linear-gradient(135deg, #e8917e, #d4a853)",
          borderRadius: 14,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "1.3rem", flexShrink: 0,
          boxShadow: "0 4px 15px rgba(232,145,126,0.4)"
        }}>VV</div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ color: "white", fontWeight: 600, fontSize: "0.92rem", marginBottom: "0.15rem" }}>
            Add VV Home to your phone 📱
          </div>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.78rem" }}>
            {isIOS ? "Tap Share → Add to Home Screen" : "Install for quick access, works offline too!"}
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
          <button onClick={handleInstall} style={{
            background: "linear-gradient(135deg, #e8917e, #c96a50)",
            border: "none", color: "white",
            padding: "0.5rem 0.9rem",
            borderRadius: 10, cursor: "pointer",
            fontSize: "0.82rem", fontWeight: 600,
            boxShadow: "0 4px 12px rgba(232,145,126,0.4)",
            whiteSpace: "nowrap"
          }}>
            {isIOS ? "How?" : "Install"}
          </button>
          <button onClick={dismiss} style={{
            background: "rgba(255,255,255,0.1)", border: "none",
            color: "rgba(255,255,255,0.6)", width: 32, height: 32,
            borderRadius: 8, cursor: "pointer", fontSize: "0.9rem",
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>✕</button>
        </div>
      </div>

      {/* iOS Step-by-step guide */}
      {showIOSGuide && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(45,36,32,0.7)",
          backdropFilter: "blur(8px)",
          zIndex: 4000,
          display: "flex", alignItems: "flex-end", justifyContent: "center",
          padding: "1rem"
        }} onClick={() => setShowIOSGuide(false)}>
          <div style={{
            background: "#fdf8f3",
            borderRadius: 24, padding: "2rem",
            width: "100%", maxWidth: 420,
            animation: "scaleIn 0.3s ease",
            marginBottom: "1rem"
          }} onClick={e => e.stopPropagation()}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📱</div>
              <div style={{ fontFamily: "Playfair Display, serif", fontSize: "1.3rem", fontWeight: 700, color: "#2d2420" }}>
                Add to iPhone Home Screen
              </div>
            </div>
            {[
              { step: "1", icon: "⬆️", text: 'Tap the Share button at the bottom of Safari' },
              { step: "2", icon: "📋", text: 'Scroll down and tap "Add to Home Screen"' },
              { step: "3", icon: "✅", text: 'Tap "Add" — VV Home will appear on your home screen!' },
            ].map(({ step, icon, text }) => (
              <div key={step} style={{
                display: "flex", alignItems: "center", gap: "1rem",
                padding: "0.9rem 1rem", marginBottom: "0.5rem",
                background: "rgba(232,145,126,0.08)", borderRadius: 14
              }}>
                <div style={{
                  width: 32, height: 32,
                  background: "linear-gradient(135deg, #e8917e, #c96a50)",
                  borderRadius: "50%", color: "white",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontWeight: 700, fontSize: "0.85rem", flexShrink: 0
                }}>{step}</div>
                <div>
                  <span style={{ fontSize: "1.1rem", marginRight: "0.4rem" }}>{icon}</span>
                  <span style={{ fontSize: "0.9rem", color: "#2d2420" }}>{text}</span>
                </div>
              </div>
            ))}
            <button onClick={() => { setShowIOSGuide(false); dismiss(); }} style={{
              width: "100%", marginTop: "1rem",
              padding: "0.85rem",
              background: "linear-gradient(135deg, #e8917e, #c96a50)",
              border: "none", borderRadius: 14, color: "white",
              fontWeight: 600, fontSize: "0.95rem", cursor: "pointer",
              boxShadow: "0 6px 20px rgba(232,145,126,0.35)"
            }}>Got it! 💕</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUpIn {
          from { opacity: 0; transform: translateX(-50%) translateY(30px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.93); }
          to   { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </>
  );
}
