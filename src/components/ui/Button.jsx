import { Link } from "react-router-dom";
import cx from "../../lib/cx";

const variants = {
  primary:
    "bg-forest text-cream hover:bg-forest-deep active:translate-y-px shadow-[0_1px_0_rgba(23,54,42,0.18)]",
  secondary:
    "border border-line-strong bg-surface text-ink hover:border-forest hover:text-forest",
  soft: "bg-sage-soft text-forest hover:bg-[#dfe9da]",
  terra: "bg-terra text-[#2b1a10] hover:bg-[#cd7c53]",
  ghost: "text-ink hover:bg-shell hover:text-forest",
  link: "text-forest underline decoration-line-strong underline-offset-4 hover:decoration-forest px-0",
};

const sizes = {
  xs: "h-8 gap-1.5 px-2.5 text-[12px]",
  sm: "h-9 gap-1.5 px-3.5 text-[12.5px]",
  md: "h-11 gap-2 px-4.5 text-[13.5px]",
  lg: "h-12 gap-2.5 px-6 text-[14px]",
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
    "inline-flex shrink-0 items-center justify-center rounded-[9px] font-semibold transition-[background-color,border-color,color,transform] duration-200 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]",
    variants[variant],
    sizes[size],
    variant === "link" && "h-auto p-0",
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
