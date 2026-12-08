/**
 * Botanical line-work for page headers.
 *
 * A low hedge of palm fronds grows from the bottom edge of the header band and
 * a single frangipani sprig sits at the right — the same drawings as the
 * sign-in panel, reduced to thin sage strokes. The fronds live in the band's
 * bottom padding and fade upward, so they never sit under running text. Purely
 * decorative: hidden from assistive technology and non-interactive.
 */
const COUNT = 16;

/** Deterministic pseudo-random in [0, 1) so the hedge is stable between renders. */
const noise = (index) => {
  const value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function Frond({ height, lean }) {
  return (
    <svg
      viewBox="0 0 44 64"
      className="h-full w-auto"
      style={{ height }}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      transform={`rotate(${lean} 22 64)`}
    >
      <path d="M22 64 C 21 46 21 26 23 4" strokeWidth="1.1" />
      {[0, 1, 2, 3, 4].map((row) => {
        const y = 56 - row * 11;
        const reach = 17 - row * 2.2;
        return (
          <g key={row} strokeWidth="1">
            <path d={`M22 ${y} q -${reach * 0.6} -3 -${reach} -10`} />
            <path d={`M22 ${y} q ${reach * 0.6} -3 ${reach} -10`} />
          </g>
        );
      })}
      <path
        d="M23 12 q 6 -6 12 -8 M23 12 q -6 -6 -12 -8"
        strokeWidth="1"
        opacity="0.8"
      />
    </svg>
  );
}

export default function PageHeaderMarks({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-[38px] text-sage-strong opacity-[0.18] sm:h-[44px]"
        style={{
          maskImage: "linear-gradient(to top, #000 45%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, #000 45%, transparent 100%)",
        }}
      >
        {Array.from({ length: COUNT }, (_, index) => {
          const seed = noise(index);
          return (
            <span
              key={index}
              className="absolute bottom-0 flex items-end"
              style={{
                left: `${(index / COUNT) * 100 + seed * 4}%`,
                height: `${Math.round(66 + seed * 34)}%`,
                opacity: 0.55 + seed * 0.45,
              }}
            >
              <Frond height="100%" lean={Math.round((seed - 0.5) * 18)} />
            </span>
          );
        })}

        {/* Frangipani sprig, right end of the hedge. */}
        <svg
          viewBox="0 0 120 64"
          className="absolute right-3 bottom-0 h-full w-auto sm:right-6"
          style={{ height: "62%" }}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <g transform="translate(112 56) rotate(-8)" strokeWidth="1.1">
            <path d="M0 0 C -26 -2 -48 -10 -68 -24" />
            {[
              { x: -34, y: -10, r: -14 },
              { x: -64, y: -22, r: 10 },
            ].map((flower) => (
              <g
                key={flower.x}
                transform={`translate(${flower.x} ${flower.y}) rotate(${flower.r})`}
              >
                {[0, 72, 144, 216, 288].map((angle) => (
                  <path
                    key={angle}
                    d="M0 0 C 5 -5 6 -13 0 -18 C -6 -13 -5 -5 0 0 Z"
                    transform={`rotate(${angle})`}
                  />
                ))}
                <circle cx="0" cy="0" r="1.6" opacity="0.8" />
              </g>
            ))}
            <path
              d="M-44 -14 C -34 -26 -20 -30 -10 -28 C -22 -18 -34 -14 -44 -14 Z"
              opacity="0.7"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}
