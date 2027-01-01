export function dissolve(
  element: HTMLElement,
  options?: { duration?: number; onComplete?: () => void },
) {
  const duration = options?.duration ?? 180;
  const onComplete = options?.onComplete;
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || typeof element.animate !== "function") {
    onComplete?.();
    return;
  }

  element.style.pointerEvents = "none";

  const anim = element.animate(
    [
      { opacity: getComputedStyle(element).opacity || "1", filter: "blur(0px)", transform: getComputedStyle(element).transform || "none" },
      { opacity: 0, filter: "blur(8px)", transform: `${getComputedStyle(element).transform === "none" ? "" : getComputedStyle(element).transform} scale(0.92)`.trim() },
    ],
    {
      duration,
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
      fill: "forwards",
    },
  );

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    onComplete?.();
  };

  anim.onfinish = finish;
  anim.oncancel = finish;
  window.setTimeout(finish, duration + 40);
}
