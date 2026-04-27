import { Icon } from "../components/Icons";

function LeafIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}
function WalkIcon({ size = 28 }) {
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

const SECTIONS = [
  {
    title: "Finance",
    color: "var(--blush-500)",
    bg: "rgba(236,89,148,0.07)",
    items: [
      { id:"dashboard",  label:"Dashboard",   Icon: Icon.LayoutDash,  color:"#e85d94", bg:"rgba(236,89,148,0.12)" },
      { id:"expenses",   label:"Expenses",    Icon: Icon.Wallet,      color:"#d44b7e", bg:"rgba(212,75,126,0.1)"  },
      { id:"savings",    label:"Savings",     Icon: Icon.PiggyBank,   color:"#b5376b", bg:"rgba(181,55,107,0.1)"  },
      { id:"bills",      label:"Bills",       Icon: Icon.Bell,        color:"#c44d8a", bg:"rgba(196,77,138,0.1)"  },
    ]
  },
  {
    title: "Home",
    color: "var(--sage-deep)",
    bg: "rgba(107,168,131,0.07)",
    items: [
      { id:"milk",    label:"Milk",      Icon: Icon.Milk,         color:"#5a9a78", bg:"rgba(90,154,120,0.12)"  },
      { id:"maid",    label:"Maid",      Icon: Icon.Broom,        color:"#4a8a68", bg:"rgba(74,138,104,0.1)"   },
      { id:"carwash", label:"Car Wash",  Icon: Icon.Car,          color:"#6aaa88", bg:"rgba(106,170,136,0.1)"  },
      { id:"grocery", label:"Grocery",   Icon: Icon.ShoppingCart, color:"#5a9a78", bg:"rgba(90,154,120,0.1)"   },
    ]
  },
  {
    title: "Health & Wellness",
    color: "var(--mauve-deep)",
    bg: "rgba(196,181,212,0.1)",
    items: [
      { id:"walk",    label:"Walks",    Icon: WalkIcon,      color:"#7b6fa0", bg:"rgba(123,111,160,0.12)" },
      { id:"garden",  label:"Garden",   Icon: LeafIcon,      color:"#5a9a78", bg:"rgba(90,154,120,0.1)"  },
      { id:"periods", label:"Health",   Icon: Icon.Flower,   color:"#c44d8a", bg:"rgba(196,77,138,0.1)"  },
    ]
  },
  {
    title: "Utilities",
    color: "#8a6520",
    bg: "rgba(138,101,32,0.06)",
    items: [
      { id:"notes",     label:"Notes",     Icon: Icon.FileText,   color:"#7a5510", bg:"rgba(138,101,32,0.1)"  },
      { id:"passwords", label:"Passwords", Icon: Icon.Lock,       color:"#6a4500", bg:"rgba(106,69,0,0.1)"    },
      { id:"cards",     label:"My Cards",  Icon: Icon.CreditCard, color:"#1a6b4a", bg:"rgba(26,107,74,0.1)"   },
    ]
  },
  {
    title: "Memories",
    color: "#7b2252",
    bg: "rgba(123,34,82,0.06)",
    items: [
      { id:"album",  label:"Our Album",    Icon: Icon.Camera, color:"#7b2252", bg:"rgba(123,34,82,0.12)" },
      { id:"travel", label:"Our Travels",  Icon: Icon.Plane,  color:"#1a3a2a", bg:"rgba(26,58,42,0.1)"   },
    ]
  },
];

export default function Home({ setActivePage }) {
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good Morning" : now.getHours() < 17 ? "Good Afternoon" : "Good Evening";

  return (
    <div style={{ paddingBottom: "2rem" }}>
      {/* Header */}
      <div style={{ padding: "1.5rem 1.25rem 1rem", background: "linear-gradient(135deg, rgba(236,89,148,0.08), rgba(196,181,212,0.06))", borderRadius: "0 0 24px 24px", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.5rem" }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg, var(--blush-400), var(--mauve-deep))", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontFamily: "'Italiana',serif", fontSize: "1.3rem", color: "white", letterSpacing: "0.5px" }}>VV</span>
          </div>
          <div>
            <div style={{ fontFamily: "'Bodoni Moda',serif", fontSize: "1.3rem", color: "var(--text-dark)", fontWeight: 400 }}>
              {greeting} 🌸
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-soft)", fontFamily: "'Nunito',sans-serif" }}>
              Vikas & Varsha · {now.toLocaleDateString("en-IN", { weekday:"long", day:"numeric", month:"long" })}
            </div>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div style={{ padding: "0 1rem" }}>
        {SECTIONS.map(section => (
          <div key={section.title} style={{ marginBottom: "1.75rem" }}>
            <div style={{ fontSize: "0.72rem", fontWeight: 700, color: section.color, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "0.75rem", paddingLeft: "0.25rem" }}>
              {section.title}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              {section.items.map(item => (
                <button key={item.id}
                  onClick={() => setActivePage(item.id)}
                  style={{
                    background: "white",
                    border: "1px solid rgba(0,0,0,0.06)",
                    borderRadius: 18,
                    padding: "1.1rem 1rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.85rem",
                    textAlign: "left",
                    boxShadow: "0 2px 12px rgba(0,0,0,0.05)",
                    transition: "transform 0.15s, box-shadow 0.15s",
                    WebkitTapHighlightColor: "transparent",
                  }}
                  onTouchStart={e => e.currentTarget.style.transform = "scale(0.97)"}
                  onTouchEnd={e => e.currentTarget.style.transform = "scale(1)"}
                >
                  <div style={{
                    width: 44, height: 44, borderRadius: 14,
                    background: item.bg,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    flexShrink: 0
                  }}>
                    <item.Icon size={22} style={{ color: item.color }} />
                  </div>
                  <span style={{
                    fontFamily: "'Nunito',sans-serif",
                    fontWeight: 600,
                    fontSize: "0.88rem",
                    color: "var(--text-dark)",
                    lineHeight: 1.2
                  }}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}