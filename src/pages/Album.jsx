import { useState, useRef, useEffect, useCallback } from "react";

// ── ALBUMS CONFIG ─────────────────────────────────────────────
const ALBUMS = [
  {
    id: "pre-wed",
    title: "Pre Wedding",
    subtitle: "A story of two souls",
    cover: "/pre-wed/1.png",
    folder: "/pre-wed",
    count: 30,
    date: "February 2021",
  },
];

function getPhotos(album) {
  return Array.from({ length: album.count }, (_, i) => ({
    id: i + 1,
    src: `${album.folder}/${i + 1}.png`,
  }));
}

// ── ALBUM HOME CARD ───────────────────────────────────────────
function AlbumCard({ album, onClick }) {
  return (
    <button onClick={onClick} style={{
      width: "100%", border: "none", padding: 0,
      borderRadius: 20, overflow: "hidden", cursor: "pointer",
      background: "none", textAlign: "left",
      boxShadow: "0 12px 40px rgba(0,0,0,0.2)",
      WebkitTapHighlightColor: "transparent",
    }}>
      <div style={{ position: "relative", paddingBottom: "60%", overflow: "hidden" }}>
        <img src={album.cover} alt={album.title}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 35%, rgba(0,0,0,0.85) 100%)" }} />
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.5rem" }}>
          <div style={{ fontSize: "0.62rem", color: "rgba(255,255,255,0.65)",
            fontFamily: "'Nunito',sans-serif", textTransform: "uppercase",
            letterSpacing: "0.15em", marginBottom: 6 }}>
            {album.date} · {album.count} photos
          </div>
          <div style={{ fontFamily: "'Italiana',serif", fontSize: "2rem",
            color: "white", lineHeight: 1, marginBottom: 4 }}>{album.title}</div>
          <div style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.7)",
            fontFamily: "'Nunito',sans-serif", fontStyle: "italic" }}>{album.subtitle}</div>
        </div>
        <div style={{ position: "absolute", top: 14, right: 14,
          background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)",
          borderRadius: 20, padding: "5px 14px", fontSize: "0.72rem",
          color: "white", fontFamily: "'Nunito',sans-serif", fontWeight: 600,
          border: "1px solid rgba(255,255,255,0.25)" }}>
          Open →
        </div>
      </div>
    </button>
  );
}

// ── PAGE FLIP BOOK ────────────────────────────────────────────
function FlipBook({ album, onClose }) {
  const photos       = getPhotos(album);
  // spreads: [cover], [p1,p2], [p3,p4], ...
  const spreads      = buildSpreads(photos);
  const total        = spreads.length;

  const [current, setCurrent]     = useState(0);
  const [flipping, setFlipping]   = useState(false);
  const [flipDir, setFlipDir]     = useState(null);   // "next" | "prev"
  const [flipProg, setFlipProg]   = useState(0);      // 0→1
  const [lightbox, setLightbox]   = useState(null);
  const rafRef                    = useRef(null);
  const touchStartX               = useRef(null);

  function buildSpreads(photos) {
    const s = [{ type: "cover" }];
    for (let i = 0; i < photos.length; i += 2) {
      s.push({ type: "spread", left: photos[i], right: photos[i + 1] || null });
    }
    s.push({ type: "back" });
    return s;
  }

  const animateFlip = useCallback((dir) => {
    if (flipping) return;
    if (dir === "next" && current >= total - 1) return;
    if (dir === "prev" && current <= 0) return;

    setFlipDir(dir);
    setFlipping(true);
    setFlipProg(0);

    let start = null;
    const duration = 600;

    function step(ts) {
      if (!start) start = ts;
      const prog = Math.min((ts - start) / duration, 1);
      // Ease in-out
      const eased = prog < 0.5
        ? 2 * prog * prog
        : 1 - Math.pow(-2 * prog + 2, 2) / 2;
      setFlipProg(eased);

      if (prog < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setCurrent(c => dir === "next" ? c + 1 : c - 1);
        setFlipping(false);
        setFlipDir(null);
        setFlipProg(0);
      }
    }
    rafRef.current = requestAnimationFrame(step);
  }, [flipping, current, total]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // Keyboard
  useEffect(() => {
    const h = (e) => {
      if (lightbox !== null) {
        if (e.key === "ArrowRight") setLightbox(l => Math.min(l + 1, photos.length - 1));
        if (e.key === "ArrowLeft")  setLightbox(l => Math.max(l - 1, 0));
        if (e.key === "Escape")     setLightbox(null);
        return;
      }
      if (e.key === "ArrowRight") animateFlip("next");
      if (e.key === "ArrowLeft")  animateFlip("prev");
      if (e.key === "Escape")     onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [animateFlip, lightbox, photos.length, onClose]);

  // Touch swipe
  const onTouchStart = (e) => { touchStartX.current = e.touches[0].clientX; };
  const onTouchEnd   = (e) => {
    if (lightbox !== null || !touchStartX.current) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) animateFlip(dx < 0 ? "next" : "prev");
    touchStartX.current = null;
  };

  const spread      = spreads[current];
  const nextSpread  = spreads[current + 1];
  const prevSpread  = spreads[current - 1];

  // Flip angle: 0deg (flat left page) → 180deg (flat right page)
  // During next flip: left page lifts and rotates to right
  // angle goes 0 → -180 (viewed from front)
  const flipAngle = flipping
    ? flipDir === "next"
      ? -(flipProg * 180)
      :  (1 - flipProg) * -180
    : 0;

  const isMidFlip = flipping && flipProg > 0.05 && flipProg < 0.95;
  const showBack  = flipping && flipProg > 0.5;

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 9999,
        background: "#0a0a0a",
        display: "flex", flexDirection: "column",
        fontFamily: "'Nunito',sans-serif" }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem",
        padding: "0.75rem 1.25rem",
        background: "rgba(0,0,0,0.6)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
        <button onClick={onClose}
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "50%", width: 36, height: 36, cursor: "pointer",
            color: "white", display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1rem", flexShrink: 0 }}>
          ←
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Italiana',serif", fontSize: "1.1rem", color: "white" }}>
            {album.title}
          </div>
          <div style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.45)" }}>
            {current === 0 ? "Cover" : current >= total - 1 ? "Back cover" : `Pages ${current * 2 - 1}–${current * 2}`} · {album.count} photos
          </div>
        </div>
        <div style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.5)",
          fontFamily: "'Italiana',serif" }}>
          {current + 1} / {total}
        </div>
      </div>

      {/* Book area */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "1rem", overflow: "hidden", position: "relative" }}>

        {/* Book container */}
        <div style={{
          position: "relative",
          width: "min(90vw, 800px)",
          height: "min(65vw, 520px)",
          // 3D perspective for the whole book
          perspective: "1400px",
        }}>

          {/* ── LEFT PAGE (current spread left) ── */}
          <div style={{
            position: "absolute", left: 0, top: 0,
            width: "50%", height: "100%",
            borderRadius: "12px 0 0 12px",
            overflow: "hidden",
            boxShadow: "-8px 0 24px rgba(0,0,0,0.5)",
            zIndex: 1,
          }}>
            <PageContent
              spread={flipping && flipDir === "prev" && !showBack ? nextSpread : spread}
              side="left"
              onImageClick={setLightbox}
            />
            {/* Inner shadow on right edge */}
            <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 30,
              background: "linear-gradient(to left, rgba(0,0,0,0.3), transparent)",
              pointerEvents: "none" }} />
          </div>

          {/* ── RIGHT PAGE (next spread right or current right) ── */}
          <div style={{
            position: "absolute", right: 0, top: 0,
            width: "50%", height: "100%",
            borderRadius: "0 12px 12px 0",
            overflow: "hidden",
            boxShadow: "8px 0 24px rgba(0,0,0,0.5)",
            zIndex: 1,
          }}>
            <PageContent
              spread={flipping && flipDir === "next" && !showBack ? nextSpread : spread}
              side="right"
              onImageClick={setLightbox}
            />
            {/* Inner shadow on left edge */}
            <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: 30,
              background: "linear-gradient(to right, rgba(0,0,0,0.3), transparent)",
              pointerEvents: "none" }} />
            {/* Page stack illusion on right */}
            {current < total - 1 && !flipping && (
              <>
                {[3,2,1].map(i => (
                  <div key={i} style={{
                    position: "absolute", top: i, right: -i * 2, bottom: i,
                    width: 6, background: `rgba(200,180,190,${0.15 + i * 0.08})`,
                    borderRadius: "0 2px 2px 0",
                    boxShadow: "2px 0 4px rgba(0,0,0,0.2)",
                  }} />
                ))}
              </>
            )}
          </div>

          {/* ── FLIPPING PAGE (the page that curls) ── */}
          {flipping && (
            <div style={{
              position: "absolute",
              // Flip from right spine to left (next) or left spine to right (prev)
              left: flipDir === "next" ? "50%" : "0%",
              top: 0,
              width: "50%",
              height: "100%",
              zIndex: 10,
              transformOrigin: flipDir === "next" ? "left center" : "right center",
              transform: `rotateY(${flipAngle}deg)`,
              transformStyle: "preserve-3d",
              // Dynamic shadow during flip
              filter: `drop-shadow(${flipDir === "next" ? "-" : ""}${Math.sin(Math.abs(flipAngle / 180) * Math.PI) * 20}px 0 ${Math.sin(Math.abs(flipAngle / 180) * Math.PI) * 30}px rgba(0,0,0,0.6))`,
            }}>
              {/* Front of flipping page */}
              <div style={{
                position: "absolute", inset: 0,
                backfaceVisibility: "hidden",
                borderRadius: flipDir === "next" ? "0" : "12px 0 0 12px",
                overflow: "hidden",
              }}>
                <PageContent
                  spread={flipDir === "next" ? spread : nextSpread}
                  side={flipDir === "next" ? "right" : "left"}
                  onImageClick={() => {}}
                />
                {/* Curl gradient — darkness at fold */}
                <div style={{
                  position: "absolute", inset: 0,
                  background: flipDir === "next"
                    ? `linear-gradient(to left, rgba(0,0,0,${0.5 * Math.sin(Math.abs(flipAngle)/180*Math.PI)}), transparent 60%)`
                    : `linear-gradient(to right, rgba(0,0,0,${0.5 * Math.sin(Math.abs(flipAngle)/180*Math.PI)}), transparent 60%)`,
                  pointerEvents: "none",
                }} />
              </div>
              {/* Back of flipping page */}
              <div style={{
                position: "absolute", inset: 0,
                backfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                borderRadius: flipDir === "next" ? "12px 0 0 12px" : "0",
                overflow: "hidden",
              }}>
                <PageContent
                  spread={flipDir === "next" ? nextSpread : spread}
                  side={flipDir === "next" ? "left" : "right"}
                  onImageClick={() => {}}
                />
                <div style={{
                  position: "absolute", inset: 0,
                  background: `rgba(0,0,0,${0.2 * (1 - Math.abs(flipProg - 0.5) * 2)})`,
                  pointerEvents: "none",
                }} />
              </div>
            </div>
          )}

          {/* ── SPINE ── */}
          <div style={{
            position: "absolute", left: "50%", top: 0, bottom: 0,
            width: 10, transform: "translateX(-50%)",
            background: "linear-gradient(to right, #8b3a5a, #c8849c, #8b3a5a)",
            boxShadow: "0 0 16px rgba(0,0,0,0.6)",
            zIndex: 5,
          }} />

          {/* Click zones for flipping */}
          {!flipping && (
            <>
              <button onClick={() => animateFlip("prev")} style={{
                position: "absolute", left: 0, top: 0, width: "50%", height: "100%",
                background: "transparent", border: "none", cursor: current > 0 ? "w-resize" : "default",
                zIndex: 8,
              }} />
              <button onClick={() => animateFlip("next")} style={{
                position: "absolute", right: 0, top: 0, width: "50%", height: "100%",
                background: "transparent", border: "none", cursor: current < total - 1 ? "e-resize" : "default",
                zIndex: 8,
              }} />
            </>
          )}
        </div>

        {/* Tap hints */}
        {!flipping && (
          <>
            {current > 0 && (
              <div style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)",
                color: "rgba(255,255,255,0.2)", fontSize: "2rem", pointerEvents: "none" }}>‹</div>
            )}
            {current < total - 1 && (
              <div style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)",
                color: "rgba(255,255,255,0.2)", fontSize: "2rem", pointerEvents: "none" }}>›</div>
            )}
          </>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0.75rem 1.5rem",
        background: "rgba(0,0,0,0.6)", backdropFilter: "blur(12px)",
        borderTop: "1px solid rgba(255,255,255,0.07)", flexShrink: 0 }}>
        <button onClick={() => animateFlip("prev")} disabled={current === 0 || flipping}
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12, padding: "8px 20px", cursor: "pointer",
            color: "white", fontWeight: 600, fontSize: "0.82rem",
            opacity: current === 0 || flipping ? 0.3 : 1, transition: "opacity 0.2s" }}>
          ← Prev
        </button>

        {/* Page dots */}
        <div style={{ display: "flex", gap: "0.3rem", alignItems: "center" }}>
          {spreads.map((_, i) => (
            <button key={i}
              onClick={() => { if (!flipping) setCurrent(i); }}
              style={{ width: i === current ? 18 : 6, height: 6, borderRadius: 3,
                border: "none", cursor: "pointer", transition: "all 0.3s",
                background: i === current ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.2)" }} />
          ))}
        </div>

        <button onClick={() => animateFlip("next")} disabled={current >= total - 1 || flipping}
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12, padding: "8px 20px", cursor: "pointer",
            color: "white", fontWeight: 600, fontSize: "0.82rem",
            opacity: current >= total - 1 || flipping ? 0.3 : 1, transition: "opacity 0.2s" }}>
          Next →
        </button>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div onClick={() => setLightbox(null)}
          style={{ position: "fixed", inset: 0, zIndex: 20000,
            background: "rgba(0,0,0,0.97)",
            display: "flex", alignItems: "center", justifyContent: "center" }}>
          <img src={photos[lightbox].src}
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: "95vw", maxHeight: "90vh", objectFit: "contain",
              borderRadius: 4, boxShadow: "0 24px 80px rgba(0,0,0,0.8)" }} />
          <button onClick={e => { e.stopPropagation(); setLightbox(l => Math.max(0, l - 1)); }}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)",
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 48, height: 48, cursor: "pointer",
              color: "white", fontSize: "1.3rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ‹
          </button>
          <button onClick={e => { e.stopPropagation(); setLightbox(l => Math.min(photos.length - 1, l + 1)); }}
            style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 48, height: 48, cursor: "pointer",
              color: "white", fontSize: "1.3rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ›
          </button>
          <button onClick={() => setLightbox(null)}
            style={{ position: "absolute", top: 16, right: 16,
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 40, height: 40, cursor: "pointer",
              color: "white", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ✕
          </button>
          <div style={{ position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)",
            color: "rgba(255,255,255,0.4)", fontSize: "0.75rem", fontFamily: "'Nunito',sans-serif" }}>
            {lightbox + 1} / {photos.length}
          </div>
        </div>
      )}
    </div>
  );
}

// ── PAGE CONTENT RENDERER ─────────────────────────────────────
function PageContent({ spread, side, onImageClick }) {
  if (!spread) return <div style={{ width: "100%", height: "100%", background: "#f5eff2" }} />;

  if (spread.type === "cover") {
    return (
      <div style={{ width: "100%", height: "100%", position: "relative", overflow: "hidden" }}>
        <img src={ALBUMS[0].cover} alt="cover"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        <div style={{ position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.7))" }} />
        {side === "right" && (
          <div style={{ position: "absolute", bottom: "15%", left: 0, right: 0, textAlign: "center", padding: "0 1rem" }}>
            <div style={{ fontFamily: "'Italiana',serif", fontSize: "clamp(1.2rem,4vw,2.2rem)",
              color: "white", marginBottom: 8 }}>{ALBUMS[0].title}</div>
            <div style={{ width: 50, height: 1, background: "rgba(255,255,255,0.5)", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "clamp(0.6rem,2vw,0.82rem)", color: "rgba(255,255,255,0.7)",
              fontFamily: "'Nunito',sans-serif", fontStyle: "italic" }}>{ALBUMS[0].subtitle}</div>
          </div>
        )}
        {side === "left" && (
          <div style={{ position: "absolute", bottom: 12, left: 0, right: 0, textAlign: "center" }}>
            <div style={{ fontSize: "clamp(0.55rem,1.5vw,0.7rem)", color: "rgba(255,255,255,0.5)",
              fontFamily: "'Nunito',sans-serif", textTransform: "uppercase", letterSpacing: "0.15em" }}>
              {ALBUMS[0].date}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (spread.type === "back") {
    return (
      <div style={{ width: "100%", height: "100%",
        background: "linear-gradient(135deg, #1a0810, #2d1020)",
        display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", color: "rgba(255,255,255,0.3)",
          fontFamily: "'Italiana',serif", fontSize: "clamp(0.8rem,3vw,1.4rem)" }}>
          ✦
        </div>
      </div>
    );
  }

  // Regular spread
  const photo = side === "left" ? spread.left : spread.right;
  if (!photo) {
    return (
      <div style={{ width: "100%", height: "100%", background: "#f5eff2",
        display: "flex", alignItems: "center", justifyContent: "center" }}>
        <span style={{ color: "rgba(0,0,0,0.08)", fontFamily: "'Italiana',serif",
          fontSize: "clamp(1rem,4vw,2.5rem)" }}>✦</span>
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: "100%", position: "relative",
      background: "#f5eff2", cursor: "zoom-in" }}
      onClick={() => onImageClick(photo.id - 1)}>
      <img src={photo.src} alt={`Photo ${photo.id}`}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block",
          filter: "brightness(0.96) contrast(1.03) saturate(1.05)" }} />
      {/* Page number */}
      <div style={{
        position: "absolute",
        bottom: 8,
        [side === "left" ? "left" : "right"]: 12,
        fontSize: "clamp(0.45rem,1.2vw,0.62rem)",
        color: "rgba(0,0,0,0.3)",
        fontFamily: "'Italiana',serif",
        letterSpacing: "0.05em",
      }}>
        {photo.id}
      </div>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────
export default function Album() {
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [search, setSearch]           = useState("");

  const filtered = ALBUMS.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.date.toLowerCase().includes(search.toLowerCase())
  );

  if (activeAlbum) {
    return <FlipBook album={activeAlbum} onClose={() => setActiveAlbum(null)} />;
  }

  return (
    <div style={{ paddingBottom: "2rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 className="page-title">
          <span style={{ fontSize: "1.5rem", marginRight: 8 }}>📷</span>
          <em style={{ fontStyle: "italic", color: "var(--blush-500)" }}>Our Album</em>
        </h1>
        <p className="page-subtitle">Memories we'll cherish forever 🌸</p>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: "1.5rem" }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
          color: "var(--text-muted)", pointerEvents: "none" }}>🔍</span>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search albums..."
          style={{ width: "100%", padding: "0.7rem 1rem 0.7rem 2.5rem",
            borderRadius: 14, border: "1.5px solid var(--warm-200)",
            background: "white", fontSize: "0.9rem",
            fontFamily: "'Nunito',sans-serif", color: "var(--text-dark)",
            outline: "none", boxSizing: "border-box" }} />
      </div>

      {/* Albums */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {filtered.map(album => (
          <AlbumCard key={album.id} album={album} onClick={() => setActiveAlbum(album)} />
        ))}
      </div>

      <div style={{ marginTop: "1.5rem", padding: "1rem",
        background: "rgba(196,77,138,0.05)", borderRadius: 14,
        border: "1px dashed rgba(196,77,138,0.2)", textAlign: "center" }}>
        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontFamily: "'Nunito',sans-serif" }}>
          📁 Add folders to <code style={{ background: "var(--warm-100)", padding: "1px 6px", borderRadius: 4 }}>public/</code> and update the ALBUMS array in Album.jsx
        </div>
      </div>
    </div>
  );
}