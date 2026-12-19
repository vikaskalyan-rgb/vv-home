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
import DocumentViewer from "./components/DocumentViewer";
import { Toaster, ConfirmHost, ApiStatus } from "./lib/ui";
import { Icon }   from "./components/Icons";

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

/* ─── Page transition wrapper (opacity + translate only: blur filters jank on phones) ─── */
function PageTransition({ children, pageKey }) {
  return (
    <div key={pageKey} className="vv-page-enter" style={{ minHeight: "100%" }}>
      {children}
    </div>
  );
}

const pageFromUrl = () => {
  const page = new URLSearchParams(window.location.search).get("page");
  return page && PAGE_TITLES[page] ? page : "home";
};

/* Android back / browser back closes the top sheet before leaving the page. */
function useModalBackButton() {
  useEffect(() => {
    let pushed = 0;          // history entries we added for open sheets
    let ignorePops = 0;      // pops we triggered ourselves
    const count = () => document.querySelectorAll(".modal-overlay").length;
    let last = count();

    const obs = new MutationObserver(() => {
      const n = count();
      if (n > last) {
        for (let i = last; i < n; i++) { history.pushState({ ...history.state, vvModal: true }, ""); pushed++; }
      } else if (n < last && pushed > 0) {
        // closed via UI — drop our history entry so Back doesn't need two presses
        const drop = Math.min(pushed, last - n);
        pushed -= drop; ignorePops += drop;
        history.go(-drop);
      }
      last = n;
      document.documentElement.classList.toggle("vv-modal-open", n > 0);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    const onPop = (e) => {
      if (ignorePops > 0) { ignorePops--; e.stopImmediatePropagation(); return; }
      if (pushed > 0 && count() > 0) {
        pushed--;
        e.stopImmediatePropagation();
        const overlays = document.querySelectorAll(".modal-overlay");
        const top = overlays[overlays.length - 1];
        last = count() - 1;
        (top.querySelector(".modal-close") || top).click();
      }
    };
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const overlays = document.querySelectorAll(".modal-overlay");
      const top = overlays[overlays.length - 1];
      if (top) top.querySelector(".modal-close")?.click();
    };
    window.addEventListener("popstate", onPop, true);
    window.addEventListener("keydown", onKey);
    return () => { obs.disconnect(); window.removeEventListener("popstate", onPop, true); window.removeEventListener("keydown", onKey); };
  }, []);
}

export default function App() {
  const [activePage, setActivePage]   = useState(pageFromUrl);
  const [topbarSolid, setTopbarSolid] = useState(false);
  const [showTitle, setShowTitle]     = useState(false);
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const contentRef  = useRef(null);

  useScrollReveal(activePage);
  useModalBackButton();

  // Deep link (?page=milk) → make sure Back goes Home instead of closing the app.
  useEffect(() => {
    const start = pageFromUrl();
    history.replaceState({ page: "home" }, "", window.location.pathname);
    if (start !== "home") history.pushState({ page: start }, "", `?page=${start}`);
    const onPop = (e) => {
      const page = e.state?.page || pageFromUrl();
      setActivePage(PAGE_TITLES[page] ? page : "home");
      if (contentRef.current) contentRef.current.scrollTop = 0;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Top bar: gets solid on scroll; page title fades in once the big page heading is gone.
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const onScroll = () => { setTopbarSolid(el.scrollTop > 8); setShowTitle(el.scrollTop > 72); };
    onScroll();
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [activePage]);

  useEffect(() => {
    document.title = activePage === "home" ? "VV Home" : `${PAGE_TITLES[activePage]} · VV Home`;
  }, [activePage]);

  const navigate = useCallback((page) => {
    if (page === activePage) return;
    if (page === "home") { history.back(); return; }
    history.pushState({ page }, "", `?page=${page}`);
    setActivePage(page);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  }, [activePage]);

  const handleBack = useCallback(() => {
    if (history.state?.page && history.state.page !== "home") history.back();
    else { history.replaceState({ page: "home" }, "", window.location.pathname); setActivePage("home"); }
  }, []);

  // Swipe right from the left edge to go back
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };
  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    if (dx > 70 && dy < 60 && touchStartX.current < 28 && activePage !== "home" && !document.documentElement.classList.contains("vv-modal-open")) {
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
    <div className="vv-app" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <a href="#vv-main" className="vv-skip">Skip to content</a>
      <ApiStatus />

      <header className={`vv-topbar ${topbarSolid ? "solid" : ""}`}>
        {isHome ? (
          <div className="vv-logo" aria-hidden="true">VV</div>
        ) : (
          <button className="vv-icon-btn" onClick={handleBack} aria-label="Back to home">
            <Icon.ChevronLeft size={20} />
          </button>
        )}

        <div className="vv-topbar-title">
          {isHome ? (
            <span className="vv-wordmark">VV Home</span>
          ) : (
            <span key={activePage} className={`vv-topbar-page ${showTitle ? "show" : ""}`}>
              {PageIcon && <PageIcon size={16} />}
              <span>{PAGE_TITLES[activePage]}</span>
            </span>
          )}
        </div>

        {isHome && (
          <div className="vv-topbar-date">
            {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
          </div>
        )}
      </header>

      <main id="vv-main" ref={contentRef} className={`vv-scroll ${isHome ? "is-home" : ""}`}>
        <PageTransition pageKey={activePage}>
          {pages[activePage] ?? pages["home"]}
        </PageTransition>
      </main>

      <PWAInstallPrompt />
      <Toaster />
      <ConfirmHost />
      <DocumentViewer />
    </div>
  );
}
