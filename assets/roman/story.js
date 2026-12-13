(() => {
  const story = document.querySelector(".rp-story");
  const stage = story.querySelector(".rp-stage");
  const scene = name => stage.querySelector(".rp-" + name);
  const certificate = scene("certificate");
  const detail = scene("detail");
  const sample = scene("sample");
  const close = scene("close");
  const wide = scene("wide");
  const labels = wide.querySelector(".rp-ink");
  const motion = matchMedia("screen and (prefers-reduced-motion: no-preference)");
  let start = 0, travel = 0, pending = false;

  function showFrame(element, enter, exit = 0) {
    const amount = enter * (1 - exit);
    // Positive offsets enter from below, negative offsets leave above.
    element.style.setProperty("--rp-shift", 1 - enter - exit);
    element.style.opacity = amount;
    element.classList.toggle("rp-visible", amount > .5);
  }

  function paint() {
    pending = false;
    if (!travel) return;
    const progress = (start - story.getBoundingClientRect().top) / travel;
    function ramp(start, end) {
      const v = Math.max(0, Math.min(1, (progress - start) / (end - start)));
      return v * v * (3 - 2 * v);
    }
    // Overlap only the faint ends of adjacent frames to keep text legible.
    showFrame(certificate, 1, ramp(.06, .16));
    showFrame(detail, ramp(.13, .23), ramp(.61, .715));
    showFrame(sample, 1, ramp(.34, .43));
    showFrame(close, ramp(.40, .49));
    showFrame(wide, ramp(.685, .79));
    // The arrows move with the mosaic, then appear over their targets.
    labels.style.opacity = ramp(.8, .90);
  }

  function layout() {
    const viewport = document.documentElement.clientHeight;
    story.classList.toggle("is-scrolling", motion.matches);
    const height = stage.offsetHeight;
    if (!motion.matches || height > viewport) {
      // Retain the complete sequence in normal reading order on short screens.
      story.classList.remove("is-scrolling");
      for (const element of [certificate, detail, sample, close, wide, labels]) {
        element.style.removeProperty("opacity");
        element.style.removeProperty("--rp-shift");
        element.classList.remove("rp-visible");
      }
      travel = 0;
      return;
    }
    const inset = (viewport - height) / 2;
    // On tall phones the text and star field occupy more height than the
    // certificate. Trim just the empty space before the first frame pins.
    const lead = Math.min(.2 * viewport, Math.max(0, (height - certificate.offsetHeight) / 2 - 48));
    stage.style.setProperty("--rp-inset", inset + "px");
    stage.style.setProperty("--rp-lead", -lead + "px");
    start = inset + lead;
    travel = story.offsetHeight - height + lead;
    paint();
  }

  addEventListener("scroll", () => {
    if (!pending && travel) {
      pending = true;
      requestAnimationFrame(paint);
    }
  }, {passive: true});
  addEventListener("resize", layout);
  addEventListener("pageshow", layout);
  motion.addEventListener("change", layout);
  document.fonts.ready.then(layout);
  layout();
})();
