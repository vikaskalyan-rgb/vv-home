import { useState, useEffect, useRef } from "react";
import { Icon } from "../components/Icons";

function LeafIcon({ size=28, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>;
}
function WalkIcon({ size=28, style={} }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={style}><circle cx="13" cy="4" r="1"/><path d="M7 21l2-4 3 2 2-8"/><path d="M15 21l-2-8-3 2-2-6"/><path d="M7 11l2-6 3 2 3-2 2 5"/></svg>;
}

const SECTIONS = [
  {
    title: "Finance",
    color: "var(--blush-500)",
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
    items: [
      { id:"walk",    label:"Walks",  Icon: WalkIcon,    color:"#7b6fa0", bg:"rgba(123,111,160,0.12)" },
      { id:"garden",  label:"Garden", Icon: LeafIcon,    color:"#5a9a78", bg:"rgba(90,154,120,0.1)"  },
      { id:"periods", label:"Health", Icon: Icon.Flower, color:"#c44d8a", bg:"rgba(196,77,138,0.1)"  },
    ]
  },
  {
    title: "Utilities",
    color: "#8a6520",
    items: [
      { id:"travel",    label:"Our Travels", Icon: Icon.Plane,       color:"#1a3a2a", bg:"rgba(26,58,42,0.1)"   },
      { id:"notes",     label:"Notes",       Icon: Icon.FileText,    color:"#7a5510", bg:"rgba(138,101,32,0.1)"  },
      { id:"passwords", label:"Passwords",   Icon: Icon.Lock,        color:"#6a4500", bg:"rgba(106,69,0,0.1)"    },
      { id:"cards",     label:"My Cards",    Icon: Icon.CreditCard,  color:"#1a6b4a", bg:"rgba(26,107,74,0.1)"   },
    ]
  },
];

/* ── Inject keyframes once ── */
const STYLES = `
  @keyframes homeAvatarIn {
    from { opacity:0; transform:scale(0.5) rotate(-15deg); }
    60%  { transform:scale(1.12) rotate(3deg); }
    to   { opacity:1; transform:scale(1) rotate(0deg); }
  }
  @keyframes homeGreetIn {
    from { opacity:0; transform:translateX(-18px); filter:blur(3px); }
    to   { opacity:1; transform:translateX(0);     filter:blur(0); }
  }
  @keyframes homeSubIn {
    from { opacity:0; transform:translateX(-10px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes homeSectionLabel {
    from { opacity:0; transform:translateX(-12px); }
    to   { opacity:1; transform:translateX(0); }
  }
  @keyframes homeGridItem {
    from { opacity:0; transform:translateY(18px) scale(0.88); }
    60%  { transform:translateY(-3px) scale(1.02); }
    to   { opacity:1; transform:translateY(0) scale(1); }
  }
  @keyframes homeIconPulse {
    0%   { transform:scale(1); }
    30%  { transform:scale(0.93); }
    65%  { transform:scale(1.07); }
    85%  { transform:scale(0.98); }
    100% { transform:scale(1); }
  }
  @keyframes homeRipple {
    from { transform:scale(0); opacity:0.5; }
    to   { transform:scale(2.8); opacity:0; }
  }
  @keyframes orbSpin {
    from { transform:rotate(0deg) scale(1); }
    50%  { transform:rotate(180deg) scale(1.08); }
    to   { transform:rotate(360deg) scale(1); }
  }
  @keyframes headerBannerIn {
    from { opacity:0; transform:translateY(-16px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes homeDividerIn {
    from { opacity:0; transform:scaleX(0); transform-origin:left; }
    to   { opacity:1; transform:scaleX(1); }
  }
`;

function injectStyles() {
  if (!document.getElementById("home-anim-styles")) {
    const s = document.createElement("style");
    s.id = "home-anim-styles";
    s.textContent = STYLES;
    document.head.appendChild(s);
  }
}

/* ── Single grid button ── */
function HomeButton({ item, onClick, animDelay }) {
  const [pressed, setPressed]     = useState(false);
  const [ripple,  setRipple]      = useState(false);
  const [hovered, setHovered]     = useState(false);
  const timeoutRef = useRef(null);

  const handlePress = () => {
    setPressed(true);
    setRipple(true);
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setPressed(false);
      setRipple(false);
      onClick(item.id);
    }, 220);
  };

  return (
    <button
      onClick={handlePress}
      onMouseEnter={()=>setHovered(true)}
      onMouseLeave={()=>{setHovered(false);setPressed(false);}}
      onTouchStart={()=>setPressed(true)}
      onTouchEnd={()=>{ setPressed(false); }}
      style={{
        background: hovered ? "rgba(255,255,255,0.98)" : "white",
        border: `1px solid ${hovered ? "rgba(236,89,148,0.12)" : "rgba(0,0,0,0.06)"}`,
        borderRadius: 18,
        padding: "1.1rem 1rem",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "0.85rem",
        textAlign: "left",
        boxShadow: hovered
          ? "0 8px 28px rgba(0,0,0,0.1), 0 2px 8px rgba(236,89,148,0.08)"
          : "0 2px 12px rgba(0,0,0,0.05)",
        transition: "box-shadow 0.25s ease, border-color 0.2s ease, background 0.2s ease",
        transform: pressed ? "scale(0.93)" : hovered ? "translateY(-2px) scale(1.01)" : "scale(1)",
        transitionProperty: pressed ? "transform" : "box-shadow, border-color, background, transform",
        transitionDuration: pressed ? "0.08s" : "0.25s",
        transitionTimingFunction: pressed ? "ease" : "cubic-bezier(0.34,1.56,0.64,1)",
        WebkitTapHighlightColor: "transparent",
        position: "relative",
        overflow: "hidden",
        animation: `homeGridItem 0.55s cubic-bezier(0.34,1.56,0.64,1) ${animDelay} both`,
        willChange: "transform",
      }}
    >
      {/* Ripple effect */}
      {ripple && (
        <div style={{
          position:"absolute",
          left:"50%", top:"50%",
          width:40, height:40,
          borderRadius:"50%",
          background: `radial-gradient(circle, ${item.color}22, transparent)`,
          transform:"translate(-50%,-50%) scale(0)",
          animation:"homeRipple 0.5s ease-out forwards",
          pointerEvents:"none",
        }}/>
      )}

      {/* Icon container */}
      <div style={{
        width:44, height:44, borderRadius:14,
        background: item.bg,
        display:"flex", alignItems:"center", justifyContent:"center",
        flexShrink:0,
        transition:"transform 0.25s cubic-bezier(0.34,1.56,0.64,1)",
        transform: hovered ? "scale(1.1) rotate(-4deg)" : pressed ? "scale(0.88)" : "scale(1)",
        animation: pressed ? "homeIconPulse 0.4s cubic-bezier(0.34,1.56,0.64,1)" : "none",
      }}>
        <item.Icon size={22} style={{ color:item.color }} />
      </div>

      {/* Label */}
      <span style={{
        fontFamily:"'Nunito Variable',sans-serif",
        fontWeight:600,
        fontSize:"0.88rem",
        color: hovered ? "var(--text-dark)" : "var(--text-dark)",
        lineHeight:1.2,
        transition:"color 0.15s ease",
      }}>
        {item.label}
      </span>
    </button>
  );
}

export default function Home({ setActivePage }) {
  const [mounted, setMounted] = useState(false);
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
  const greetEmoji = hour < 12 ? "🌸" : hour < 17 ? "☀️" : "🌙";

  useEffect(() => { injectStyles(); setMounted(true); }, []);

  /* Global sequential index across all sections for stagger */
  let globalIdx = 0;

  return (
    <div style={{ paddingBottom:"2rem" }}>

      {/* ── Header Banner ── */}
      <div style={{
        padding:"1.5rem 1.25rem 1.2rem",
        background:"linear-gradient(135deg,rgba(236,89,148,0.09),rgba(196,181,212,0.07))",
        borderRadius:"0 0 28px 28px",
        marginBottom:"1.5rem",
        position:"relative", overflow:"hidden",
        animation: mounted ? "headerBannerIn 0.55s cubic-bezier(0.0,0.0,0.2,1) both" : "none",
      }}>
        {/* Ambient orb */}
        <div style={{
          position:"absolute", top:-40, right:-30,
          width:140, height:140, borderRadius:"50%",
          background:"radial-gradient(circle,rgba(236,89,148,0.12),transparent 70%)",
          animation:"orbSpin 18s linear infinite",
          pointerEvents:"none",
        }}/>
        <div style={{
          position:"absolute", bottom:-50, left:-20,
          width:120, height:120, borderRadius:"50%",
          background:"radial-gradient(circle,rgba(196,181,212,0.1),transparent 70%)",
          animation:"orbSpin 24s linear infinite reverse",
          pointerEvents:"none",
        }}/>

        <div style={{ display:"flex", alignItems:"center", gap:"1rem", position:"relative", zIndex:1 }}>
          {/* VV Avatar */}
          <div style={{
            width:52, height:52, borderRadius:"50%",
            background:"linear-gradient(135deg,var(--blush-400),var(--mauve-deep))",
            display:"flex", alignItems:"center", justifyContent:"center",
            flexShrink:0,
            boxShadow:"0 6px 20px rgba(196,31,96,0.3)",
            animation: mounted ? "homeAvatarIn 0.65s cubic-bezier(0.34,1.56,0.64,1) 0.05s both" : "none",
          }}>
            <span style={{ fontFamily:"'Fraunces Variable',serif", fontSize:"1.3rem", color:"white", letterSpacing:"0.5px" }}>VV</span>
          </div>

          <div>
            {/* Greeting */}
            <div style={{
              fontFamily:"'Fraunces Variable',serif",
              fontSize:"1.3rem",
              color:"var(--text-dark)",
              fontWeight:400,
              animation: mounted ? "homeGreetIn 0.55s cubic-bezier(0.0,0.0,0.2,1) 0.15s both" : "none",
            }}>
              {greeting} {greetEmoji}
            </div>
            {/* Date */}
            <div style={{
              fontSize:"0.82rem",
              color:"var(--text-soft)",
              fontFamily:"'Nunito Variable',sans-serif",
              animation: mounted ? "homeSubIn 0.5s cubic-bezier(0.0,0.0,0.2,1) 0.25s both" : "none",
            }}>
              Vikas & Varsha · {now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}
            </div>
          </div>
        </div>
      </div>

      {/* ── Sections ── */}
      <div style={{ padding:"0 1rem" }}>
        {SECTIONS.map((section, sIdx) => (
          <div key={section.title} style={{ marginBottom:"1.75rem" }}>

            {/* Section label */}
            <div style={{
              display:"flex", alignItems:"center", gap:"0.5rem",
              marginBottom:"0.75rem", paddingLeft:"0.25rem",
              animation: mounted ? `homeSectionLabel 0.4s cubic-bezier(0.0,0.0,0.2,1) ${0.1 + sIdx*0.08}s both` : "none",
            }}>
              <span style={{
                fontSize:"0.72rem", fontWeight:700,
                color:section.color,
                textTransform:"uppercase", letterSpacing:"0.1em",
              }}>
                {section.title}
              </span>
              <div style={{
                flex:1, height:1,
                background:`linear-gradient(to right, ${section.color}30, transparent)`,
                animation: mounted ? `homeDividerIn 0.5s ease ${0.15+sIdx*0.08}s both` : "none",
              }}/>
            </div>

            {/* Grid */}
            <div style={{
              display:"grid",
              gridTemplateColumns:"1fr 1fr",
              gap:"0.75rem",
            }}>
              {section.items.map(item => {
                const delay = `${0.12 + globalIdx++ * 0.055}s`;
                return (
                  <HomeButton
                    key={item.id}
                    item={item}
                    onClick={setActivePage}
                    animDelay={delay}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ── Footer quote ── */}
      <div style={{
        textAlign:"center",
        padding:"0.5rem 1rem 0",
        animation: mounted ? `homeSubIn 0.5s ease 0.9s both` : "none",
      }}>
        <span style={{ fontSize:"0.72rem", color:"var(--text-muted)", fontFamily:"'Nunito Variable',sans-serif" }}>
          Made with 💕 for Vikas & Varsha
        </span>
      </div>
    </div>
  );
}