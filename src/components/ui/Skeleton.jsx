import cx from "../../lib/cx";

export default function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cx("animate-pulse rounded-[6px] bg-line/70", className)}
    />
  );
}
