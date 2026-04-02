import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Milk from "./pages/Milk";
import Maid from "./pages/Maid";
import Periods from "./pages/Periods";
import Savings from "./pages/Savings";
import Grocery from "./pages/Grocery";
import Bills from "./pages/Bills";
import Garden from "./pages/Garden";
import Sidebar from "./components/Sidebar";
import BottomNav from "./components/BottomNav";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import { Icon } from "./components/Icons";
import "./App.css";

function LeafIcon({ size = 17 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}

const PAGE_TITLES = {
  dashboard: "Home",     expenses: "Expenses",
  savings:   "Savings",  milk:     "Milk Delivery",
  maid:      "Maid",     periods:  "Health",
  grocery:   "Grocery",  bills:    "Bills",
  garden:    "Garden",
};

const PAGE_ICONS = {
  dashboard: Icon.LayoutDash, expenses: Icon.Wallet,
  savings:   Icon.PiggyBank,  milk:     Icon.Milk,
  maid:      Icon.Broom,      periods:  Icon.Flower,
  grocery:   Icon.ShoppingCart, bills:  Icon.Bell,
  garden:    LeafIcon,
};

export default function App() {
  const [isLoggedIn, setIsLoggedIn]   = useState(false);
  const [activePage, setActivePage]   = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile]       = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("vv_token");
    if (token) setIsLoggedIn(true);
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener("resize", check);
    const params = new URLSearchParams(window.location.search);
    const page = params.get("page");
    if (page && PAGE_TITLES[page]) setActivePage(page);
    return () => window.removeEventListener("resize", check);
  }, []);

  const handleLogin  = () => setIsLoggedIn(true);
  const handleLogout = () => { localStorage.removeItem("vv_token"); setIsLoggedIn(false); };

  if (!isLoggedIn) return <Login onLogin={handleLogin} />;

  const pages = {
    dashboard: <Dashboard />, expenses: <Expenses />,
    savings:   <Savings />,   milk:     <Milk />,
    maid:      <Maid />,      periods:  <Periods />,
    grocery:   <Grocery />,   bills:    <Bills />,
    garden:    <Garden />,
  };

  const ActivePageIcon = PAGE_ICONS[activePage] || Icon.LayoutDash;

  return (
    <div className={`app-shell ${sidebarOpen ? "sidebar-open" : "sidebar-closed"} ${isMobile ? "is-mobile" : ""}`}>
      {!isMobile && (
        <Sidebar
          activePage={activePage}
          setActivePage={setActivePage}
          onLogout={handleLogout}
          isOpen={sidebarOpen}
          toggleSidebar={() => setSidebarOpen(o => !o)}
        />
      )}

      <main className={`main-content ${isMobile ? "mobile-main" : ""}`}>
        {isMobile && (
          <div className="mobile-topbar">
            <div className="mobile-logo">
              <span style={{ fontFamily:"'Italiana',serif", fontSize:"1rem", color:"white", letterSpacing:"0.5px" }}>VV</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", flex:1 }}>
              <ActivePageIcon size={16} style={{ color:"var(--blush-400)", flexShrink:0 }} />
              <span className="mobile-page-title">{PAGE_TITLES[activePage]}</span>
            </div>
            <button className="mobile-logout" onClick={handleLogout}
              style={{ display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Icon.LogOut size={17} />
            </button>
          </div>
        )}

        <div className={`page-wrapper ${isMobile ? "mobile-page-wrapper" : ""}`}>
          {pages[activePage]}
        </div>
      </main>

      {isMobile && <BottomNav activePage={activePage} setActivePage={setActivePage} />}
      <PWAInstallPrompt />
    </div>
  );
}