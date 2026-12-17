const $ = (selector) => document.querySelector(selector);
const scenes = [
  {
    id: "mixed-traffic", title: "Mixed traffic", ours: "0.541", baseline: "0.647",
    description: "Follow the vehicle through the intersection and look for the point where the planned and recorded paths realign.",
  },
  {
    id: "dense-left-turn", title: "Dense left turn", ours: "0.510", baseline: "0.524",
    description: "Cross traffic moves through the intersection during the turn. The roadside view and BEV show where the two planners’ paths diverge.",
  },
  {
    id: "pedestrian-left-turn", title: "Pedestrian-rich left turn", ours: "0.370", baseline: "0.406",
    description: "The vehicle approaches a crosswalk during a left turn. Follow the near-term paths in the vehicle view and their endpoints in BEV.",
  },
  {
    id: "dense-right-turn", title: "Dense right turn", ours: "0.353", baseline: "0.363",
    description: "Watch the projected paths as the vehicle enters the right-hand lane, then inspect how the planned endpoints line up.",
  },
];
const fps = 10;
const frames = 60;
const video = $("#video");
const stage = $("#stage");
const play = $("#play");
const seek = $("#seek");
const timestamp = $("#timestamp");
const status = $("#status");
const tabs = [...document.querySelectorAll(".scene-tabs button")];
const viewButtons = [...document.querySelectorAll("[data-view][aria-pressed]")];
const panel = $("#scene-panel");
let activeScene = 0;
let pendingFrame = null;

function showStatus(message = "") {
  status.textContent = message;
  status.hidden = !message;
}

function frameAt(time) {
  return Math.min(frames - 1, Math.floor(time * fps + 0.001));
}

function renderFrame(frame) {
  seek.value = String(frame);
  const seconds = (frame / fps).toFixed(1);
  timestamp.value = `${String(frame + 1).padStart(2, "0")} / ${frames} · ${seconds} s`;
  seek.setAttribute("aria-valuetext", `Frame ${frame + 1} of ${frames}, ${seconds} seconds`);
}

function setFrame(frame) {
  const target = Math.max(0, Math.min(frames - 1, frame));
  video.pause();
  renderFrame(target);
  if (video.readyState > 0) {
    video.currentTime = (target + 0.35) / fps;
  } else {
    pendingFrame = target;
  }
}

function setView(mode) {
  stage.dataset.view = mode;
  for (const button of viewButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.view === mode));
  }
}

async function start() {
  try {
    if (video.ended) video.currentTime = 0;
    await video.play();
  } catch (error) {
    if (error.name !== "AbortError") showStatus("Playback could not start. Try Play again or select another scene.");
  }
}

function selectScene(index) {
  if (index === activeScene) return;
  const wasPlaying = !video.paused;
  activeScene = index;
  pendingFrame = null;
  showStatus();
  const scene = scenes[index];
  for (const [i, tab] of tabs.entries()) {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
  }
  panel.setAttribute("aria-labelledby", tabs[index].id);
  video.pause();
  video.poster = `assets/posters/${scene.id}.webp`;
  video.querySelector("source").src = `assets/video/${scene.id}.mp4`;
  video.setAttribute("aria-label", `${scene.title} replay`);
  video.load();
  renderFrame(0);
  $("#scene-title").textContent = scene.title;
  $("#scene-description").textContent = scene.description;
  $("#ours").firstChild.textContent = `${scene.ours} `;
  $("#baseline").firstChild.textContent = `${scene.baseline} `;
  if (wasPlaying) void start();
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => selectScene(index));
  tab.addEventListener("keydown", (event) => {
    const keys = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectScene(next);
    tabs[next].focus();
  });
}
for (const button of viewButtons) {
  button.addEventListener("click", () => setView(button.dataset.view));
}
play.addEventListener("click", () => video.paused ? void start() : video.pause());
seek.addEventListener("input", () => setFrame(Number(seek.value)));
$("#prev").addEventListener("click", () => setFrame(Number(seek.value) - 1));
$("#next").addEventListener("click", () => setFrame(Number(seek.value) + 1));
$("#loop").addEventListener("change", (event) => { video.loop = event.currentTarget.checked; });
video.addEventListener("error", () => showStatus("This clip could not be loaded."));
video.addEventListener("loadedmetadata", () => {
  if (pendingFrame !== null) {
    const frame = pendingFrame;
    pendingFrame = null;
    setFrame(frame);
  }
});
video.addEventListener("timeupdate", () => renderFrame(frameAt(video.currentTime)));
video.addEventListener("seeked", () => renderFrame(frameAt(video.currentTime)));
video.addEventListener("play", () => {
  play.textContent = "Pause";
  showStatus();
});
for (const event of ["pause", "ended", "emptied"]) {
  video.addEventListener(event, () => { play.textContent = "Play"; });
}
if ("requestVideoFrameCallback" in video) {
  const onFrame = (_, metadata) => {
    if (!video.seeking) renderFrame(frameAt(metadata.mediaTime));
    video.requestVideoFrameCallback(onFrame);
  };
  video.requestVideoFrameCallback(onFrame);
}

$("#fullscreen").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    setView("all");
    if (document.fullscreenEnabled && stage.requestFullscreen) {
      await stage.requestFullscreen();
    } else if (video.webkitEnterFullscreen) {
      video.webkitEnterFullscreen();
    } else {
      showStatus("Fullscreen is unavailable in this browser.");
    }
  } catch {
    showStatus("Fullscreen is unavailable in this browser.");
  }
});

if (matchMedia("(max-width: 600px)").matches) setView("vehicle");
video.controls = false;
$(".viewer").dataset.enhanced = "true";
