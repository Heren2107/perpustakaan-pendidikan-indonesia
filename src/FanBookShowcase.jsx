import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import BookCover from "./BookCover.jsx";
import "./FanBookShowcase.css";

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export default function FanBookShowcase({ books }) {
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const pageRefs = useRef([]);
  const lightRefs = useRef([]);
  const bookWrapperRef = useRef(null);
  const leftBoardRef = useRef(null);
  const rightBoardRef = useRef(null);
  const navRef = useRef(null);

  // Use top-rated popular/favorite books (up to 8 pages)
  const pages = useMemo(() => {
    return [...(books || [])]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 8);
  }, [books]);

  const maxIndex = Math.max(0, pages.length - 1);
  const [activeIndex, setActiveIndex] = useState(Math.min(1, maxIndex));

  // Imperative 60fps state for smooth swipe-following & spring physics
  const animRef = useRef({
    pos: Math.min(1, maxIndex), // Current continuous page index [0..maxIndex]
    target: Math.min(1, maxIndex),
    vel: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartPos: 0,
    dragMoved: false,
    lastX: 0,
    lastTime: 0,
    tiltX: 0,
    tiltY: 0,
    targetTiltX: 0,
    targetTiltY: 0,
    openness: 0, // 0 = closed book, 1 = open fanned spread
    targetOpenness: 0,
  });

  // Keep target synced when user clicks buttons/dots
  const goToPage = (nextIndex) => {
    const clamped = clamp(Math.round(nextIndex), 0, maxIndex);
    animRef.current.target = clamped;
    setActiveIndex(clamped);
  };

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();

    // Compute scroll-driven targetOpenness:
    // Closed (0) before entering -> smoothly opens (1) in center -> closes (0) at bottom exit
    // Reverses smoothly when scrolling back up!
    const updateScrollOpenness = () => {
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const center = rect.top + rect.height * 0.5;
      // Open phase: center enters from 1.02*vh -> 0.68*vh
      const enterProgress = clamp((vh * 1.02 - center) / (vh * 0.34), 0, 1);
      // Close phase: center exits from 0.28*vh -> -0.04*vh
      const exitProgress = clamp((center - vh * -0.04) / (vh * 0.32), 0, 1);
      animRef.current.targetOpenness = Math.min(enterProgress, exitProgress);
    };

    updateScrollOpenness();
    window.addEventListener("scroll", updateScrollOpenness, { passive: true });
    window.addEventListener("resize", updateScrollOpenness);

    const renderPages = () => {
      const state = animRef.current;
      const pos = state.pos;
      const open = state.openness;
      // Smooth cubic ease on openness
      const openEase = open * open * (3 - 2 * open);
      const n = pages.length;

      // Closed book centers nicely and tilts slightly to show hardcover & spine
      if (bookWrapperRef.current) {
        const closedShiftX = -70 * (1 - openEase);
        const closedRotY = 18 * (1 - openEase);
        bookWrapperRef.current.style.transform = `translate3d(${closedShiftX.toFixed(2)}px, 0px, 0px) rotateX(${(5 + state.tiltX * openEase).toFixed(2)}deg) rotateY(${(closedRotY + state.tiltY * openEase).toFixed(2)}deg)`;
      }

      if (leftBoardRef.current) {
        const leftBoardAngle = -18 + (-171 - -18) * openEase;
        const leftBoardZ = 10 - 20 * openEase;
        leftBoardRef.current.style.transform = `translate3d(0, 0, ${leftBoardZ.toFixed(2)}px) rotateY(${leftBoardAngle.toFixed(2)}deg)`;
        leftBoardRef.current.style.zIndex = openEase < 0.45 ? "300" : "10";
      }
      if (rightBoardRef.current) {
        const rightBoardAngle = -6 + (-9 - -6) * openEase;
        rightBoardRef.current.style.transform = `translate3d(0, 0, -10px) rotateY(${rightBoardAngle.toFixed(2)}deg)`;
      }
      if (navRef.current) {
        navRef.current.style.opacity = openEase.toFixed(3);
      }

      for (let i = 0; i < n; i += 1) {
        const el = pageRefs.current[i];
        if (!el) continue;

        // t = 0 -> page sits on right stack; t = 1 -> page flipped to left stack
        const t = clamp(pos - i, 0, 1);

        // Fan spread offsets on each side of the spine:
        // Frontmost visible page opens closest to viewer (38deg) so deeper pages
        // flatten outward (33deg, 28deg...) and sit cleanly BEHIND it with zero collision.
        const rightOrder = Math.max(0, i - pos);
        const leftOrder = Math.max(0, pos - (i + 1));

        const rightOpen = Math.max(14, 38 - Math.min(rightOrder, 5) * 4.8);
        const leftOpen = Math.max(14, 38 - Math.min(leftOrder, 5) * 4.8);

        const targetRightAngle = -rightOpen;
        const targetLeftAngle = -(180 - leftOpen);
        const closedAngle = -12;

        const rightAngle = closedAngle + (targetRightAngle - closedAngle) * openEase;
        const leftAngle = closedAngle + (targetLeftAngle - closedAngle) * openEase;

        // Smooth ease-in-out curve during page flip
        const eased = t * t * (3 - 2 * t);
        const angle = rightAngle + (leftAngle - rightAngle) * eased;

        // Sub-millimeter spine stacking so deep pages (order > 5) never Z-fight
        const zOffset = t > 0.02 && t < 0.98
          ? Math.sin(t * Math.PI) * 10 * openEase
          : t >= 0.98
            ? -Math.max(0, leftOrder - 5) * 1.6
            : -Math.max(0, rightOrder - 5) * 1.6;

        // Z-index fallback for paint order
        const zIdx = t > 0.02 && t < 0.98
          ? 200
          : t >= 0.98
            ? Math.round(100 - leftOrder * 5)
            : Math.round(100 - rightOrder * 5);

        el.style.zIndex = String(zIdx);
        el.style.transform = `translate3d(0px, 0px, ${zOffset.toFixed(2)}px) rotateY(${angle.toFixed(2)}deg)`;

        // Diagonal band of specular light crossing the page as it turns
        const lightEl = lightRefs.current[i];
        if (lightEl) {
          const lightSweep = -35 + t * 170;
          const lightAlpha = Math.sin(t * Math.PI) * 0.42 * openEase;
          lightEl.style.opacity = lightAlpha.toFixed(3);
          lightEl.style.backgroundPosition = `${lightSweep.toFixed(1)}% 50%`;
        }
      }
    };

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const state = animRef.current;

      // Smoothly lerp pointer tilt & scroll open/close state
      state.tiltX += (state.targetTiltX - state.tiltX) * Math.min(1, dt * 8);
      state.tiltY += (state.targetTiltY - state.tiltY) * Math.min(1, dt * 8);
      state.openness += (state.targetOpenness - state.openness) * Math.min(1, dt * 6.5);

      if (!state.isDragging) {
        // Spring toward target page
        const diff = state.target - state.pos;
        const stiffness = 140;
        const damping = 18;
        const accel = diff * stiffness - state.vel * damping;
        state.vel += accel * dt;
        state.pos += state.vel * dt;
        if (Math.abs(diff) < 0.001 && Math.abs(state.vel) < 0.005) {
          state.pos = state.target;
          state.vel = 0;
        }
      }

      renderPages();
      rafId = requestAnimationFrame(tick);
    };

    renderPages();
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateScrollOpenness);
      window.removeEventListener("resize", updateScrollOpenness);
    };
  }, [pages]);

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest("a, button.fb-detail-btn")) return;
    const state = animRef.current;
    state.isDragging = true;
    state.dragStartX = event.clientX;
    state.dragStartPos = state.pos;
    state.dragMoved = false;
    state.lastX = event.clientX;
    state.lastTime = performance.now();
    state.vel = 0;
  };

  const handlePointerMove = (event) => {
    const stage = stageRef.current;
    const state = animRef.current;

    if (stage) {
      const rect = stage.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      state.targetTiltY = clamp(nx * 5.5, -6, 6);
      state.targetTiltX = clamp(-ny * 4.5, -5, 5);
    }

    if (!state.isDragging) return;
    const dx = event.clientX - state.dragStartX;
    if (Math.abs(dx) > 6) state.dragMoved = true;

    const dragWidth = Math.max(220, (stage?.clientWidth || 700) * 0.42);
    // Dragging left (dx < 0) flips forward (+pos), dragging right flips backward (-pos)
    state.pos = clamp(state.dragStartPos - dx / dragWidth, 0, maxIndex);

    const now = performance.now();
    const dt = (now - state.lastTime) / 1000;
    if (dt > 0.008) {
      state.vel = clamp(-(event.clientX - state.lastX) / dragWidth / dt, -8, 8);
      state.lastX = event.clientX;
      state.lastTime = now;
    }
  };

  const handlePointerUp = () => {
    const state = animRef.current;
    if (!state.isDragging) return;
    state.isDragging = false;

    // Snap with swipe velocity bias
    const projected = state.pos + state.vel * 0.14;
    const nextIdx = clamp(Math.round(projected), 0, maxIndex);
    state.target = nextIdx;
    setActiveIndex(nextIdx);

    if (state.dragMoved) {
      window.setTimeout(() => {
        animRef.current.dragMoved = false;
      }, 60);
    }
  };

  const handleWheel = (event) => {
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 12) {
      event.preventDefault();
      if (event.deltaX > 0) goToPage(activeIndex + 1);
      else goToPage(activeIndex - 1);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToPage(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPage(activeIndex - 1);
    }
  };

  return (
    <div
      className="fb-wrapper"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Buku favorit 3D interaktif"
    >
      <div
        ref={stageRef}
        className="fb-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          animRef.current.targetTiltX = 0;
          animRef.current.targetTiltY = 0;
        }}
        onWheel={handleWheel}
      >
        <div className="fb-book-shadow" aria-hidden="true" />
        <div ref={bookWrapperRef} className="fb-book">
          {/* Physical 3D hardcover boards & central spine */}
          <div ref={leftBoardRef} className="fb-board fb-board-left" aria-hidden="true">
            <div className="fb-cover-art">
              <span className="fb-cover-kicker">KOLEKSI PILIHAN</span>
              <strong>Buku<br />Favorit</strong>
              <small>Perpustakaan Pendidikan Indonesia</small>
            </div>
          </div>
          <div ref={rightBoardRef} className="fb-board fb-board-right" aria-hidden="true" />
          <div className="fb-spine" aria-hidden="true">
            <span />
            <span />
          </div>

          {/* Fanned double-sided 3D pages */}
          {pages.map((book, idx) => (
            <div
              key={book.id}
              ref={(el) => {
                pageRefs.current[idx] = el;
              }}
              className="fb-page"
              onClick={() => {
                if (animRef.current.dragMoved) return;
                // Clicking right-side page flips forward; clicking left-side flips backward
                if (idx >= activeIndex && activeIndex < maxIndex) {
                  goToPage(idx + 1);
                } else if (idx < activeIndex) {
                  goToPage(idx);
                }
              }}
            >
              {/* Front side of the page: Real book cover */}
              <div className="fb-face fb-face-front">
                <BookCover book={book} eager className="fb-real-cover" />
                <span className="fb-page-thickness" aria-hidden="true" />
                <div
                  ref={(el) => {
                    lightRefs.current[idx] = el;
                  }}
                  className="fb-specular"
                  aria-hidden="true"
                />
              </div>

              {/* Back side of the page: Cream editorial inside page */}
              <div className="fb-face fb-face-back">
                <div className="fb-inside-page">
                  <span className="fb-inside-kicker">
                    {book.category} · {book.year}
                  </span>
                  <h3>{book.title}</h3>
                  <p className="fb-inside-author">oleh {book.author}</p>
                  <div className="fb-inside-rating">
                    <Star size={13} fill="currentColor" />
                    <span>{book.rating}</span>
                    <small>· {book.stock > 0 ? `${book.stock} tersedia` : "Stok habis"}</small>
                  </div>
                  <p className="fb-inside-synopsis">{book.synopsis}</p>
                  <button
                    type="button"
                    className="fb-detail-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/katalog/${book.id}`);
                    }}
                  >
                    Lihat detail buku <ArrowRight size={14} />
                  </button>
                </div>
                <span className="fb-page-thickness fb-thickness-left" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div ref={navRef} className="fb-nav">
        <button
          type="button"
          className="fb-nav-btn"
          disabled={activeIndex <= 0}
          onClick={() => goToPage(activeIndex - 1)}
          aria-label="Halaman sebelumnya"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="fb-dots" role="tablist" aria-label="Pilih buku favorit">
          {pages.map((book, idx) => (
            <button
              key={book.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              aria-label={book.title}
              className={`fb-dot ${activeIndex === idx ? "is-active" : ""}`}
              onClick={() => goToPage(idx)}
            />
          ))}
        </div>

        <button
          type="button"
          className="fb-nav-btn"
          disabled={activeIndex >= maxIndex}
          onClick={() => goToPage(activeIndex + 1)}
          aria-label="Halaman berikutnya"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
