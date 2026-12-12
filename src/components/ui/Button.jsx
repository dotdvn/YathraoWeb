import { Link } from "react-router-dom";
import cx from "../../lib/cx";

const variants = {
  primary:
    "bg-forest text-forest-deep hover:-translate-y-px hover:bg-forest/90 hover:shadow-soft active:translate-y-px",
  secondary:
    "border border-line-strong bg-transparent text-ink hover:border-forest hover:text-forest",
  soft: "bg-sage-soft text-sage-strong hover:bg-[#2b3423]",
  terra: "bg-terra text-[#22160e] hover:brightness-105",
  ghost: "text-ink hover:bg-sage-soft/70 hover:text-forest",
  link: "text-forest underline decoration-line-strong underline-offset-4 hover:decoration-forest px-0",
};

const sizes = {
  // On a phone every button is at least 44px tall; desktop keeps the tighter sizes.
  xs: "h-8 min-h-11 gap-1.5 px-3 text-[11.5px] sm:min-h-0",
  sm: "h-9 min-h-11 gap-1.5 px-4 text-[12.5px] sm:min-h-0",
  md: "h-11 gap-2 px-5 text-[13.5px]",
  lg: "h-12 gap-2.5 px-7 text-[14px]",
};

export default function Button({
  to,
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  type = "button",
  ...props
}) {
  const classes = cx(
    "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-[-0.01em] transition-[background-color,border-color,color,transform,filter,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
    variants[variant],
    sizes[size],
    variant === "link" && "h-auto min-h-0 p-0",
    className,
  );

  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={classes} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
