function scrollBehavior(): ScrollBehavior {
  return typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function waitForElement(
  id: string,
  attempts = 60,
): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    let tries = 0;
    const tick = () => {
      const el = document.getElementById(id);
      if (el || ++tries >= attempts) resolve(el);
      else requestAnimationFrame(tick);
    };
    tick();
  });
}

export function handleSectionLinkClick(
  event: { preventDefault: () => void },
  href: string,
  navigate: (href: string) => Promise<void> | void,
): boolean {
  if (!href.startsWith("/#")) return false;
  const id = href.slice(2);
  event.preventDefault();

  const scrollTo = (el: HTMLElement | null) =>
    el?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });

  const current = document.getElementById(id);
  if (current) {
    scrollTo(current);
  } else {
    void Promise.resolve(navigate("/")).then(() =>
      waitForElement(id).then(scrollTo),
    );
  }
  return true;
}
