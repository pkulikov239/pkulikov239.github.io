(() => {
  const story = document.querySelector(".rp-story");
  const stage = story.querySelector(".rp-stage");
  const certificate = stage.querySelector(".rp-certificate");
  const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");

  // Each stop pairs scroll progress with displacement: below, centred or above.
  // Both the browser timeline and the fallback use exactly the same stops.
  const tracks = [
    [".rp-certificate", [[.06, 0], [.16, -1]]],
    [".rp-detail", [[.13, 1], [.23, 0], [.61, 0], [.715, -1]]],
    [".rp-sample", [[.34, 0], [.43, -1]]],
    [".rp-close", [[.40, 1], [.49, 0]]],
    [".rp-wide", [[.685, 1], [.79, 0]]],
    [".rp-wide .rp-ink", [[.80, 1], [.90, 0]]]
  ].map(([selector, stops]) => ({element: stage.querySelector(selector), stops}));

  let animations = [];
  let origin = 0, travel = 0, pending = false;

  function transform(track, shift) {
    return `translate3d(0, ${shift * track.distance}px, 0)`;
  }

  function animate(start, end) {
    if (!window.ViewTimeline || !("rangeStart" in Animation.prototype)) return false;
    try {
      // Align the timeline with the sticky stage, including its initial margin.
      const timeline = new ViewTimeline({
        subject: story, inset: `${start}px calc(100% - ${end}px)`
      });
      for (const track of tracks) {
        const {element, stops} = track;
        const first = stops[0][0], last = stops[stops.length - 1][0];
        const frames = stops.map(([at, shift]) => ({
          offset: (at - first) / (last - first),
          opacity: 1 - Math.abs(shift),
          ...(track.distance && {transform: transform(track, shift)}),
          easing: "cubic-bezier(.333333, 0, .666667, 1)"
        }));
        const animation = element.animate(frames, {
          timeline, fill: "both",
          rangeStart: `contain ${first * 100}%`,
          rangeEnd: `contain ${last * 100}%`
        });
        animations.push(animation);
        if (animation.timeline !== timeline) throw new Error("Unsupported timeline");
      }
      return true;
    } catch {
      // Some engines support only a subset of the scroll animation API.
      for (const animation of animations) animation.cancel();
      animations = [];
      return false;
    }
  }

  function paint() {
    pending = false;
    if (!travel) return;
    const progress = (scrollY - origin) / travel;
    for (const track of tracks) {
      const {stops, element} = track;
      let i = 1;
      while (i < stops.length - 1 && progress > stops[i][0]) i++;
      const [a, from] = stops[i - 1], [b, to] = stops[i];
      const t = Math.max(0, Math.min(1, (progress - a) / (b - a)));
      const shift = from + (to - from) * t * t * (3 - 2 * t);
      if (shift === track.previous) continue;
      track.previous = shift;
      element.style.opacity = 1 - Math.abs(shift);
      if (track.distance) element.style.transform = transform(track, shift);
    }
  }

  function schedule() {
    if (!pending && travel) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }

  function layout() {
    removeEventListener("scroll", schedule);
    for (const animation of animations) animation.cancel();
    animations = [];
    travel = 0;
    for (const track of tracks) {
      track.previous = undefined;
      track.element.style.removeProperty("opacity");
      track.element.style.removeProperty("transform");
    }

    story.classList.toggle("is-scrolling", motion.matches);
    if (!motion.matches) return;
    // Use a stable viewport while the mobile browser's toolbars slide away.
    const viewport = parseFloat(getComputedStyle(story, "::before").height) || document.documentElement.clientHeight;
    const height = stage.offsetHeight;
    if (height > viewport) {
      story.classList.remove("is-scrolling");
      return;
    }

    const inset = (viewport - height) / 2;
    const lead = Math.min(.2 * viewport, Math.max(0, (height - certificate.offsetHeight) / 2 - 48));
    stage.style.setProperty("--rp-inset", inset + "px");
    stage.style.setProperty("--rp-lead", -lead + "px");
    for (const track of tracks) {
      track.distance = track.element.matches(".rp-ink") ? 0 :
        track.element.parentElement === stage ? Math.min(.30 * viewport, 300) : Math.min(.20 * viewport, 170);
    }
    if (animate(inset + lead, inset + height)) return;

    const bounds = story.getBoundingClientRect();
    origin = scrollY + bounds.top - inset - lead;
    travel = bounds.height - height + lead;
    addEventListener("scroll", schedule, {passive: true});
    paint();
  }

  const observer = new ResizeObserver(layout);
  observer.observe(story);
  observer.observe(document.querySelector(".page-head"));
  motion.addEventListener("change", layout);
  addEventListener("pageshow", layout);
  document.fonts.ready.then(layout);
  layout();
})();
