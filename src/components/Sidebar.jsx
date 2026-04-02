import { Icon } from "./Icons";

// Inline leaf icon since it's not in Icon library
function LeafIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}

const NAV = [
  { id:"dashboard", IconComp:Icon.LayoutDash,   label:"Dashboard",     section:"Overview" },
  { id:"expenses",  IconComp:Icon.Wallet,        label:"Expenses",      section:"Finance"  },
  { id:"savings",   IconComp:Icon.PiggyBank,     label:"Savings",       section:null       },
  { id:"bills",     IconComp:Icon.Bell,          label:"Bill Reminders",section:null       },
  { id:"milk",      IconComp:Icon.Milk,          label:"Milk Delivery", section:"Home"     },
  { id:"maid",      IconComp:Icon.Broom,         label:"Maid",          section:null       },
  { id:"grocery",   IconComp:Icon.ShoppingCart,  label:"Grocery List",  section:null       },
  { id:"garden",    IconComp:LeafIcon,           label:"Garden",        section:null       },
  { id:"periods",   IconComp:Icon.Flower,        label:"Health Tracker",section:"Varsha"  },
];

export default function Sidebar({ activePage, setActivePage, onLogout, isOpen, toggleSidebar }) {
  let lastSection = null;
  return (
    <aside className={`sidebar ${isOpen ? "" : "closed"}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">VV</div>
        <div className="sidebar-brand">
          <div className="sidebar-title">VV Home</div>
          <div className="sidebar-sub">Family Dashboard</div>
        </div>
        <button className="sidebar-toggle" onClick={toggleSidebar} title="Toggle sidebar">
          {isOpen ? <Icon.ChevronLeft /> : <Icon.ChevronRight />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV.map(item => {
          const showSection = item.section && item.section !== lastSection;
          if (item.section) lastSection = item.section;
          return (
            <div key={item.id}>
              {showSection && <div className="nav-section-label">{item.section}</div>}
              <button
                className={`nav-item ${activePage === item.id ? "active" : ""}`}
                onClick={() => setActivePage(item.id)}
                title={item.label}>
                <span className="nav-icon"><item.IconComp size={18} /></span>
                <span className="nav-label">{item.label}</span>
              </button>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-pill">
          <div className="user-avatar">V&V</div>
          <div style={{ overflow:"hidden" }}>
            <div className="user-name">Vikas & Varsha</div>
            <div className="user-role">Family Account</div>
          </div>
        </div>
        <button className="logout-btn" onClick={onLogout}>
          <Icon.LogOut size={16} />
          <span className="nav-label">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}