import { useState, useEffect, useRef, useCallback } from "react";
import Home       from "./pages/Home";
import Dashboard  from "./pages/Dashboard";
import Expenses   from "./pages/Expenses";
import Milk       from "./pages/Milk";
import Maid       from "./pages/Maid";
import Periods    from "./pages/Periods";
import Savings    from "./pages/Savings";
import Grocery    from "./pages/Grocery";
import Bills      from "./pages/Bills";
import Garden     from "./pages/Garden";
import Walk       from "./pages/Walk";
import Passwords  from "./pages/Passwords";
import CarWash    from "./pages/CarWash";
import Notes      from "./pages/Notes";
import Cards      from "./pages/Cards";
import Travel     from "./pages/Travel";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import { Icon }   from "./components/Icons";
import "./App.css";

const PAGE_TITLES = {
  dashboard: "Dashboard",   expenses:  "Expenses",
  savings:   "Savings",     milk:      "Milk Delivery",
  maid:      "Maid",        periods:   "Health",
  grocery:   "Grocery",     bills:     "Bills",
  garden:    "Garden",      walk:      "Walks",
  passwords: "Passwords",   carwash:   "Car Wash",
  notes:     "Notes & Tasks",
  cards:     "Card Wallet",
  travel:    "Our Travels",
};

function LeafIcon({ size = 18, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}
function WalkIcon({ size = 18, style = {} }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <circle cx="13" cy="4" r="1"/>
      <path d="M7 21l2-4 3 2 2-8"/>
      <path d="M15 21l-2-8-3 2-2-6"/>
      <path d="M7 11l2-6 3 2 3-2 2 5"/>
    </svg>
  );
}

const PAGE_ICONS = {
  dashboard: Icon.LayoutDash,  expenses: Icon.Wallet,
  savings:   Icon.PiggyBank,   milk:     Icon.Milk,
  maid:      Icon.Broom,       periods:  Icon.Flower,
  grocery:   Icon.ShoppingCart,bills:    Icon.Bell,
  garden:    LeafIcon,         walk:     WalkIcon,
  passwords: Icon.Lock,        carwash:  Icon.Car,
  cards:     Icon.CreditCard,
  travel:    Icon.Plane,
  notes:     Icon.FileText,
};

/* ─── Global scroll-reveal observer ─── */
function useScrollReveal(contentKey) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            // Once revealed, stop watching
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -32px 0px" }
    );

    // Small delay so DOM is painted first
    const timer = setTimeout(() => {
      document
        .querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-scale")
        .forEach((el) => {
          if (!el.classList.contains("visible")) observer.observe(el);
        });
    }, 80);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [contentKey]);
}

/* ─── Page transition wrapper ─── */
function PageTransition({ children, pageKey }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(14px)";
    el.style.filter = "blur(2px)";

    const raf = requestAnimationFrame(() => {
      el.style.transition =
        "opacity 0.45s cubic-bezier(0.0,0.0,0.2,1), transform 0.45s cubic-bezier(0.0,0.0,0.2,1), filter 0.45s cubic-bezier(0.0,0.0,0.2,1)";
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";
      el.style.filter = "blur(0)";
    });

    return () => cancelAnimationFrame(raf);
  }, [pageKey]);

  return (
    <div ref={ref} style={{ minHeight: "100%" }}>
      {children}
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage]   = useState("home");
  const [prevPage,   setPrevPage]     = useState(null);
  const [topbarSolid, setTopbarSolid] = useState(false);
  const [backPressed, setBackPressed] = useState(false);
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const contentRef  = useRef(null);

  // Wire up scroll reveal whenever page changes
  useScrollReveal(activePage);

  // Read ?page= from URL on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page   = params.get("page");
    if (page && (PAGE_TITLES[page] || page === "home")) setActivePage(page);
  }, []);

  // Topbar becomes more opaque on scroll
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => setTopbarSolid(el.scrollTop > 8);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [activePage]);

  // Navigate with tracking for animation direction
  const navigate = useCallback((page) => {
    setPrevPage(activePage);
    setActivePage(page);
    // Scroll content back to top on page change
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }, [activePage]);

  // Back button with animated press feedback
  const handleBack = useCallback(() => {
    setBackPressed(true);
    setTimeout(() => setBackPressed(false), 200);
    navigate("home");
  }, [navigate]);

  // Swipe right from left edge to go home
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    if (dx > 60 && dy < 80 && touchStartX.current < 40 && activePage !== "home") {
      handleBack();
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const isHome    = activePage === "home";
  const PageIcon  = PAGE_ICONS[activePage];

  const pages = {
    home:      <Home setActivePage={navigate} />,
    dashboard: <Dashboard />,
    expenses:  <Expenses />,
    savings:   <Savings />,
    milk:      <Milk />,
    maid:      <Maid />,
    periods:   <Periods />,
    grocery:   <Grocery />,
    bills:     <Bills />,
    garden:    <Garden />,
    walk:      <Walk />,
    passwords: <Passwords />,
    carwash:   <CarWash />,
    notes:     <Notes />,
    cards:     <Cards />,
    travel:    <Travel />,
  };

  return (
    <div
      style={{ minHeight: "100dvh", background: "var(--warm-50)", display: "flex", flexDirection: "column" }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* ── Cinematic Top Bar ── */}
      <div style={{
        position: "sticky",
        top: 0,
        zIndex: 100,
        background: topbarSolid
          ? "rgba(253,248,250,0.97)"
          : "rgba(253,248,250,0.88)",
        backdropFilter: "blur(24px) saturate(1.6)",
        WebkitBackdropFilter: "blur(24px) saturate(1.6)",
        borderBottom: topbarSolid
          ? "1px solid rgba(240,220,228,0.7)"
          : "1px solid rgba(240,220,228,0.35)",
        padding: "0.75rem 1.25rem",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        minHeight: 56,
        transition: "background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease",
        boxShadow: topbarSolid
          ? "0 1px 0 rgba(255,255,255,0.8), 0 2px 12px rgba(196,31,96,0.07)"
          : "none",
        animation: "revealDown 0.5s cubic-bezier(0.0,0.0,0.2,1) both",
      }}>

        {/* Back button / Logo */}
        {isHome ? (
          <div style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "linear-gradient(135deg, var(--blush-400), var(--mauve-deep))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            boxShadow: "0 3px 10px rgba(196,31,96,0.3)",
            animation: "dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
          }}>
            <span style={{ fontFamily: "'Italiana',serif", fontSize: "0.95rem", color: "white" }}>VV</span>
          </div>
        ) : (
          <button
            onClick={handleBack}
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              background: "var(--warm-100)",
              border: "1px solid rgba(196,31,96,0.08)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              color: "var(--text-soft)",
              transition: "all 0.15s cubic-bezier(0.34,1.56,0.64,1)",
              transform: backPressed ? "scale(0.88)" : "scale(1)",
              boxShadow: "0 1px 4px rgba(196,31,96,0.06)",
              animation: "dropIn 0.4s cubic-bezier(0.34,1.56,0.64,1) both",
            }}
          >
            <Icon.ChevronLeft size={20} />
          </button>
        )}

        {/* Title area */}
        <div style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
          {isHome ? (
            <div style={{ animation: "titleReveal 0.6s cubic-bezier(0.77,0,0.175,1) both" }}>
              <span style={{
                fontFamily: "'Italiana',serif",
                fontSize: "1.15rem",
                color: "var(--text-dark)",
                letterSpacing: "0.5px",
              }}>
                VV Home
              </span>
            </div>
          ) : (
            <div
              key={activePage}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                animation: "titleReveal 0.45s cubic-bezier(0.0,0.0,0.2,1) both",
              }}
            >
              {PageIcon && (
                <div style={{
                  flexShrink: 0,
                  color: "var(--blush-400)",
                  animation: "dropIn 0.5s cubic-bezier(0.34,1.56,0.64,1) 0.05s both",
                }}>
                  <PageIcon size={16} />
                </div>
              )}
              <span style={{
                fontFamily: "'Nunito',sans-serif",
                fontWeight: 700,
                fontSize: "1rem",
                color: "var(--text-dark)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}>
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          )}
        </div>

        {/* Topbar right — subtle date on home */}
        {isHome && (
          <div style={{
            fontSize: "0.72rem",
            color: "var(--text-muted)",
            fontFamily: "'Nunito',sans-serif",
            fontWeight: 500,
            letterSpacing: "0.04em",
            animation: "fadeIn 0.6s ease 0.3s both",
            flexShrink: 0,
          }}>
            {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
          </div>
        )}
      </div>

      {/* ── Page Content with cinematic transition ── */}
      <div
        ref={contentRef}
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "hidden",
          padding: isHome ? "0" : "1.25rem 1rem 2rem",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <PageTransition pageKey={activePage}>
          {pages[activePage] ?? pages["home"]}
        </PageTransition>
      </div>

      <PWAInstallPrompt />
    </div>
  );
}