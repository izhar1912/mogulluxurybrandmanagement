(() => {
  const KEY = "mlbm-a11y";
  const root = document.documentElement;
  const icon = (d) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  // [key, label, icon, level names] (no level names = simple on/off)
  const tools = [
    ["contrast", "Contrast +", icon('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'), ["Invert colors", "Dark contrast", "Light contrast"]],
    ["links", "Highlight Links", icon('<path d="M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>')],
    ["text", "Bigger Text", icon('<path d="M3 7V5h11v2M8.500 5v14M13 12v-1h8v1M17 11v8"/>'), ["Large", "Larger", "Largest"]],
    ["space", "Text Spacing", icon('<path d="M7 5V3h10v2M12 3v11M3 19h18M6 16l-3 3 3 3M18 16l3 3-3 3"/>'), ["Light", "Medium", "Wide"]],
    ["motion", "Pause Animations", icon('<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>')],
    ["images", "Hide Images", icon('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 3l16 18"/>')],
    ["dyslexia", "Dyslexia Friendly", '<span class="ax-df" aria-hidden="true">Df</span>'],
    ["cursor", "Cursor", icon('<path d="M6 3v15l4-3.500 2.500 6 3-1.300-2.500-5.700h5z"/>')],
    ["tips", "Tooltips", icon('<path d="M3 4h18v13H9l-5 4v-4H3zM8 11h.01M12 11h.01M16 11h.01"/>')],
    ["line", "Line Height", icon('<path d="M12 5h9M12 12h9M12 19h9M5 4v16M2 7l3-3 3 3M2 17l3 3 3-3"/>'), ["1.6", "1.9", "2.3"]],
    ["align", "Text Align", icon('<path d="M3 5h18M3 10h12M3 15h18M3 20h12"/>'), ["Left", "Center", "Right", "Justify"]],
    ["sat", "Saturation", icon('<path d="M12 3s7 7 7 11.500a7 7 0 0 1-14 0C5 10 12 3 12 3z"/>'), ["Low", "High", "Grayscale"]],
  ];
  const corners = { "bottom-right": "Bottom right", "bottom-left": "Bottom left", "top-right": "Top right", "top-left": "Top left" };

  let state = {};
  try {
    state = JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {}
  };

  const base = (document.querySelector('link[rel="icon"]')?.getAttribute("href") || "").replace(/images\/brand\/favicon\.svg$/, "");
  const person = icon('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="7" r="1.200" fill="currentColor"/><path d="M7 10l5 1 5-1M12 11v4l-3 4M12 15l3 4"/>');

  document.body.insertAdjacentHTML(
    "beforeend",
    `<button type="button" class="ax-fab" aria-controls="ax" aria-expanded="false" aria-label="Open accessibility menu (Alt+A)">${person}</button>
    <section class="ax" id="ax" role="dialog" aria-labelledby="ax-title" hidden>
      <div class="ax-head"><h2 id="ax-title">Accessibility Menu (Alt+A)</h2><button type="button" class="ax-close" aria-label="Close accessibility menu">&times;</button></div>
      <div class="ax-body">
        <button type="button" class="ax-wide ax-how" aria-expanded="false" aria-controls="ax-help">&#9654; How It Works</button>
        <ul class="ax-help" id="ax-help" hidden>
          <li>Select a tile to turn a setting on or off.</li>
          <li>Tiles with bars have several levels. Keep selecting to step through them.</li>
          <li>Your choices are remembered on this device.</li>
          <li>Press Alt+A to open or close this menu, and Esc to close it.</li>
        </ul>
        <button type="button" class="ax-switch" role="switch" aria-checked="false"><span>Oversized Widget</span><span class="ax-track" aria-hidden="true"></span></button>
        <div class="ax-grid">${tools
          .map(
            ([key, label, svg, levels]) =>
              `<button type="button" class="ax-tile" data-tool="${key}">${svg}<span>${label}</span>${levels ? `<span class="ax-steps" aria-hidden="true">${"<i></i>".repeat(levels.length)}</span>` : ""}</button>`,
          )
          .join("")}</div>
        <button type="button" class="ax-wide ax-reset">&#8635; Reset All Accessibility Settings</button>
        <button type="button" class="ax-more" aria-expanded="false" aria-controls="ax-move"><span class="ax-gear">${icon('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>')}</span><span>Move/Hide Accessibility Widget</span><span aria-hidden="true">&rsaquo;</span></button>
        <div class="ax-move" id="ax-move" hidden>
          ${Object.entries(corners)
            .map(([k, v]) => `<button type="button" data-corner="${k}">${v}</button>`)
            .join("")}
          <button type="button" class="ax-hide">Hide widget button</button>
          <p>The button stays hidden until you close this tab. Alt+A still opens the menu.</p>
        </div>
      </div>
      <div class="ax-foot"><a href="${base}accessibility.html">Accessibility Statement</a><span>Mogul</span></div>
    </section>
    <div class="ax-tip" role="tooltip" id="ax-tip" hidden></div>
    <p class="sr-ax" aria-live="polite" style="position:fixed;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></p>`,
  );

  const $ = (s) => document.querySelector(s);
  const fab = $(".ax-fab"),
    panel = $("#ax"),
    tip = $("#ax-tip"),
    live = $(".sr-ax"),
    big = $(".ax-switch");
  let hidden = false;
  try {
    hidden = sessionStorage.getItem(KEY + "-hidden") === "1";
  } catch (e) {}

  function apply() {
    tools.forEach(([key, label, , levels]) => {
      const value = Number(state[key]) || 0;
      const tile = panel.querySelector(`[data-tool="${key}"]`);
      tile.dataset.on = String(value > 0);
      if (levels) {
        levels.forEach((_, i) => root.classList.toggle(`ax-${key}-${i + 1}`, value === i + 1));
        tile.querySelectorAll("i").forEach((bar, i) => bar.classList.toggle("on", i < value));
        tile.setAttribute("aria-label", `${label}: ${value ? levels[value - 1] : "off"}`);
      } else {
        root.classList.toggle("ax-" + key, value > 0);
        tile.setAttribute("aria-pressed", String(value > 0));
      }
    });
    // Pause Animations also settles the site's scroll animations and smooth scrolling.
    if (state.motion && !motionStopped) stopMotion();
    big.setAttribute("aria-checked", String(!!state.big));
    panel.classList.toggle("ax-big", !!state.big);
    const corner = corners[state.corner] ? state.corner : "bottom-right";
    [fab, panel].forEach((el) => {
      el.classList.toggle("ax-left", corner.endsWith("left"));
      el.classList.toggle("ax-top", corner.startsWith("top"));
    });
    panel.querySelectorAll("[data-corner]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.corner === corner)));
    fab.hidden = hidden;
    if (!state.tips) hideTip();
  }

  let motionStopped = false;
  function stopMotion() {
    motionStopped = true;
    try {
      if (window.ScrollTrigger) ScrollTrigger.getAll().forEach((t) => { if (t.animation) t.animation.progress(1); t.kill(); });
      if (window.gsap) gsap.globalTimeline.getChildren(true, true, false).forEach((t) => t.progress(1));
      if (window.mlbmLenis) { window.mlbmLenis.destroy(); window.mlbmLenis = null; }
      document.querySelectorAll("video[autoplay], video[data-autoplay]").forEach((v) => v.pause());
    } catch (e) {}
  }

  function open(show) {
    panel.hidden = !show;
    fab.setAttribute("aria-expanded", String(show));
    if (show) $(".ax-close").focus();
    else if (!fab.hidden) fab.focus();
  }

  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button, a");
    if (!b) return;
    if (b.matches("a")) return open(false);
    if (b.dataset.tool) {
      const [key, label, , levels] = tools.find((t) => t[0] === b.dataset.tool);
      const value = ((Number(state[key]) || 0) + 1) % ((levels ? levels.length : 1) + 1);
      state[key] = value;
      live.textContent = `${label}: ${value ? (levels ? levels[value - 1] : "on") : "off"}`;
    } else if (b === big) state.big = !state.big;
    else if (b.dataset.corner) state.corner = b.dataset.corner;
    else if (b.matches(".ax-reset")) {
      state = {};
      setHidden(false);
      live.textContent = "All accessibility settings reset";
    } else if (b.matches(".ax-hide")) {
      setHidden(true);
      open(false);
    } else if (b.matches(".ax-close")) return open(false);
    else if (b.hasAttribute("aria-controls")) {
      const show = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(show));
      document.getElementById(b.getAttribute("aria-controls")).hidden = !show;
      return;
    }
    save();
    apply();
  });

  function setHidden(value) {
    hidden = value;
    try {
      sessionStorage.setItem(KEY + "-hidden", value ? "1" : "0");
    } catch (e) {}
    fab.hidden = value;
  }

  fab.addEventListener("click", () => open(panel.hidden));
  document.addEventListener("keydown", (e) => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
      e.preventDefault();
      open(panel.hidden);
    } else if (e.key === "Escape") {
      hideTip();
      if (!panel.hidden) open(false);
    }
  });

  // Tooltips: describe links, buttons, fields and images on hover or keyboard focus.
  let described;
  function hideTip() {
    tip.hidden = true;
    if (described) described.removeAttribute("aria-describedby");
    described = null;
  }
  function showTip(e) {
    if (!state.tips || !(e.target instanceof Element)) return;
    const el = e.target.closest("a, button, input, select, textarea, img, summary");
    if (!el || el.type === "hidden") return hideTip();
    const text = (el.getAttribute("aria-label") || el.alt || el.title || el.labels?.[0]?.textContent || (el.matches("a, button, summary") ? el.textContent : "") || "")
      .replace(/\s+/g, " ")
      .trim();
    hideTip();
    if (!text) return;
    tip.textContent = text;
    tip.hidden = false;
    if (!el.hasAttribute("aria-describedby")) {
      el.setAttribute("aria-describedby", "ax-tip");
      described = el;
    }
    const r = el.getBoundingClientRect(),
      t = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(r.left, innerWidth - t.width - 8)) + "px";
    tip.style.top = (r.top > t.height + 12 ? r.top - t.height - 8 : Math.min(r.bottom + 8, innerHeight - t.height - 8)) + "px";
  }
  document.addEventListener("mouseover", showTip);
  document.addEventListener("focusin", showTip);
  addEventListener("scroll", hideTip, { passive: true });

  apply();
})();
