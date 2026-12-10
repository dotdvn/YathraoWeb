import { Fragment, useEffect, useRef, useState } from "react";
import cx from "../../lib/cx";

/**
 * Word-by-word blur reveal for editorial statements. The words are always in
 * the document; they only sharpen as the line enters the viewport. Reduced
 * motion shows the finished line at once.
 */
export default function WordBlur({
  text,
  as: Tag = "p",
  className,
  stagger = 55,
  delay = 0,
}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const words = String(text).split(/\s+/).filter(Boolean);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} data-visible={visible ? "true" : "false"} className={cx("word-blur", className)}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span style={{ transitionDelay: `${delay + index * stagger}ms` }}>{word}</span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
