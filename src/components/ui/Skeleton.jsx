import cx from "../../lib/cx";

export default function Skeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cx("animate-pulse rounded-[7px] bg-line/60", className)}
    />
  );
}
