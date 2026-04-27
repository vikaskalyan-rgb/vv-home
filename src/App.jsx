import { useState, useEffect, useRef } from "react";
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
import Album      from "./pages/Album";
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
  cards:     "My Cards",
  notes:     "Notes & Tasks",
  cards:     "Card Wallet",
  album:     "Our Album",
  travel:    "Our Travels",
};

function LeafIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}
function WalkIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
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
  album:     Icon.Camera,
  travel:    Icon.Plane,
  notes:     Icon.FileText,
};

export default function App() {
  const [activePage, setActivePage] = useState("home");
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const page   = params.get("page");
    if (page && (PAGE_TITLES[page] || page === "home")) setActivePage(page);
  }, []);

  // Swipe right to go back (like iOS)
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    // Swipe right: dx > 60px, horizontal (dy < 80px), starts from left edge (< 40px)
    if (dx > 60 && dy < 80 && touchStartX.current < 40 && activePage !== "home") {
      setActivePage("home");
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const isHome = activePage === "home";
  const PageIcon = PAGE_ICONS[activePage];

  const pages = {
    home:      <Home setActivePage={setActivePage} />,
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
    album:     <Album />,
    travel:    <Travel />,
  };

  return (
    <div
      style={{ minHeight: "100dvh", background: "var(--warm-50)", display: "flex", flexDirection: "column" }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top bar */}
      <div style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(253,248,250,0.95)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(240,220,228,0.6)",
        padding: "0.75rem 1.25rem",
        display: "flex", alignItems: "center", gap: "0.75rem",
        minHeight: 56,
      }}>
        {/* Back button or logo */}
        {isHome ? (
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg, var(--blush-400), var(--mauve-deep))",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
          }}>
            <span style={{ fontFamily: "'Italiana',serif", fontSize: "0.95rem", color: "white" }}>VV</span>
          </div>
        ) : (
          <button onClick={() => setActivePage("home")}
            style={{
              width: 36, height: 36, borderRadius: "50%",
              background: "var(--warm-100)", border: "none",
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
              flexShrink: 0, color: "var(--text-soft)",
              transition: "background 0.15s"
            }}>
            <Icon.ChevronLeft size={20} />
          </button>
        )}

        {/* Title */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {isHome ? (
            <span style={{ fontFamily: "'Italiana',serif", fontSize: "1.15rem", color: "var(--text-dark)", letterSpacing: "0.5px" }}>
              VV Home
            </span>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {PageIcon && <PageIcon size={16} style={{ color: "var(--blush-400)", flexShrink: 0 }} />}
              <span style={{ fontFamily: "'Nunito',sans-serif", fontWeight: 700, fontSize: "1rem", color: "var(--text-dark)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {PAGE_TITLES[activePage]}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Page content */}
      <div style={{ flex: 1, overflowY: "auto", padding: isHome ? "0" : "1.25rem 1rem 2rem" }}>
        {pages[activePage] || pages["home"]}
      </div>

      <PWAInstallPrompt />
    </div>
  );
}