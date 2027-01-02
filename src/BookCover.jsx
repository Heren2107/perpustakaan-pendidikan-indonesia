import { useState } from "react";

/**
 * Renders a real book cover photo (explicit coverImage -> Open Library ISBN with 404 on miss)
 * and gracefully falls back to a styled editorial cover if unavailable.
 * Avoids Google Books ISBN endpoints that return "image not available" placeholder PNGs.
 */
export default function BookCover({ book, className = "", eager = false, children }) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const isbn = String(book.isbn || "").replace(/[^0-9Xx]/g, "");
  const sources = [];
  if (isbn) {
    sources.push(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`);
  }
  if (book.coverImage) {
    sources.push(book.coverImage);
  }

  const activeSrc = sources[sourceIndex] || "";

  function advanceFallback() {
    setLoaded(false);
    setSourceIndex((prev) => prev + 1);
  }

  return (
    <div className={`real-cover cover-${book.cover || "navy"} ${loaded ? "has-photo" : ""} ${className}`}>
      {activeSrc && (
        <img
          key={activeSrc}
          src={activeSrc}
          alt={`Sampul buku ${book.title}`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          referrerPolicy="no-referrer"
          className="real-cover-img"
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth < 30 || img.naturalHeight < 30) {
              advanceFallback();
            } else {
              setLoaded(true);
            }
          }}
          onError={advanceFallback}
        />
      )}
      <div className="real-cover-fallback" aria-hidden={loaded}>
        <span className="real-cover-brand">PPI EDITION</span>
        <strong className="real-cover-title">{book.title}</strong>
        <small className="real-cover-author">{book.author}</small>
      </div>
      <span className="real-cover-spine" aria-hidden="true" />
      {children}
    </div>
  );
}
