import { useState } from "react";
import { Icon } from "./Icons";

const MAIN = [
  { id: "dashboard", IconComp: Icon.LayoutDash, label: "Home"     },
  { id: "expenses",  IconComp: Icon.Wallet,      label: "Expenses" },
  { id: "milk",      IconComp: Icon.Milk,        label: "Milk"     },
  { id: "grocery",   IconComp: Icon.ShoppingCart, label: "Grocery" },
  { id: "more",      IconComp: Icon.More,        label: "More"     },
];

const MORE = [
  { id: "savings",  IconComp: Icon.PiggyBank,    label: "Savings"  },
  { id: "maid",     IconComp: Icon.Broom,        label: "Maid"     },
  { id: "periods",  IconComp: Icon.Flower,       label: "Health"   },
  { id: "bills",    IconComp: Icon.Bell,         label: "Bills"    },
];

export default function BottomNav({ activePage, setActivePage }) {
  const [showMore, setShowMore] = useState(false);
  const isMoreActive = MORE.some(i => i.id === activePage);

  return (
    <>
      {/* More drawer overlay */}
      {showMore && (
        <div
          onClick={() => setShowMore(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 998,
            background: "rgba(45,31,40,0.25)",
            backdropFilter: "blur(4px)"
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: "absolute",
              bottom: "calc(env(safe-area-inset-bottom,0px) + 68px)",
              left: "50%", transform: "translateX(-50%)",
              background: "rgba(255,255,255,0.97)",
              backdropFilter: "blur(24px)",
              borderRadius: 20, padding: "1rem",
              display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: "0.5rem", width: "min(88vw, 300px)",
              boxShadow: "0 -8px 40px rgba(196,31,96,0.15)",
              border: "1px solid rgba(255,255,255,0.9)",
              animation: "drawerUp 0.22s cubic-bezier(0.34,1.56,0.64,1)"
            }}
          >
            {MORE.map(item => (
              <button
                key={item.id}
                onClick={() => { setActivePage(item.id); setShowMore(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: "0.6rem",
                  padding: "0.7rem 0.9rem", borderRadius: 12,
                  background: activePage === item.id ? "var(--blush-50)" : "var(--warm-50)",
                  border: `1.5px solid ${activePage === item.id ? "var(--blush-200)" : "transparent"}`,
                  cursor: "pointer",
                  fontFamily: "'Nunito', sans-serif",
                  fontSize: "0.84rem",
                  fontWeight: activePage === item.id ? 600 : 500,
                  color: activePage === item.id ? "var(--blush-500)" : "var(--text-soft)",
                  transition: "all 0.15s"
                }}
              >
                <item.IconComp size={18} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom navigation bar */}
      <nav style={{
        position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 999,
        background: "rgba(253,248,250,0.96)",
        backdropFilter: "blur(24px)",
        borderTop: "1px solid rgba(240,220,228,0.6)",
        display: "flex",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        boxShadow: "0 -4px 24px rgba(196,31,96,0.07)"
      }}>
        {MAIN.map(item => {
          const isMore   = item.id === "more";
          const isActive = isMore ? (isMoreActive || showMore) : activePage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                if (isMore) {
                  setShowMore(s => !s);
                } else {
                  setActivePage(item.id);
                  setShowMore(false);
                }
              }}
              style={{
                flex: 1,
                display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                padding: "0.55rem 0.25rem 0.45rem",
                background: "none", border: "none",
                cursor: "pointer", gap: "0.16rem",
                position: "relative", transition: "all 0.18s"
              }}
            >
              {/* Active indicator line at top */}
              {isActive && (
                <span style={{
                  position: "absolute", top: 0, left: "50%",
                  transform: "translateX(-50%)",
                  width: 24, height: 3,
                  background: "linear-gradient(90deg, var(--blush-300), var(--blush-500))",
                  borderRadius: "0 0 4px 4px"
                }} />
              )}

              {/* Icon */}
              <span style={{
                color: isActive ? "var(--blush-500)" : "var(--text-muted)",
                transform: isActive ? "scale(1.12)" : "scale(1)",
                transition: "all 0.18s",
                display: "flex", alignItems: "center", justifyContent: "center"
              }}>
                <item.IconComp size={21} />
              </span>

              {/* Label */}
              <span style={{
                fontSize: "0.65rem",
                fontFamily: "'Nunito', sans-serif",
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "var(--blush-500)" : "var(--text-muted)",
                letterSpacing: "0.02em"
              }}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <style>{`
        @keyframes drawerUp {
          from { opacity: 0; transform: translateX(-50%) translateY(16px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
    </>
  );
}