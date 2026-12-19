import { useState } from "react";
import { Icon } from "./Icons";

function LeafIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
    </svg>
  );
}
function WalkIcon({ size = 20 }) {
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

const MAIN = [
  { id:"dashboard", IconComp:Icon.LayoutDash,  label:"Home"     },
  { id:"expenses",  IconComp:Icon.Wallet,       label:"Expenses" },
  { id:"milk",      IconComp:Icon.Milk,         label:"Milk"     },
   { id:"maid",      IconComp:Icon.Broom,      label:"Maid"      },
   { id:"garden",    IconComp:LeafIcon,        label:"Garden"    },
  { id:"walk",      IconComp:WalkIcon,        label:"Walk"      },
  { id:"more",      IconComp:Icon.More,         label:"More"     },
];

const MORE = [
  { id:"carwash",   IconComp:Icon.Car,        label:"Car Wash"  },
  { id:"savings",   IconComp:Icon.PiggyBank,  label:"Savings"   },
 { id:"grocery",   IconComp:Icon.ShoppingCart, label:"Grocery"  },
  { id:"periods",   IconComp:Icon.Flower,     label:"Health"    },
  { id:"bills",     IconComp:Icon.Bell,       label:"Bills"     },
  { id:"passwords", IconComp:Icon.Lock,       label:"Passwords" },
  { id:"notes",     IconComp:Icon.FileText,   label:"Notes"     },
];

export default function BottomNav({ activePage, setActivePage }) {
  const [showMore, setShowMore] = useState(false);
  const isMoreActive = MORE.some(i => i.id === activePage);

  return (
    <>
      {showMore && (
        <div onClick={() => setShowMore(false)} style={{
          position:"fixed", inset:0, zIndex:998,
          background:"rgba(45,31,40,0.25)", backdropFilter:"blur(4px)"
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            position:"absolute",
            bottom:"calc(env(safe-area-inset-bottom,0px) + 68px)",
            left:"50%", transform:"translateX(-50%)",
            background:"rgba(255,255,255,0.97)",
            backdropFilter:"blur(24px)",
            borderRadius:20, padding:"1rem",
            display:"grid", gridTemplateColumns:"1fr 1fr 1fr",
            gap:"0.5rem", width:"min(92vw, 340px)",
            boxShadow:"0 -8px 40px rgba(196,31,96,0.15)",
            border:"1px solid rgba(255,255,255,0.9)",
            animation:"drawerUp 0.22s cubic-bezier(0.34,1.56,0.64,1)"
          }}>
            {MORE.map(item => (
              <button key={item.id}
                onClick={() => { setActivePage(item.id); setShowMore(false); }}
                style={{
                  display:"flex", alignItems:"center", gap:"0.5rem",
                  padding:"0.65rem 0.75rem", borderRadius:12,
                  background: activePage === item.id ? "var(--blush-50)" : "var(--warm-50)",
                  border:`1.5px solid ${activePage === item.id ? "var(--blush-200)" : "transparent"}`,
                  cursor:"pointer", fontFamily:"'Nunito Variable',sans-serif",
                  fontSize:"0.82rem",
                  fontWeight: activePage === item.id ? 600 : 500,
                  color: activePage === item.id ? "var(--blush-500)" : "var(--text-soft)",
                  transition:"all 0.15s"
                }}>
                <item.IconComp size={16} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <nav style={{
        position:"fixed", bottom:0, left:0, right:0, zIndex:999,
        background:"rgba(253,248,250,0.96)",
        backdropFilter:"blur(24px)",
        borderTop:"1px solid rgba(240,220,228,0.6)",
        display:"flex",
        paddingBottom:"env(safe-area-inset-bottom,0px)",
        boxShadow:"0 -4px 24px rgba(196,31,96,0.07)"
      }}>
        {MAIN.map(item => {
          const isMore   = item.id === "more";
          const isActive = isMore ? (isMoreActive || showMore) : activePage === item.id;
          return (
            <button key={item.id}
              onClick={() => { isMore ? setShowMore(s => !s) : (setActivePage(item.id), setShowMore(false)); }}
              style={{
                flex:1, display:"flex", flexDirection:"column",
                alignItems:"center", justifyContent:"center",
                padding:"0.55rem 0.25rem 0.45rem",
                background:"none", border:"none",
                cursor:"pointer", gap:"0.16rem",
                position:"relative", transition:"all 0.18s"
              }}>
              {isActive && (
                <span style={{
                  position:"absolute", top:0, left:"50%",
                  transform:"translateX(-50%)",
                  width:24, height:3,
                  background:"linear-gradient(90deg,var(--blush-300),var(--blush-500))",
                  borderRadius:"0 0 4px 4px"
                }} />
              )}
              <span style={{
                color: isActive ? "var(--blush-500)" : "var(--text-muted)",
                transform: isActive ? "scale(1.12)" : "scale(1)",
                transition:"all 0.18s", display:"flex", alignItems:"center", justifyContent:"center"
              }}>
                <item.IconComp size={21} />
              </span>
              <span style={{
                fontSize:"0.65rem", fontFamily:"'Nunito Variable',sans-serif",
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "var(--blush-500)" : "var(--text-muted)",
                letterSpacing:"0.02em"
              }}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <style>{`
        @keyframes drawerUp {
          from { opacity:0; transform:translateX(-50%) translateY(16px); }
          to   { opacity:1; transform:translateX(-50%) translateY(0); }
        }
      `}</style>
    </>
  );
}