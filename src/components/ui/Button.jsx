import { Link } from "react-router-dom";
import cx from "../../lib/cx";

const variants = {
  primary:
    "bg-forest text-forest-deep hover:brightness-105 active:translate-y-px",
  secondary:
    "border border-line-strong bg-transparent text-ink hover:border-forest hover:text-forest",
  soft: "bg-sage-soft text-sage-strong hover:bg-[#2b3423]",
  terra: "bg-terra text-[#22160e] hover:brightness-105",
  ghost: "text-ink hover:bg-sage-soft/70 hover:text-forest",
  link: "text-forest underline decoration-line-strong underline-offset-4 hover:decoration-forest px-0",
};

const sizes = {
  xs: "h-8 gap-1.5 px-3 text-[11.5px]",
  sm: "h-9 gap-1.5 px-4 text-[12.5px]",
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
