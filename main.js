"use strict";

const q = selector => document.querySelector(selector);
const page = q(".fn");
const video = q("video");
const frame = q(".frame");
const dialog = q("dialog");
const language = q(".lang");
const textNodes = document.querySelectorAll("[data-en]");
const metadata = JSON.parse(q("#page-copy").textContent);
const siteRoot = q('link[hreflang="x-default"]').href;
function useEnglish() {
  const path = location.pathname;
  if (path.endsWith("/en.html")) return true;
  if (path.endsWith("/zh.html")) return false;
  const preferred = new URLSearchParams(location.search).get("lang");
  return preferred === "en" || (!preferred && /^en/i.test(navigator.language));
}
let en = useEnglish();
let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
let position = playing ? 0 : 6.6;
let resumeAfterDialog = false;
for (const node of textNodes) node.dataset.zh ??= node.textContent;

function refreshControls() {
  const big = page.classList.contains("enlarged");
  const paused = video.paused;
  q(".toggle path").setAttribute("d", paused ? "M4 2 16 9 4 16Z" : "M4 2H7.4V16H4ZM10.6 2H14V16H10.6Z");
  frame.classList.toggle("paused", paused && (!playing || video.readyState > 0));
  labelButton(q(".toggle"), paused ? (en ? "Play" : "播放") : (en ? "Pause" : "暂停"));
  labelButton(q(".expand"), big ? (en ? "Shrink" : "缩小") : (en ? "Expand" : "放大"));
  q(".expand path").setAttribute("d", big ? "M7 2V7H2M11 2V7H16M2 11H7V16M11 16V11H16" : "M2 7V2H7M11 2H16V7M16 11V16H11M7 16H2V11");
}

function labelButton(button, label) {
  button.setAttribute("aria-label", label);
  button.title = label;
}

let hideTouchControls;
frame.addEventListener("pointerdown", event => {
  if (event.pointerType !== "touch") return;
  frame.classList.add("touched");
  clearTimeout(hideTouchControls);
  hideTouchControls = setTimeout(() => frame.classList.remove("touched"), 2800);
});

function play() {
  video.play().catch(error => {
    if (error.name !== "AbortError") playing = false;
    refreshControls();
  });
}

function loadLanguage() {
  const code = en ? "en" : "zh";
  const locale = en ? "en-US" : "zh-CN";
  document.documentElement.lang = en ? "en" : "zh-CN";
  const copy = metadata[code];
  const path = location.pathname.split("/").pop();
  const url = siteRoot + (["zh.html", "en.html"].includes(path) ? path : "");
  document.title = copy.title;
  q('meta[name="description"]').content = copy.description;
  q('link[rel="canonical"]').href = url;
  q('meta[property="og:url"]').content = url;
  q('meta[property="og:title"]').content = copy.title;
  q('meta[property="og:description"]').content = copy.description;
  q('meta[property="og:locale"]').content = en ? "en_US" : "zh_CN";
  q('meta[property="og:image"]').content = siteRoot + "assets/poster-" + code + ".webp";
  q('meta[property="og:image:alt"]').content = copy.imageAlt;
  language.lang = en ? "zh-CN" : "en";
  language.hreflang = en ? "zh-Hans" : "en";
  language.href = en ? "zh.html" : "en.html";
  q('[data-info="privacy"]').href = "privacy.html#" + code;
  for (const node of textNodes) node.textContent = node.dataset[code];
  for (const link of document.querySelectorAll(".cta a")) link.search = "?hl=" + locale;
  q(".close").setAttribute("aria-label", en ? "Close" : "关闭");
  video.setAttribute("aria-label", en ? "Taking notes across tabs in Chrome" : "在 Chrome 中跨网页记录便签");
  if (video.readyState) position = video.currentTime;
  video.muted = true;
  video.preload = "auto";
  video.poster = "assets/poster-" + code + ".webp";
  q(".message").hidden = true;
  q(".controls").hidden = false;
  video.src = "assets/demo-" + code + ".mp4";
  refreshControls();
}

video.onloadedmetadata = () => {
  video.currentTime = Math.min(position, video.duration);
  if (playing && !dialog.open) play();
};
video.onplay = video.onpause = refreshControls;
video.onerror = () => {
  q(".message").hidden = false;
  q(".controls").hidden = true;
};
q(".toggle").onclick = video.onclick = () => {
  playing = video.paused;
  if (playing) play();
  else video.pause();
};
function ordinaryClick(event) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
language.onclick = event => {
  if (!ordinaryClick(event)) return;
  if (location.protocol !== "file:") history.pushState(null, "", language.href);
  event.preventDefault();
  en = !en;
  loadLanguage();
};
window.addEventListener("popstate", () => {
  if (dialog.open) dialog.close();
  en = useEnglish();
  loadLanguage();
});
function expand() {
  page.classList.toggle("enlarged");
  refreshControls();
  q(".expand").scrollIntoView({block: "nearest"});
}
q(".expand").onclick = expand;
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !dialog.open && page.classList.contains("enlarged")) expand();
});

for (const link of document.querySelectorAll("[data-info]")) {
  link.onclick = event => {
    if (link.tagName === "A" && !ordinaryClick(event)) return;
    event.preventDefault();
    resumeAfterDialog = playing;
    video.pause();
    const template = document.getElementById(link.dataset.info + (en ? "-en" : "-zh"));
    q("#heading").textContent = link.textContent;
    const content = q(".dialog-content");
    content.replaceChildren(template.content.cloneNode(true));
    dialog.showModal();
    content.scrollTop = 0;
  };
}
dialog.onclick = event => {
  if (event.target === dialog || event.target === q(".close")) dialog.close();
};
dialog.onclose = () => {
  if (resumeAfterDialog) play();
};
loadLanguage();
