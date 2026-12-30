import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import BookCover from "./BookCover.jsx";
import "./TunnelBookSlider.css";

// Visual poster themes cycled/assigned so adjacent cards in the tunnel have strong
// editorial contrast similar to a kinetic poster ribbon.
const POSTER_THEMES = {
  "1": { bg: "linear-gradient(155deg, #ff542e 0%, #e03219 100%)", ink: "#120d0c", accent: "#fff4e6", motif: "sun" },
  "2": { bg: "linear-gradient(160deg, #0d2137 0%, #1c4e75 100%)", ink: "#f7f3ea", accent: "#f0a254", motif: "arch" },
  "3": { bg: "linear-gradient(155deg, #f2e2b6 0%, #d9b04a 100%)", ink: "#1f1d17", accent: "#9e3623", motif: "bands" },
  "4": { bg: "linear-gradient(160deg, #f7f4ec 0%, #ebe3d0 100%)", ink: "#171717", accent: "#e05a2b", motif: "dots" },
  "5": { bg: "linear-gradient(160deg, #214034 0%, #527862 100%)", ink: "#f8f4ea", accent: "#f2ca7e", motif: "rings" },
  "6": { bg: "linear-gradient(155deg, #0c48d4 0%, #2a78f6 100%)", ink: "#f5f8ff", accent: "#a8d8ff", motif: "spiral" },
  "7": { bg: "linear-gradient(155deg, #111318 0%, #272b35 100%)", ink: "#f5f6f8", accent: "#ff6b35", motif: "grid" },
  "8": { bg: "linear-gradient(155deg, #6e141f 0%, #b3262e 100%)", ink: "#fff4e8", accent: "#120d0d", motif: "wave" },
  "9": { bg: "linear-gradient(160deg, #8b4513 0%, #d67a32 100%)", ink: "#fff9ef", accent: "#1a2936", motif: "split" },
  "10": { bg: "linear-gradient(160deg, #dad2f0 0%, #8e79c7 100%)", ink: "#181523", accent: "#fffdf8", motif: "orbit" },
  "11": { bg: "linear-gradient(155deg, #06182c 0%, #0d4a6e 100%)", ink: "#e8f6ff", accent: "#4cc9f0", motif: "cosmos" },
  "12": { bg: "linear-gradient(160deg, #ece8df 0%, #cfc6b2 100%)", ink: "#1f2a33", accent: "#123654", motif: "stripe" },
};

const FALLBACK_THEMES = Object.values(POSTER_THEMES);

const SLOT_COUNT = 24;
const STEP_DEG = 360 / SLOT_COUNT; // 15deg per card
const VISIBLE_LIMIT_DEG = 86; // Hide cards behind the cylinder equator

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Build a 24-card seamless loop using the provided books, randomized so
// consecutive cards never repeat the same book (including wrap-around seam).
function buildTunnelDeck(books) {
  if (!books?.length) return [];
  const deck = [];
  let safety = 0;
  while (deck.length < SLOT_COUNT && safety < 20) {
    safety += 1;
    const batch = shuffleArray(books);
    for (const book of batch) {
      if (deck.length >= SLOT_COUNT) break;
      const prev = deck[deck.length - 1];
      if (prev && prev.id === book.id && books.length > 1) {
        continue;
      }
      deck.push(book);
    }
  }
  // Ensure seam between last and first card doesn't repeat the same book
  if (deck.length > 2 && deck[0].id === deck[deck.length - 1].id) {
    const swapIdx = deck.findIndex((b) => b.id !== deck[0].id && b.id !== deck[deck.length - 2].id);
    if (swapIdx > 0) {
      [deck[deck.length - 1], deck[swapIdx]] = [deck[swapIdx], deck[deck.length - 1]];
    }
  }
  return deck.map((book, slotIndex) => ({
    book,
    key: `${book.id}-slot-${slotIndex}`,
    theme: POSTER_THEMES[book.id] || FALLBACK_THEMES[slotIndex % FALLBACK_THEMES.length],
  }));
}

// Wrap angle delta smoothly into [-180, 180)
function normalizeAngle(deg) {
  let a = deg % 360;
  if (a >= 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

function PosterMotif({ motif, accent }) {
  if (motif === "spiral" || motif === "rings") {
    return (
      <span className="tfs-motif tfs-motif-rings" style={{ borderColor: accent }} aria-hidden="true">
        <i style={{ borderColor: accent }} />
        <b style={{ borderColor: accent }} />
      </span>
    );
  }
  if (motif === "sun" || motif === "cosmos") {
    return <span className="tfs-motif tfs-motif-sun" style={{ background: accent }} aria-hidden="true" />;
  }
  if (motif === "arch") {
    return <span className="tfs-motif tfs-motif-arch" style={{ background: accent }} aria-hidden="true" />;
  }
  if (motif === "dots") {
    return (
      <span className="tfs-motif tfs-motif-dots" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ background: i === 4 ? accent : "currentColor" }} />
        ))}
      </span>
    );
  }
  if (motif === "wave") {
    return <span className="tfs-motif tfs-motif-wave" style={{ background: accent }} aria-hidden="true" />;
  }
  if (motif === "grid") {
    return (
      <span className="tfs-motif tfs-motif-grid" style={{ color: accent }} aria-hidden="true">
        <i /><i /><i /><i />
      </span>
    );
  }
  if (motif === "bands" || motif === "stripe") {
    return (
      <span className="tfs-motif tfs-motif-bands" style={{ color: accent }} aria-hidden="true">
        <i /><i /><i />
      </span>
    );
  }
  if (motif === "orbit") {
    return <span className="tfs-motif tfs-motif-orbit" style={{ borderColor: accent }} aria-hidden="true" />;
  }
  return <span className="tfs-motif tfs-motif-split" style={{ background: accent }} aria-hidden="true" />;
}

export default function TunnelBookSlider({ books }) {
  const navigate = useNavigate();
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);

  const [deck] = useState(() => buildTunnelDeck(books));
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === "undefined") return true;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [stageSize, setStageSize] = useState({ width: 1200, height: 520 });

  // Imperative animation state so 60fps loop never triggers React re-renders
  const animRef = useRef({
    angle: 0, // Current rotation offset in degrees
    velocity: 0, // Inertial velocity from drag/nudge (deg/sec)
    baseSpeed: 6.4, // Auto-glide speed (deg/sec) — positive glides left -> right like the video
    hoverFactor: 1, // Smoothly lerped to 0.15 when hovering a card
    isHovered: false,
    hoveredIndex: -1,
    cardHover: new Array(SLOT_COUNT).fill(0),
    isDragging: false,
    dragStartX: 0,
    dragStartAngle: 0,
    dragMoved: false,
    lastPointerX: 0,
    lastPointerTime: 0,
    isVisible: true,
    isPlaying: true,
    geom: { radius: 220, perspective: 242, cardW: 54, cardH: 82, renderScale: 0.25 },
  });

  useEffect(() => {
    animRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  // Re-measure stage so the 3D cylinder fits every viewport width cleanly
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.max(320, rect.width);
      const height = Math.max(300, rect.height);
      // Solve cylinder radius so +-76deg spans cleanly to the viewport edges
      const isMobile = width < 640;
      const isTablet = width < 960;
      const radius = isMobile
        ? width * 0.26
        : isTablet
          ? width * 0.22
          : Math.min(255, width * 0.195);
      // Tight perspective ratio creates the dramatic concave hourglass/tunnel curve
      const perspective = radius * (isMobile ? 1.18 : 1.09);
      const arcPerSlot = radius * ((STEP_DEG * Math.PI) / 180);
      // 1.06x spacing matches the video's clean even gaps along the cylinder
      const cardW = arcPerSlot / 1.06;
      const cardH = cardW * 1.54;
      // Render cards internally at 4x resolution and scale down inside 3D transform
      // so perspective-zoomed edge cards remain razor sharp
      const renderScale = 0.25;
      animRef.current.geom = { radius, perspective, cardW, cardH, renderScale };
      setStageSize({ width, height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause animation work when scrolled out of view
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        animRef.current.isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  const applyTransforms = useCallback(() => {
    const { angle, geom, cardHover, hoveredIndex } = animRef.current;
    const { radius, renderScale } = geom;
    const cards = cardRefs.current;
    for (let i = 0; i < cards.length; i += 1) {
      const node = cards[i];
      if (!node) continue;
      const thetaDeg = normalizeAngle(i * STEP_DEG + angle);
      const absDeg = Math.abs(thetaDeg);
      if (absDeg > VISIBLE_LIMIT_DEG) {
        node.style.visibility = "hidden";
        node.style.opacity = "0";
        continue;
      }
      const rad = (thetaDeg * Math.PI) / 180;
      const x = Math.sin(rad) * radius;
      const z = radius * (1 - Math.cos(rad));
      const h = cardHover[i] || 0;
      const zoomScale = renderScale * (1 + h * 0.34);
      const zPop = z + h * 34;
      // Soft atmospheric fade right as cards enter/exit the outer frame edge
      const fade = absDeg > 78 ? Math.max(0, 1 - (absDeg - 78) / 8) : 1;
      node.style.visibility = "visible";
      node.style.opacity = fade.toFixed(3);
      // Hovered card floats cleanly above neighbors, then settles back into its exact layer
      node.style.zIndex = hoveredIndex === i || h > 0.08
        ? String(900 + Math.round(h * 100))
        : String(Math.round(absDeg * 10));
      node.style.transform = `translate3d(-50%, -50%, 0) translate3d(${x.toFixed(2)}px, 0px, ${zPop.toFixed(2)}px) rotateY(${(-thetaDeg * (1 - h * 0.35)).toFixed(3)}deg) scale(${zoomScale.toFixed(4)})`;
    }
  }, []);

  // Main 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      const state = animRef.current;

      if (state.isVisible && !document.hidden) {
        // Smoothly slow down while user hovers a card so clicking feels effortless
        const targetHover = state.isHovered ? 0.14 : 1;
        state.hoverFactor += (targetHover - state.hoverFactor) * Math.min(1, dt * 7);

        // Smoothly zoom hovered card forward and return it when cursor moves away
        const lerpRate = Math.min(1, dt * 11);
        for (let i = 0; i < SLOT_COUNT; i += 1) {
          const goal = state.hoveredIndex === i && !state.isDragging ? 1 : 0;
          state.cardHover[i] += (goal - state.cardHover[i]) * lerpRate;
          if (state.cardHover[i] < 0.002 && goal === 0) state.cardHover[i] = 0;
        }

        if (!state.isDragging) {
          const autoVel = state.isPlaying ? state.baseSpeed * state.hoverFactor : 0;
          state.angle += (autoVel + state.velocity) * dt;
          // Decay drag/button inertia smoothly
          state.velocity *= Math.pow(0.08, dt);
          if (Math.abs(state.velocity) < 0.05) state.velocity = 0;
        }
        applyTransforms();
      }
      rafId = requestAnimationFrame(tick);
    };

    applyTransforms();
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [applyTransforms]);

  // Pointer drag / swipe interaction
  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    const state = animRef.current;
    state.isDragging = true;
    state.dragStartX = event.clientX;
    state.dragStartAngle = state.angle;
    state.dragMoved = false;
    state.lastPointerX = event.clientX;
    state.lastPointerTime = performance.now();
    state.velocity = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (event) => {
    const state = animRef.current;
    if (!state.isDragging) return;
    const dx = event.clientX - state.dragStartX;
    if (Math.abs(dx) > 5) state.dragMoved = true;
    const sensitivity = 95 / Math.max(320, stageSize.width);
    state.angle = state.dragStartAngle + dx * sensitivity;

    const now = performance.now();
    const dt = (now - state.lastPointerTime) / 1000;
    if (dt > 0.008) {
      const instVel = ((event.clientX - state.lastPointerX) * sensitivity) / dt;
      state.velocity = Math.max(-140, Math.min(140, instVel));
      state.lastPointerX = event.clientX;
      state.lastPointerTime = now;
    }
    applyTransforms();
  };

  const handlePointerUp = () => {
    const state = animRef.current;
    if (!state.isDragging) return;
    state.isDragging = false;
    setIsDragging(false);
    // Keep dragMoved true for one tick so card onClick ignores drag releases
    if (state.dragMoved) {
      window.setTimeout(() => {
        animRef.current.dragMoved = false;
      }, 60);
    }
  };

  const handleWheel = (event) => {
    // Only capture mostly-horizontal wheel/trackpad swipes so vertical page scroll stays native
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 4) {
      event.preventDefault();
      animRef.current.angle -= event.deltaX * 0.07;
      animRef.current.velocity = -event.deltaX * 0.6;
    }
  };

  const nudge = (direction) => {
    animRef.current.velocity += direction * 42;
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      nudge(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      nudge(1);
    } else if (event.key === " " && event.target === sectionRef.current) {
      event.preventDefault();
      setIsPlaying((p) => !p);
    }
  };

  const cardInnerSize = useMemo(() => {
    const { cardW, cardH, renderScale } = animRef.current.geom;
    const inv = 1 / renderScale;
    return {
      width: `${(cardW * inv).toFixed(1)}px`,
      height: `${(cardH * inv).toFixed(1)}px`,
    };
  }, [stageSize.width]);

  const perspectivePx = `${animRef.current.geom.perspective.toFixed(1)}px`;

  return (
    <section
      ref={sectionRef}
      className="tfs-section"
      aria-label="Jelajahi Buku"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <h2 className="tfs-title">Jelajahi Buku</h2>
      <div
        ref={stageRef}
        className={`tfs-stage ${isDragging ? "is-dragging" : ""}`}
        style={{ perspective: perspectivePx }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          animRef.current.isHovered = false;
          animRef.current.hoveredIndex = -1;
        }}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
      >
        <div className="tfs-ring">
          {deck.map(({ book, key, theme }, idx) => (
            <button
              key={key}
              type="button"
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="tfs-card"
              style={{
                width: cardInnerSize.width,
                height: cardInnerSize.height,
                background: theme.bg,
                color: theme.ink,
              }}
              aria-label={`Lihat buku ${book.title} oleh ${book.author}`}
              onPointerEnter={() => {
                animRef.current.isHovered = true;
                animRef.current.hoveredIndex = idx;
              }}
              onPointerLeave={() => {
                animRef.current.isHovered = false;
                if (animRef.current.hoveredIndex === idx) animRef.current.hoveredIndex = -1;
              }}
              onFocus={() => {
                animRef.current.isHovered = true;
                animRef.current.hoveredIndex = idx;
              }}
              onBlur={() => {
                animRef.current.isHovered = false;
                if (animRef.current.hoveredIndex === idx) animRef.current.hoveredIndex = -1;
              }}
              onClick={() => {
                if (animRef.current.dragMoved) return;
                navigate(`/katalog/${book.id}`);
              }}
            >
              <BookCover book={book} eager className="tfs-cover-fill">
                <PosterMotif motif={theme.motif} accent={theme.accent} />
                <span className="tfs-card-top">
                  <span>{book.category.toUpperCase()}</span>
                  <span>{book.year}</span>
                </span>
                <span className="tfs-card-title">{book.title}</span>
                <span className="tfs-card-bottom">
                  <span className="tfs-card-author">{book.author}</span>
                  <span className="tfs-card-rating">★ {book.rating}</span>
                </span>
              </BookCover>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
