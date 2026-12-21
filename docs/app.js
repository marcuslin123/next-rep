"use strict";
const $ = (id) => document.getElementById(id);
const demo = document.documentElement.dataset.mode === "demo";
const paths = {
  mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v5M9 22h6",
  chat: "M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9l-6 4V5a1 1 0 0 1 1-1M7 9h10M7 13h6",
  pen: "M5 14 16 3a2 2 0 0 1 4 4L9 18l-5 1zM14 5l4 4M13 20h8",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1",
  moon: "M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  upload: "M12 16V3m-6 6 6-6 6 6M4 15v5h16v-5",
  check: "M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9M8 12l3 3 5-6",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  play: "M7 4l13 8-13 8Z",
  pause: "M8 5v14m8-14v14",
  spark: "M10 3q0 9 8 10-8 1-8 9-1-8-9-9 8-1 9-10M19 2v6m-3-3h6",
};
function icon(key) {
  return (
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[key] +
    '"/></svg>'
  );
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
let sampleActive = false;
function theme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("theme").innerHTML = icon("sun") + icon("moon");
  $("theme").ariaLabel = dark ? "Switch to light mode" : "Switch to dark mode";
}
theme(false);
$("theme").onclick = () =>
  theme(!document.documentElement.classList.contains("dark"));
// Generate the abstract backgrounds locally without a graphics dependency.
function paintArtwork() {
  let seed = 31415;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const orb = $("orb").getContext("2d");
  const pixels = orb.createImageData(600, 600);
  for (let i = 0; i < 360000; i++) {
    const x = ((i % 600) - 300) / 250,
      y = (Math.floor(i / 600) - 300) / 250;
    const r = Math.hypot(x, y);
    const glow = Math.exp(-3.4 * ((x - 0.06) ** 2 + (y + 0.04) ** 2));
    const noise = (random() + random() - 1) * 32;
    const a = Math.min(
      1,
      Math.max(0, (1.01 - r) * 95) +
        0.34 * Math.exp(-((r - 1) ** 2) / 0.014) * random(),
    );
    const edge = Math.min(1, r ** 3);
    pixels.data.set(
      [
        69 + 181 * glow - 22 * edge + noise,
        64 + 171 * glow - 18 * edge + noise,
        196 + 38 * glow - 45 * edge + noise,
        a * 255,
      ],
      i * 4,
    );
  }
  orb.putImageData(pixels, 0, 0);
  // Give the transcript and reminders a wave, using the same tiles and palette as the notes.
  for (const tile of document.querySelectorAll(".mosaic")) {
    const grid = tile.getContext("2d");
    const wave = tile.id !== "mosaic";
    for (let y = 0; y < tile.height; y++) {
      for (let x = 0; x < tile.width; x++) {
        const u = x / (tile.width - 1),
          v = y / (tile.height - 1);
        const ridge = 0.26 + 0.115 * Math.sin(u * 4.7 + 0.65);
        const t = wave
          ? 0.97 * Math.exp(-(((v - ridge) / 0.135) ** 2)) +
            0.27 * (1 - u) -
            0.11
          : 0.36 * u + 0.88 * v - 0.24;
        const c = Math.min(1, Math.max(0, t + random() * 0.14)) ** 1.9;
        grid.fillStyle =
          "rgb(" + [246 - 222 * c, 242 - 185 * c, 231 - 38 * c].join(",") + ")";
        grid.fillRect(x, y, 1, 1);
      }
    }
  }
}
paintArtwork();
const key = "nextrep.v1";
document
  .querySelectorAll("textarea")
  .forEach((el) => (el.autocomplete = "off"));
let memory = {},
  pcm = null,
  peaks = [],
  busy = false,
  generation = 0;
if (!demo)
  try {
    memory = JSON.parse(localStorage.getItem(key)) || {};
  } catch {}
const audio = document.querySelector("audio"),
  canvas = document.querySelector(".wave canvas"),
  dialog = document.querySelector("dialog");
const time = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
if (!demo) $("mode").remove();
$("memory").setAttribute("aria-label", "Coaching memory");
$("memoryHint").textContent = demo
  ? "Changes reset when you reload the demo."
  : "This summary informs future reviews. Leave out names and customer details.";
$("remove").hidden = $("type").disabled = demo;
function showMemory() {
  document.querySelector("aside").classList.toggle("has", !!memory.repeat);
  $("lastKeep").textContent =
    memory.repeat ||
    "After your first review, your strongest habit will appear here.";
  $("lastTry").textContent =
    memory.test || "Choose one change to try when you pick up the phone again.";
}
function persist(value) {
  if (!demo) {
    if (Object.keys(value).length)
      localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  }
  memory = value;
  showMemory();
}
$("memory").onclick = () => {
  $("ms").value = memory.strengths || "";
  $("mg").value = memory.growth || "";
  $("memError").textContent = "";
  dialog.showModal();
};
function update(value) {
  try {
    persist(value);
    dialog.close();
  } catch {
    $("memError").textContent = "Browser storage is unavailable.";
  }
}
$("update").onclick = () =>
  update({
    ...memory,
    strengths: $("ms").value.trim(),
    growth: $("mg").value.trim(),
  });
$("clear").onclick = () => {
  if (confirm("Clear saved reminders and coaching memory?")) update({});
};
showMemory();

function draw() {
  const w = canvas.clientWidth;
  if (!w || !peaks.length) return;
  canvas.width = w * 2;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  const bars = Math.max(1, Math.floor(w / 4));
  const progress = audio.currentTime / audio.duration || 0;
  for (let i = 0; i < bars; i++) {
    const t = i / bars;
    const h = 3 + 67 * peaks[Math.floor(t * peaks.length)];
    const buyer =
      sampleActive &&
      example.turns.findLastIndex((turn) => turn.start <= t * audio.duration) %
        2 ===
        1;
    ctx.fillStyle = buyer ? "#939abe" : "#4863dd";
    ctx.globalAlpha = t < progress ? 0.42 : 1;
    ctx.beginPath();
    ctx.roundRect(i * 4, 36 - h / 2, 2.6, h, 1.3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#121635";
  ctx.fillRect(progress * (w - 2), 0, 2, 72);
}
new ResizeObserver(draw).observe(canvas);
function playIcon() {
  $("record").classList.toggle("playing", !audio.paused);
  $("play").innerHTML = icon(audio.paused ? "play" : "pause");
  $("play").ariaLabel = audio.paused ? "Play" : "Pause";
}
audio.onpause = audio.onplay = playIcon;
audio.ontimeupdate = () => {
  if (sampleActive) {
    const active = example.turns.findLastIndex(
      (t) => audio.currentTime >= t.start,
    );
    const list = $("turns");
    Array.from(list.children).forEach((el, i) => {
      if (
        i === active &&
        el.getAttribute("aria-current") !== "true" &&
        list.scrollHeight > list.clientHeight
      ) {
        list.scrollTop = el.offsetTop - list.firstElementChild.offsetTop;
      }
      el.setAttribute("aria-current", String(i === active));
    });
  }
  $("current").textContent = time(audio.currentTime);
  document.querySelector(".wave input").value = audio.currentTime;
  draw();
};
function play() {
  audio
    .play()
    .catch(
      () =>
        ($("warning").textContent = "Playback unavailable. Try a WAV file."),
    );
}
$("play").onclick = () => (audio.paused ? play() : audio.pause());
$("speed").onclick = () => {
  audio.playbackRate =
    { 1: 1.25, 1.25: 1.5, 1.5: 2, 2: 0.75, 0.75: 1 }[audio.playbackRate] || 1;
  $("speed").textContent = audio.playbackRate + "×";
};
document.querySelector(".wave input").oninput = (e) =>
  (audio.currentTime = +e.target.value);
$("prev").onclick = () =>
  (audio.currentTime = Math.max(0, audio.currentTime - 5));
$("next").onclick = () =>
  (audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5));
audio.onloadedmetadata = draw;
function release() {
  sampleActive = false;
  $("conversation").hidden = $("speakers").hidden = true;
  generation++;
  audio.pause();
  if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");
  audio.load();
  pcm = null;
  peaks = [];
  $("file").value = "";
  $("record").prepend($("type"));
  $("turns").scrollTop = 0;
  $("player").hidden = true;
  $("upload").hidden = demo;
  $("speed").textContent = "1×";
  $("warning").textContent = "";
}
$("remove").onclick = release;
async function load(file) {
  if (busy) return;
  release();
  const token = generation;
  $("warning").textContent = "Preparing audio…";
  try {
    const blob = file || (await (await fetch("sample.wav")).blob());
    if (blob.size > 120000000) throw Error("Choose a file under 120 MB.");
    const ctx = new OfflineAudioContext(1, 1, 16000);
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    if (token !== generation) return;
    if (buf.duration > 1800)
      throw Error("Choose a recording up to 30 minutes long.");
    pcm = new Int16Array(buf.length);
    const channels = Array.from({ length: buf.numberOfChannels }, (_, i) =>
      buf.getChannelData(i),
    );
    for (let i = 0; i < pcm.length; i++) {
      let v = 0;
      for (const ch of channels) v += ch[i];
      pcm[i] = Math.max(-32768, Math.min(32767, (v * 32767) / channels.length));
    }
    for (
      let i = 0, step = Math.ceil(pcm.length / 600);
      i < pcm.length;
      i += step
    ) {
      let v = 0;
      for (let j = i; j < Math.min(i + step, pcm.length); j++)
        v = Math.max(v, Math.abs(pcm[j]));
      peaks.push(Math.sqrt(v / 32768));
    }
    sampleActive = !file;
    $("conversation").hidden = $("speakers").hidden = !sampleActive;
    audio.src = URL.createObjectURL(blob);
    playIcon();
    $("filename").textContent = file ? file.name : "Expense management";
    $("duration").textContent = time(buf.duration);
    document.querySelector(".wave input").max = buf.duration;
    $("upload").hidden = true;
    document.querySelector("#player .row").append($("type"));
    $("player").hidden = false;
    $("warning").textContent = "";
    draw();
  } catch (err) {
    if (token === generation)
      $("warning").textContent = err.message.startsWith("Choose")
        ? err.message
        : "Could not read this audio. Try a WAV, MP3 or M4A file.";
  }
}
$("drop").onclick = () => $("file").click();
$("file").onchange = (e) => {
  if (e.target.files.length) load(e.target.files[0]);
};
$("drop").ondragover = (e) => {
  e.preventDefault();
  $("drop").classList.add("over");
};
$("drop").ondragleave = () => $("drop").classList.remove("over");
$("drop").ondrop = (e) => {
  e.preventDefault();
  $("drop").classList.remove("over");
  if (e.dataTransfer.files.length) load(e.dataTransfer.files[0]);
};
$("sample").onclick = () => load();

const example = {
  keepLine: 0,
  tryLine: 2,
  keep: "You asked how their team works today. That gave Chris room to describe the current process in their own words.",
  change:
    "You moved from hearing about a competitor straight into a list of features. Find out where the existing tool falls short first.",
  instead:
    "What works well with your current setup, and what would you change?",
  repeat: "Open with a question about how the team works today.",
  test: "When they mention a competitor, ask what they would change before pitching.",
  turns: [
    {
      start: 0.0,
      text: "Hey Chris, it's Morgan. Quick question for you. How's your team handling expense reports these days?",
      quiet: 1.23,
    },
    {
      start: 7.246,
      text: "Oh, uh, we actually already use a competitor. We've been with them for a couple of years now.",
    },
    {
      start: 13.172,
      text: "Gotcha. Well, our platform automates those reports, and you can see what everyone's spending in real time. Could I show you a quick demo?",
    },
    {
      start: 21.674,
      text: "You know, I'm just about to jump into a meeting. Could you send me an email instead?",
    },
  ],
};
example.turns.forEach((t, i) => {
  const b = node($("turns"), "button", "", "turn");
  b.setAttribute("aria-current", String(i === 0));
  const name = i % 2 ? "Chris · Prospect" : "Morgan · Rep";

  const text = node(b, "span", "", "speech");
  node(text, "strong", name);
  node(text, "time", time(t.start));
  node(text, "span", t.text);
  b.onclick = () => {
    audio.currentTime = t.start;
    play();
  };
});
function node(parent, tag, text, cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
}
function momentButton(el, t, quote) {
  const b = node(el, "button", "", "link");
  node(b, "time", "▶ " + time(t.start));
  node(b, "span", quote ? t.text : "Replay");
  b.onclick = () => {
    audio.currentTime = t.start;
    play();
  };
}
function feedback(data) {
  const root = $("feedback");
  root.replaceChildren();
  root.hidden = false;
  for (const good of [true, false]) {
    const section = node(root, "div", "", "card " + (good ? "keep" : "change"));
    const title = node(section, "h2", "");
    title.innerHTML =
      icon(good ? "check" : "arrow") + (good ? "Keep doing" : "Try next");
    node(section, "p", good ? data.keep : data.change);
    const t = data.turns[good ? data.keepLine : data.tryLine],
      quote = node(section, "blockquote", "");
    momentButton(quote, t, false);
    node(quote, "div", "“" + t.text + "”");
    const delivery = [];
    if (t.pace) delivery.push("About " + t.pace + " words/min");
    if (t.contour) delivery.push("pitch " + t.contour);
    if (t.quiet >= 0.5) delivery.push(t.quiet + "s of quiet");
    if (delivery.length) node(section, "small", delivery.join(" · "));
    if (good && t.quiet >= 1 && t.text.includes("?"))
      node(
        section,
        "p",
        "Listen for the pause around your question. Leave that space for the prospect to think.",
      );
    if (t.pace > 185)
      node(
        section,
        "p",
        "Replay this faster stretch. Try a beat of silence after the question.",
      );
    if (!good) {
      node(section, "h3", "Try saying");
      node(section, "p", "“" + data.instead + "”");
    }
  }
  if ($("good").value.trim() || $("better").value.trim()) {
    const reflect = node(root, "div", "", "card");
    node(reflect, "h2", "Your first impression");
    for (const [field, title] of [
      ["good", "What went well"],
      ["better", "What to change"],
    ]) {
      const note = $(field).value.trim();
      if (note) {
        node(reflect, "h3", title);
        node(reflect, "p", note);
      }
    }
  }
  const c = node(root, "div", "", "card"),
    d = node(c, "details", "");
  node(d, "summary", "Review transcript");
  node(
    d,
    "small",
    "Speech and pitch estimates can be wrong, especially when voices overlap. Check the speaker on replay.",
  );
  data.turns.forEach((t) => momentButton(d, t, true));
}
function roll(previous = "", next = "") {
  const lines = [
    ...new Set([next.trim(), ...previous.split("\n")].filter(Boolean)),
  ];
  return lines.slice(0, 3).join("\n").slice(0, 600);
}
function edit(data) {
  audio.pause();
  $("conversation").hidden = true;
  $("reflection").hidden = true;
  $("save").hidden = false;
  $("memory").disabled = $("remove").disabled = $("type").disabled = true;
  $("upload").hidden = true;
  $("record").hidden = !pcm;
  $("heading").innerHTML = data
    ? "Your <span>feedback.</span>"
    : "Your <span>takeaways.</span>";
  $("intro").textContent = data
    ? demo
      ? "Prepared example for this fictional call."
      : "Replay each moment to check the advice."
    : "Choose one thing to keep and one change to test.";
  if (data) feedback(data);
  $("repeat").value = (data?.repeat || $("good").value).slice(0, 220);
  $("test").value = (data?.test || $("better").value).slice(0, 220);
  for (const [field, source] of [
    ["strengths", "repeat"],
    ["growth", "test"],
  ]) {
    const sync = () => ($(field).value = roll(memory[field], $(source).value));
    sync();
    $(source).oninput = sync;
    $(field).oninput = () => ($(source).oninput = null);
  }
  window.scrollTo(0, 0);
}
function review() {
  $("memory").disabled = $("remove").disabled = false;
  $("type").disabled = demo;
  $("conversation").hidden = !sampleActive;
  $("heading").innerHTML = demo
    ? "Make your next call<br><span>better than the last.</span>"
    : "Review <span>your call.</span>";
  $("intro").textContent = demo
    ? "Listen to a sample call, jot down your thoughts, then compare them with the coach’s feedback."
    : "Listen back and choose one thing to repeat and one to change.";
  $("save").hidden = $("feedback").hidden = true;
  $("record").hidden = $("reflection").hidden = false;
  $("upload").hidden = demo || !!pcm;
  $("feedback").replaceChildren();
  $("saveError").textContent = "";
  window.scrollTo(0, 0);
}
$("back").onclick = review;
$("manual").onclick = () => {
  generation++;
  $("warning").textContent = "";
  edit(null);
};
$("finish").onclick = () => {
  const value = Object.fromEntries(
    ["repeat", "test", "strengths", "growth"].map((k) => [
      k,
      $(k).value.trim(),
    ]),
  );
  if (!value.repeat || !value.test) {
    $("saveError").textContent = "Add both reminders to finish.";
    return;
  }
  try {
    persist(value);
  } catch {
    $("saveError").textContent =
      "Could not save. Allow browser storage and try again.";
    return;
  }
  release();
  document.querySelectorAll("textarea").forEach((el) => (el.value = ""));
  document
    .querySelectorAll("details")
    .forEach((d) => (d.open = !!d.closest("#save")));
  review();
  $("notice").textContent = demo
    ? "Demo complete. Your reminders will reset on reload."
    : "Review saved. Your two reminders are ready for the next call.";
  $("notice").hidden = false;
  if (demo) load();
};
$("analyze").onclick = async () => {
  if (!pcm) {
    $("warning").textContent =
      "Choose a recording or try the sample call first.";
    $("record").scrollIntoView();
    return;
  }
  if (demo) {
    edit(example);
    return;
  }
  busy = true;
  audio.pause();
  $("notice").hidden = true;
  const button = $("analyze"),
    label = button.innerHTML;
  const controls = document.querySelectorAll(
    "#reflection button,#reflection textarea,#type,#remove,#memory",
  );
  controls.forEach((e) => (e.disabled = true));
  button.textContent = "Analyzing locally…";
  let data;
  try {
    const meta = { ...memory };
    for (const id of ["good", "better", "context", "type"])
      meta[id] = $(id).value;
    const bytes = new TextEncoder().encode(JSON.stringify(meta));
    const resp = await fetch("/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: new Blob([new Uint32Array([bytes.length]), bytes, pcm]),
    });
    data = await resp.json();
    if (!resp.ok) throw Error(data.error || "Local analysis failed.");
  } catch (e) {
    data = null;
    $("warning").textContent =
      e.message + " You can still use your own takeaways.";
    $("record").scrollIntoView();
  } finally {
    busy = false;
    controls.forEach((e) => (e.disabled = false));
    button.innerHTML = label;
  }
  if (data) {
    $("warning").textContent = "";
    edit(data);
  }
};
review();
if (demo) load();
