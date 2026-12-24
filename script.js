const root = document.documentElement;
const themeBtn = document.getElementById("themeBtn");

/* Theme: follow the OS by default, remember the choice */
const saved = localStorage.getItem("theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
function setTheme(t) {
  root.dataset.theme = t;
  themeBtn.textContent = t === "dark" ? "Light" : "Dark";
}
setTheme(saved || (prefersDark ? "dark" : "light"));
themeBtn.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  localStorage.setItem("theme", next);
});

document.getElementById("year").textContent = new Date().getFullYear();

/* Rollback demo */
const stages = [...document.querySelectorAll("#pipe li")];
const logEl = document.getElementById("pipeLog");
const btnGood = document.getElementById("runGood");
const btnBad = document.getElementById("runBad");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const done = [
  "Commit pushed to main (v1.4.2)",
  "Build and unit tests passed",
  "SonarQube quality gate passed",
  "Image pushed to the registry",
  "Deployed to EKS (dev, UAT, prod)",
  "Health check passed",
];
let running = false;

function log(text) {
  logEl.textContent += "\n" + text;
  logEl.scrollTop = logEl.scrollHeight;
}

async function run(broken) {
  if (running) return;
  running = true;
  btnGood.disabled = btnBad.disabled = true;
  stages.forEach((s) => (s.className = ""));
  logEl.textContent = "Release v1.4.2 started.";

  for (let i = 0; i < stages.length; i++) {
    stages[i].className = "run";
    await sleep(750);
    if (broken && i === stages.length - 1) {
      stages[i].className = "fail";
      log("Health check failed. New pods are not ready.");
      await sleep(800);
      log("Rolling back to the last stable version (v1.4.1).");
      stages[4].className = "rolled";
      await sleep(900);
      log("Rollback finished. Production is running v1.4.1 again.");
    } else {
      stages[i].className = "ok";
      log(done[i]);
    }
  }
  if (!broken) log("Release v1.4.2 is live.");
  running = false;
  btnGood.disabled = btnBad.disabled = false;
}
btnGood.addEventListener("click", () => run(false));
btnBad.addEventListener("click", () => run(true));
