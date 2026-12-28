/* Always light theme. Clear any dark choice saved by the old toggle. */
document.documentElement.dataset.theme = "light";
localStorage.removeItem("theme");

document.getElementById("year").textContent = new Date().getFullYear();

/* Phone menu: the ☰ button opens and closes the nav; picking a link closes it. */
(function phoneMenu() {
  const btn = document.getElementById("menuBtn");
  const nav = document.getElementById("siteNav");
  if (!btn || !nav) return;
  const setOpen = (open) => {
    nav.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  btn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
})();

/* Name typing animation in the header. Skipped for people who prefer reduced motion. */
(function typeName() {
  const el = document.getElementById("typeName");
  if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const text = el.textContent;
  const mark = el.closest(".mark");
  let i = 0;
  const start = () => {
    mark.style.minWidth = mark.offsetWidth + "px"; // reserve space so the menu doesn't shift
    el.textContent = "";
    el.classList.add("typing");
    mark.classList.add("is-typing");
    setTimeout(tick, 300);
  };
  const tick = () => {
    el.textContent = text.slice(0, ++i);
    if (i < text.length) {
      setTimeout(tick, text[i - 1] === " " ? 160 : 85);
    } else {
      mark.classList.remove("is-typing");          // show the orange dot
      setTimeout(() => el.classList.remove("typing"), 1600); // caret blinks a little, then goes
    }
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
})();

/* Public counts from GoatCounter. Each pill stays hidden if its request fails. */
function showCount(path, pillId, numberId) {
  const show = (n) => {
    document.getElementById(numberId).textContent = n;
    document.getElementById(pillId).hidden = false;
  };
  fetch("https://chaithanya33.goatcounter.com/counter/" + encodeURIComponent(path) + ".json")
    .then((r) => {
      if (r.status === 404) return { count: "0" }; // nothing recorded yet
      return r.ok ? r.json() : Promise.reject(r.status);
    })
    .then((d) => show(d.count))
    .catch(() => {});
}
showCount("TOTAL", "visits", "visitCount");             // all page views on the site
showCount("resume-download", "downloads", "downloadCount"); // clicks on either resume button

/* Rollback demo with a timeout on every stage */
const TIMEOUT = 5; // seconds allowed per stage
const NEW_VERSION = "v1.4.2";
const OLD_VERSION = "v1.4.1";

const stages = [...document.querySelectorAll("#pipe li")];
const logEl = document.getElementById("pipeLog");
const btnGood = document.getElementById("runGood");
const btnBad = document.getElementById("runBad");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// How long each stage takes in seconds (always under the timeout for a good release)
const duration = [1, 2, 2, 1, 2, 2];
const done = [
  `Commit pushed to main (${NEW_VERSION})`,
  "Build and unit tests passed",
  "SonarQube quality gate passed",
  "Image pushed to the registry",
  "Deployed to EKS (dev, UAT)",
  "Health check passed. All pods are ready",
];

// Add a timer badge under every stage
const timers = stages.map((li) => {
  const t = document.createElement("small");
  t.className = "timer";
  t.textContent = `timeout ${TIMEOUT}s`;
  li.appendChild(t);
  return t;
});

let running = false;

function stamp() {
  return new Date().toLocaleTimeString([], { hour12: false });
}
function log(text) {
  logEl.textContent += `\n[${stamp()}] ${text}`;
  logEl.scrollTop = logEl.scrollHeight;
}
function reset() {
  stages.forEach((s, i) => {
    s.className = "";
    timers[i].textContent = `timeout ${TIMEOUT}s`;
  });
}

// Runs one stage. Returns true if it finished before the timeout.
async function runStage(i, seconds, waitingMsg) {
  stages[i].className = "run";
  for (let s = 1; s <= TIMEOUT; s++) {
    await sleep(1000);
    timers[i].textContent = `${s}s / ${TIMEOUT}s`;
    if (s >= seconds) return true;
    if (waitingMsg) log(`${waitingMsg} (${s}s / ${TIMEOUT}s)`);
  }
  return false;
}

async function run(broken) {
  if (running) return;
  running = true;
  btnGood.disabled = btnBad.disabled = true;
  reset();
  logEl.textContent = `[${stamp()}] Release ${NEW_VERSION} started. Timeout per stage: ${TIMEOUT}s`;

  for (let i = 0; i < stages.length; i++) {
    const isHealth = i === stages.length - 1;

    if (broken && isHealth) {
      // Pods never become ready, so the health check runs out of time
      const ok = await runStage(i, Infinity, "Waiting for new pods to become ready...");
      if (!ok) {
        stages[i].className = "fail";
        timers[i].textContent = "timed out";
        log(`TIMEOUT: health check did not pass within ${TIMEOUT}s.`);
        log("Service is not stable.");
        await sleep(900);
        log(`Rolling back to previous version (${OLD_VERSION})...`);
        stages[4].className = "rolled";
        timers[4].textContent = `back to ${OLD_VERSION}`;
        await sleep(1500);
        log(`Rollback finished. Service is running ${OLD_VERSION} and is healthy.`);
      }
    } else {
      await runStage(i, duration[i]);
      stages[i].className = "ok";
      timers[i].textContent = `done in ${duration[i]}s`;
      log(done[i]);
    }
  }

  if (!broken) log(`Release ${NEW_VERSION} is live.`);
  running = false;
  btnGood.disabled = btnBad.disabled = false;
}
btnGood.addEventListener("click", () => run(false));
btnBad.addEventListener("click", () => run(true));

/* DevOps loop: a dot travels the loop and lights up each stage it passes */
(function () {
  const path = document.getElementById("loopPath");
  const dot = document.getElementById("loopDot");
  const now = document.getElementById("loopNow");
  if (!path || !dot) return;

  const pills = [...document.querySelectorAll(".diagram .pill")].map((g) => {
    const r = g.querySelector("rect");
    return {
      g,
      name: g.querySelector("text").textContent,
      color: getComputedStyle(g).getPropertyValue("--c").trim(),
      x: +r.getAttribute("x") + +r.getAttribute("width") / 2,
      y: +r.getAttribute("y") + +r.getAttribute("height") / 2,
    };
  });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) { dot.style.display = "none"; return; }

  const length = path.getTotalLength();
  const LOOP_MS = 12000; // one full lap
  let active = null;
  let startTime = null;

  function frame(t) {
    if (startTime === null) startTime = t;
    const progress = ((t - startTime) % LOOP_MS) / LOOP_MS;
    const pt = path.getPointAtLength(progress * length);
    dot.setAttribute("cx", pt.x);
    dot.setAttribute("cy", pt.y);

    // highlight the nearest stage when the dot is close to it
    let best = null, bestDist = Infinity;
    for (const p of pills) {
      const d = Math.hypot(p.x - pt.x, p.y - pt.y);
      if (d < bestDist) { bestDist = d; best = p; }
    }
    if (best && bestDist < 40 && best !== active) {
      if (active) active.g.classList.remove("active");
      best.g.classList.add("active");
      active = best;
      now.textContent = "now: " + best.name;
      now.style.setProperty("--now", best.color);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
