import { Icon } from "./Icons";

const NAV = [
  { id: "dashboard", icon: "LayoutDash", label: "Dashboard",    section: "Overview" },
  { id: "expenses",  icon: "Wallet",     label: "Expenses",     section: "Finance"  },
  { id: "savings",   icon: "PiggyBank",  label: "Savings",      section: null       },
  { id: "bills",     icon: "Bell",       label: "Bill Reminders",section: null       },
  { id: "milk",      icon: "Milk",       label: "Milk Delivery",section: "Home"     },
  { id: "maid",      icon: "Broom",      label: "Maid",         section: null       },
  { id: "grocery",   icon: "ShoppingCart",label: "Grocery List", section: null       },
  { id: "periods",   icon: "Flower",     label: "Health Tracker",section: "Varsha"  },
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
          const IconComp = Icon[item.icon];
          const showSection = item.section && item.section !== lastSection;
          if (item.section) lastSection = item.section;
          return (
            <div key={item.id}>
              {showSection && <div className="nav-section-label">{item.section}</div>}
              <button
                className={`nav-item ${activePage === item.id ? "active" : ""}`}
                onClick={() => setActivePage(item.id)}
                title={item.label}>
                <span className="nav-icon">{IconComp && <IconComp />}</span>
                <span className="nav-label">{item.label}</span>
              </button>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div className="user-pill">
          <div className="user-avatar">V&V</div>
          <div style={{ overflow: "hidden" }}>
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