import { useState, useEffect, useRef, useCallback } from "react";

// ── CONFIG ────────────────────────────────────────────────────
const ALBUMS = [
  {
    id: "pre-wed",
    title: "Pre Wedding",
    subtitle: "A story of two souls",
    cover: "/pre-wed/1.png",
    folder: "/pre-wed",
    count: 30,
    date: "February 2021",
    color: "#8b2252",
  },
  // Add more albums here later:
  // { id: "wedding", title: "Wedding Day", ... }
];

// ── HELPERS ───────────────────────────────────────────────────
function getPhotos(album) {
  return Array.from({ length: album.count }, (_, i) => ({
    id: i + 1,
    src: `${album.folder}/${i + 1}.png`,
    alt: `${album.title} — Photo ${i + 1}`,
  }));
}

// ── ALBUM CARD ────────────────────────────────────────────────
function AlbumCard({ album, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative", border: "none", cursor: "pointer",
        borderRadius: 20, overflow: "hidden", background: "none",
        padding: 0, width: "100%", textAlign: "left",
        boxShadow: hovered
          ? "0 24px 60px rgba(0,0,0,0.35)"
          : "0 8px 32px rgba(0,0,0,0.18)",
        transform: hovered ? "translateY(-4px) scale(1.01)" : "translateY(0) scale(1)",
        transition: "all 0.4s cubic-bezier(0.34,1.56,0.64,1)",
        WebkitTapHighlightColor: "transparent",
      }}>
      {/* Cover image */}
      <div style={{ position: "relative", paddingBottom: "65%", overflow: "hidden" }}>
        <img src={album.cover} alt={album.title}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover",
            transform: hovered ? "scale(1.06)" : "scale(1)", transition: "transform 0.6s ease" }} />
        {/* Gradient overlay */}
        <div style={{ position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.75) 100%)" }} />
        {/* Text */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "1.25rem 1.5rem" }}>
          <div style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.7)", fontFamily: "'Nunito',sans-serif",
            textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 4 }}>
            {album.date} · {album.count} photos
          </div>
          <div style={{ fontFamily: "'Italiana',serif", fontSize: "1.8rem", color: "white",
            lineHeight: 1.1, marginBottom: 2 }}>{album.title}</div>
          <div style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.75)",
            fontFamily: "'Nunito',sans-serif", fontStyle: "italic" }}>{album.subtitle}</div>
        </div>
        {/* Open badge */}
        <div style={{ position: "absolute", top: 16, right: 16,
          background: "rgba(255,255,255,0.15)", backdropFilter: "blur(8px)",
          borderRadius: 20, padding: "6px 14px", fontSize: "0.72rem",
          color: "white", fontFamily: "'Nunito',sans-serif", fontWeight: 600,
          border: "1px solid rgba(255,255,255,0.25)" }}>
          Open Album →
        </div>
      </div>
    </button>
  );
}

// ── MAGAZINE VIEWER ───────────────────────────────────────────
function MagazineViewer({ album, onClose }) {
  const photos = getPhotos(album);
  const totalPages = Math.ceil(photos.length / 2) + 1; // +1 for cover
  const [page, setPage] = useState(0); // 0 = cover
  const [flipping, setFlipping] = useState(false);
  const [flipDir, setFlipDir] = useState(null); // "forward" | "backward"
  const [lightbox, setLightbox] = useState(null);
  const [scale, setScale] = useState(1);
  const [search, setSearch] = useState("");
  const [showStrip, setShowStrip] = useState(false);
  const touchStart = useRef(null);
  const pinchStart = useRef(null);

  const isCover = page === 0;
  const isLastPage = page >= totalPages - 1;

  // Get photos for current spread (two pages)
  const getSpreadPhotos = (p) => {
    if (p === 0) return [null, null]; // cover
    const leftIdx = (p - 1) * 2;
    const rightIdx = leftIdx + 1;
    return [photos[leftIdx] || null, photos[rightIdx] || null];
  };

  const goNext = useCallback(() => {
    if (flipping || isLastPage) return;
    setFlipDir("forward");
    setFlipping(true);
    setTimeout(() => { setPage(p => p + 1); setFlipping(false); setFlipDir(null); }, 400);
  }, [flipping, isLastPage]);

  const goPrev = useCallback(() => {
    if (flipping || page === 0) return;
    setFlipDir("backward");
    setFlipping(true);
    setTimeout(() => { setPage(p => p - 1); setFlipping(false); setFlipDir(null); }, 400);
  }, [flipping, page]);

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (lightbox !== null) {
        if (e.key === "ArrowRight") setLightbox(l => Math.min(l + 1, photos.length - 1));
        if (e.key === "ArrowLeft")  setLightbox(l => Math.max(l - 1, 0));
        if (e.key === "Escape")     { setLightbox(null); setScale(1); }
        return;
      }
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft")  goPrev();
      if (e.key === "Escape")     onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goNext, goPrev, lightbox, photos.length, onClose]);

  // Touch swipe
  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      pinchStart.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    } else {
      touchStart.current = e.touches[0].clientX;
    }
  };
  const handleTouchEnd = (e) => {
    if (lightbox !== null) return;
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current;
    if (Math.abs(dx) > 50) { dx < 0 ? goNext() : goPrev(); }
    touchStart.current = null;
  };

  // Pinch zoom in lightbox
  const handlePinchMove = (e) => {
    if (e.touches.length === 2 && pinchStart.current && lightbox !== null) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      setScale(Math.min(4, Math.max(1, dist / pinchStart.current)));
    }
  };

  const filteredPhotos = search
    ? photos.filter(p => String(p.id).includes(search))
    : photos;

  const [leftPhoto, rightPhoto] = getSpreadPhotos(page);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9999,
      background: "linear-gradient(135deg, #1a0a0f, #2d1020, #1a0a0f)",
      display: "flex", flexDirection: "column",
      onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handlePinchMove}>

      {/* Top bar */}
      <div style={{ display: "flex", alignItems: "center", padding: "0.85rem 1.25rem",
        background: "rgba(0,0,0,0.4)", backdropFilter: "blur(12px)",
        borderBottom: "1px solid rgba(255,255,255,0.08)", gap: "0.75rem", flexShrink: 0 }}>
        <button onClick={onClose}
          style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: "50%", width: 36, height: 36, cursor: "pointer",
            color: "white", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0 }}>
          ←
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'Italiana',serif", fontSize: "1.1rem", color: "white" }}>{album.title}</div>
          <div style={{ fontSize: "0.68rem", color: "rgba(255,255,255,0.5)", fontFamily: "'Nunito',sans-serif" }}>
            {isCover ? "Cover" : `Page ${page} of ${totalPages - 1}`} · {album.count} photos
          </div>
        </div>
        {/* Search */}
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Go to photo #"
          style={{ width: 110, padding: "6px 12px", borderRadius: 20,
            background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
            color: "white", fontSize: "0.78rem", fontFamily: "'Nunito',sans-serif",
            outline: "none" }}
        />
        <button onClick={() => setShowStrip(s => !s)}
          style={{ background: showStrip ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "6px 10px",
            cursor: "pointer", color: "white", fontSize: "0.72rem", fontFamily: "'Nunito',sans-serif",
            fontWeight: 600, flexShrink: 0 }}>
          🎞️ Strip
        </button>
      </div>

      {/* Film strip (thumbnail strip) */}
      {showStrip && (
        <div style={{ display: "flex", gap: "0.4rem", overflowX: "auto", padding: "0.6rem 1rem",
          background: "rgba(0,0,0,0.5)", borderBottom: "1px solid rgba(255,255,255,0.06)",
          flexShrink: 0 }}>
          {(search ? filteredPhotos : photos).map((p, i) => (
            <button key={p.id} onClick={() => {
              const spreadPage = Math.floor(i / 2) + 1;
              setPage(spreadPage);
              setShowStrip(false);
            }}
              style={{ flexShrink: 0, border: "2px solid rgba(255,255,255,0.15)",
                borderRadius: 6, overflow: "hidden", cursor: "pointer", padding: 0,
                width: 60, height: 45, background: "none",
                opacity: 0.75, transition: "all 0.15s" }}>
              <img src={p.src} alt={p.alt} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </button>
          ))}
        </div>
      )}

      {/* Page counter pills */}
      <div style={{ display: "flex", justifyContent: "center", gap: "0.3rem",
        padding: "0.5rem", flexShrink: 0 }}>
        {Array.from({ length: totalPages }, (_, i) => (
          <button key={i} onClick={() => setPage(i)}
            style={{ width: i === page ? 20 : 6, height: 6, borderRadius: 3,
              border: "none", cursor: "pointer", transition: "all 0.3s",
              background: i === page ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.25)" }} />
        ))}
      </div>

      {/* Magazine spread */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "0.5rem 1rem", overflow: "hidden" }}>

        {isCover ? (
          /* Cover page */
          <div style={{
            position: "relative", borderRadius: 12, overflow: "hidden",
            maxWidth: 420, width: "100%", maxHeight: "calc(100vh - 200px)",
            boxShadow: "0 32px 80px rgba(0,0,0,0.8), 8px 8px 0 rgba(0,0,0,0.4)",
            transform: flipping ? "rotateY(-15deg)" : "rotateY(0deg)",
            transition: "transform 0.4s ease",
            animation: "fadeIn 0.5s ease",
          }}>
            <img src={album.cover} alt="Cover"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block",
                maxHeight: "calc(100vh - 200px)" }} />
            <div style={{ position: "absolute", inset: 0,
              background: "linear-gradient(to bottom, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.8) 100%)" }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "2rem",
              textAlign: "center" }}>
              <div style={{ fontFamily: "'Italiana',serif", fontSize: "2.5rem",
                color: "white", lineHeight: 1, marginBottom: "0.4rem" }}>{album.title}</div>
              <div style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.75)",
                fontFamily: "'Nunito',sans-serif", fontStyle: "italic",
                marginBottom: "1rem" }}>{album.subtitle}</div>
              <div style={{ width: 60, height: 1, background: "rgba(255,255,255,0.4)",
                margin: "0 auto 1rem" }} />
              <div style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.6)",
                fontFamily: "'Nunito',sans-serif", textTransform: "uppercase", letterSpacing: "0.15em" }}>
                {album.date}
              </div>
            </div>
            {/* Spine effect */}
            <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: 12,
              background: "linear-gradient(to right, rgba(0,0,0,0.5), rgba(0,0,0,0.1), transparent)" }} />
          </div>
        ) : (
          /* Spread: two pages side by side */
          <div style={{ display: "flex", gap: 0, maxWidth: "100%", width: "100%",
            maxHeight: "calc(100vh - 200px)", height: "100%",
            boxShadow: "0 24px 64px rgba(0,0,0,0.7)",
            transform: flipping
              ? flipDir === "forward" ? "perspective(1200px) rotateY(-8deg)" : "perspective(1200px) rotateY(8deg)"
              : "perspective(1200px) rotateY(0deg)",
            transition: "transform 0.4s cubic-bezier(0.4,0,0.2,1)",
          }}>
            {/* Left page */}
            <div style={{ flex: 1, position: "relative", overflow: "hidden",
              borderRadius: "10px 0 0 10px", background: "#f8f0f4" }}>
              {leftPhoto ? (
                <>
                  <img src={leftPhoto.src} alt={leftPhoto.alt}
                    onClick={() => setLightbox(leftPhoto.id - 1)}
                    style={{ width: "100%", height: "100%", objectFit: "cover",
                      display: "block", cursor: "zoom-in",
                      filter: "brightness(0.97) contrast(1.02)" }} />
                  {/* Page number */}
                  <div style={{ position: "absolute", bottom: 10, left: 16,
                    fontSize: "0.6rem", color: "rgba(0,0,0,0.35)",
                    fontFamily: "'Italiana',serif", letterSpacing: "0.05em" }}>
                    {(page - 1) * 2 + 1}
                  </div>
                </>
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
                  height: "100%", color: "rgba(0,0,0,0.15)",
                  fontFamily: "'Italiana',serif", fontSize: "3rem" }}>✦</div>
              )}
              {/* Spine shadow on right edge of left page */}
              <div style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 20,
                background: "linear-gradient(to left, rgba(0,0,0,0.2), transparent)",
                pointerEvents: "none" }} />
            </div>

            {/* Spine */}
            <div style={{ width: 8, background: "linear-gradient(to right, #c8a0b0, #e8c8d4, #c8a0b0)",
              flexShrink: 0, boxShadow: "0 0 12px rgba(0,0,0,0.4)" }} />

            {/* Right page */}
            <div style={{ flex: 1, position: "relative", overflow: "hidden",
              borderRadius: "0 10px 10px 0", background: "#f8f0f4" }}>
              {rightPhoto ? (
                <>
                  <img src={rightPhoto.src} alt={rightPhoto.alt}
                    onClick={() => setLightbox(rightPhoto.id - 1)}
                    style={{ width: "100%", height: "100%", objectFit: "cover",
                      display: "block", cursor: "zoom-in",
                      filter: "brightness(0.97) contrast(1.02)" }} />
                  <div style={{ position: "absolute", bottom: 10, right: 16,
                    fontSize: "0.6rem", color: "rgba(0,0,0,0.35)",
                    fontFamily: "'Italiana',serif", letterSpacing: "0.05em" }}>
                    {(page - 1) * 2 + 2}
                  </div>
                </>
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
                  height: "100%", color: "rgba(0,0,0,0.15)",
                  fontFamily: "'Italiana',serif", fontSize: "3rem" }}>✦</div>
              )}
              {/* Shadow on left edge of right page */}
              <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: 20,
                background: "linear-gradient(to right, rgba(0,0,0,0.15), transparent)",
                pointerEvents: "none" }} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
        gap: "1.25rem", padding: "0.85rem", flexShrink: 0,
        background: "rgba(0,0,0,0.4)", backdropFilter: "blur(12px)",
        borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <button onClick={goPrev} disabled={page === 0}
          style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12, padding: "10px 24px", cursor: page===0?"not-allowed":"pointer",
            color: "white", fontSize: "0.85rem", fontFamily: "'Nunito',sans-serif", fontWeight: 600,
            opacity: page===0?0.3:1, transition: "all 0.2s" }}>
          ← Prev
        </button>
        <div style={{ fontFamily: "'Italiana',serif", fontSize: "0.95rem",
          color: "rgba(255,255,255,0.6)", minWidth: 80, textAlign: "center" }}>
          {isCover ? "Cover" : `${page} / ${totalPages - 1}`}
        </div>
        <button onClick={goNext} disabled={isLastPage}
          style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)",
            borderRadius: 12, padding: "10px 24px", cursor: isLastPage?"not-allowed":"pointer",
            color: "white", fontSize: "0.85rem", fontFamily: "'Nunito',sans-serif", fontWeight: 600,
            opacity: isLastPage?0.3:1, transition: "all 0.2s" }}>
          Next →
        </button>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div style={{ position: "fixed", inset: 0, zIndex: 10000,
          background: "rgba(0,0,0,0.96)", display: "flex",
          alignItems: "center", justifyContent: "center" }}
          onClick={() => { setLightbox(null); setScale(1); }}>
          <img src={photos[lightbox].src} alt={photos[lightbox].alt}
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: "100%", maxHeight: "100%",
              transform: `scale(${scale})`, transition: "transform 0.2s",
              objectFit: "contain", userSelect: "none" }} />
          {/* Lightbox controls */}
          <button onClick={e => { e.stopPropagation(); setLightbox(l => Math.max(l-1, 0)); setScale(1); }}
            style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)",
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 44, height: 44, cursor: "pointer",
              color: "white", fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ‹
          </button>
          <button onClick={e => { e.stopPropagation(); setLightbox(l => Math.min(l+1, photos.length-1)); setScale(1); }}
            style={{ position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)",
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 44, height: 44, cursor: "pointer",
              color: "white", fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ›
          </button>
          <button onClick={() => { setLightbox(null); setScale(1); }}
            style={{ position: "absolute", top: 16, right: 16,
              background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
              borderRadius: "50%", width: 40, height: 40, cursor: "pointer",
              color: "white", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center" }}>
            ✕
          </button>
          {/* Zoom controls */}
          <div style={{ position: "absolute", bottom: 20, left: "50%", transform: "translateX(-50%)",
            display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <button onClick={e => { e.stopPropagation(); setScale(s => Math.max(1, s - 0.5)); }}
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 8, padding: "6px 14px", cursor: "pointer", color: "white", fontSize: "1rem" }}>−</button>
            <span style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.78rem",
              fontFamily: "'Nunito',sans-serif", minWidth: 40, textAlign: "center" }}>{Math.round(scale*100)}%</span>
            <button onClick={e => { e.stopPropagation(); setScale(s => Math.min(4, s + 0.5)); }}
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 8, padding: "6px 14px", cursor: "pointer", color: "white", fontSize: "1rem" }}>+</button>
            <button onClick={e => { e.stopPropagation(); setScale(1); }}
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 8, padding: "6px 14px", cursor: "pointer", color: "white",
                fontSize: "0.72rem", fontFamily: "'Nunito',sans-serif" }}>Reset</button>
          </div>
          <div style={{ position: "absolute", bottom: 60, left: "50%", transform: "translateX(-50%)",
            fontSize: "0.72rem", color: "rgba(255,255,255,0.4)", fontFamily: "'Nunito',sans-serif" }}>
            {lightbox + 1} / {photos.length} · Pinch or use +/− to zoom
          </div>
        </div>
      )}

      <style>{`@keyframes fadeIn{from{opacity:0;transform:scale(0.98)}to{opacity:1;transform:scale(1)}}`}</style>
    </div>
  );
}

// ── MAIN PAGE ─────────────────────────────────────────────────
export default function Album() {
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [search, setSearch] = useState("");

  const filtered = ALBUMS.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.date.toLowerCase().includes(search.toLowerCase())
  );

  if (activeAlbum) {
    return <MagazineViewer album={activeAlbum} onClose={() => setActiveAlbum(null)} />;
  }

  return (
    <div style={{ paddingBottom: "2rem" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.5rem" }}>
        <h1 className="page-title">
          <span style={{ fontSize: "1.5rem", marginRight: 8 }}>📷</span>
          <em style={{ fontStyle: "italic", color: "var(--blush-500)" }}>Our Album</em>
        </h1>
        <p className="page-subtitle">Memories we'll cherish forever</p>
      </div>

      {/* Search */}
      <div style={{ position: "relative", marginBottom: "1.5rem" }}>
        <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
          fontSize: "1rem", color: "var(--text-muted)", pointerEvents: "none" }}>🔍</span>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search albums..."
          style={{ width: "100%", padding: "0.7rem 1rem 0.7rem 2.5rem",
            borderRadius: 14, border: "1.5px solid var(--warm-200)",
            background: "white", fontSize: "0.9rem",
            fontFamily: "'Nunito',sans-serif", color: "var(--text-dark)",
            outline: "none", boxSizing: "border-box" }}
        />
      </div>

      {/* Album grid */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>📷</div>
          <div className="empty-state-text">No albums found</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {filtered.map(album => (
            <AlbumCard key={album.id} album={album} onClick={() => setActiveAlbum(album)} />
          ))}
        </div>
      )}

      {/* Add more albums tip */}
      <div style={{ marginTop: "1.5rem", padding: "1rem", background: "rgba(196,77,138,0.05)",
        borderRadius: 14, border: "1px dashed rgba(196,77,138,0.2)", textAlign: "center" }}>
        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontFamily: "'Nunito',sans-serif" }}>
          📁 Add more albums by dropping photos in <code style={{ background: "var(--warm-100)", padding: "1px 6px", borderRadius: 4 }}>public/album-name/</code> and updating <code style={{ background: "var(--warm-100)", padding: "1px 6px", borderRadius: 4 }}>Album.jsx</code>
        </div>
      </div>
    </div>
  );
}