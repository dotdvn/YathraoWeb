import { Fragment, useEffect, useRef } from "react";
import cx from "../../lib/cx";

/**
 * Scroll-driven character fill: each character lights up as the statement
 * moves through the viewport. The text stays as readable words, so it wraps at
 * spaces and reads normally. Reduced motion lights the whole line at once.
 */
export default function CharFill({ text, as: Tag = "p", className }) {
  const ref = useRef(null);
  const marks = useRef([]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const paint = (ratio) => {
      const list = marks.current.filter(Boolean);
      const lit = Math.round(ratio * list.length);
      list.forEach((span, index) => {
        span.classList.toggle("is-lit", index < lit);
      });
    };

    if (reduce) {
      paint(1);
      return undefined;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const viewport = window.innerHeight || 1;
      const start = viewport * 0.84;
      const end = viewport * 0.24;
      const span = Math.max(1, rect.height + (start - end));
      const ratio = (start - rect.top) / span;
      paint(Math.min(1, Math.max(0, ratio)));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [text]);

  let counter = 0;

  return (
    <Tag ref={ref} className={cx("char-fill", className)}>
      {String(text)
        .split(/\s+/)
        .map((word, wordIndex, list) => (
          <Fragment key={`${word}-${wordIndex}`}>
            <span className="cf-word">
              {[...word].map((character, characterIndex) => {
                const index = counter;
                counter += 1;
                return (
                  <span
                    key={`${character}-${characterIndex}`}
                    className="cf-char"
                    ref={(element) => {
                      marks.current[index] = element;
                    }}
                  >
                    {character}
                  </span>
                );
              })}
            </span>
            {wordIndex < list.length - 1 ? " " : null}
          </Fragment>
        ))}
    </Tag>
  );
}
