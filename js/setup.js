// The setup page: turns the form into an overlay URL and previews voices.
import { cleanChannel, DEFAULTS, parseSettings, toQuery } from "./settings.js";
import { Speaker } from "./speaker.js";
import { loadVoice, voiceFor } from "./voice.js";
import { VOICES } from "./voices.js";

const $ = (id) => document.getElementById(id);
const FIELDS = ["channel", "voice", "volume", "who", "command", "maxLength", "cooldown", "block", "ignore", "names", "emotes"];
const SAVED = "twitch-chat-tts";

const GROUPS = [
  ["American", (v) => v.group === "american"],
  ["British", (v) => v.group === "british"],
  ["Characters", (v) => v.group === "character"],
];
$("voice").append(new Option("Random: every chatter gets their own voice", "random"));
for (const [label, match] of GROUPS) {
  const group = document.createElement("optgroup");
  group.label = label;
  for (const v of VOICES.filter(match)) {
    group.append(new Option(v.gender ? `${v.name} (${v.gender})` : v.name, v.name));
  }
  $("voice").append(group);
}

function fill(settings) {
  for (const id of FIELDS) {
    if (typeof DEFAULTS[id] === "boolean") $(id).checked = settings[id];
    else $(id).value = settings[id];
  }
}

function readForm() {
  const settings = { ...DEFAULTS };
  for (const id of FIELDS) {
    const el = $(id);
    if (typeof DEFAULTS[id] === "boolean") settings[id] = el.checked;
    else if (typeof DEFAULTS[id] === "number") settings[id] = el.value === "" ? DEFAULTS[id] : Number(el.value);
    else settings[id] = el.value.trim();
  }
  settings.channel = cleanChannel(settings.channel);
  return settings;
}

function update() {
  const settings = readForm();
  const query = toQuery(settings);
  $("volume-value").value = `${settings.volume}%`;
  $("url").value = settings.channel ? new URL(`overlay.html?${query}`, location.href).href : "";
  $("url").placeholder = "Type your channel name in step 1 first";
  $("copy").disabled = !settings.channel;
  if (speaker) speaker.output.gain.value = settings.volume / 100;
  try { localStorage.setItem(SAVED, query); } catch { /* storage blocked: just don't remember */ }
}

let speaker;
let loading;
function getSpeaker() {
  loading ??= loadVoice({
    voice: $("voice").value,
    onProgress: ({ loaded, total, cached }) => {
      if (!cached && total > 1e6) say(`Downloading the voice… ${Math.round((loaded / total) * 100)}%`);
    },
  }).then((engine) => (speaker = new Speaker(engine, {
    volume: readForm().volume,
    onStart: ({ voice }) => say(`This is ${voice}.`),
    onError: (error) => say(`Couldn't play that voice: ${error.message}`, true),
  })));
  loading.catch(() => (loading = null)); // let the next click try again
  return loading;
}

function say(text, bad = false) {
  $("play-note").textContent = text;
  $("play-note").classList.toggle("bad", bad);
}

const SAMPLES = [
  "Sam says: that was such a clean play!",
  "Kim says: hey, how's the stream going tonight?",
  "Alex says: no way that just happened, clip it!",
];
let sample = 0;
$("play").addEventListener("click", async () => {
  $("play").disabled = true;
  say("Loading the voice…");
  try {
    const player = await getSpeaker();
    await player.context.resume();
    const text = SAMPLES[sample++ % SAMPLES.length];
    player.clear();
    player.add({ text, voice: voiceFor($("voice").value, `preview${sample}`) });
  } catch (error) {
    say(`Couldn't load the voice: ${error.message}`, true);
  }
  $("play").disabled = false;
});

$("copy").addEventListener("click", async () => {
  $("url").select();
  try {
    await navigator.clipboard.writeText($("url").value);
    $("copy").textContent = "Copied";
  } catch {
    $("copy").textContent = "Press Ctrl+C";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 2000);
});

let saved = "";
try { saved = localStorage.getItem(SAVED) ?? ""; } catch { /* storage blocked */ }
fill(parseSettings(saved));
document.addEventListener("input", update);
update();
