// The setup page: turns the form into an overlay URL and previews voices.
import { connectChat, HIGHLIGHT } from "./chat.js";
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

// The connected channel point reward, and the channel it belongs to.
let reward = { id: "", channel: "" };

function fill(settings) {
  reward = { id: settings.reward, channel: settings.channel };
  $("trigger").value = settings.reward ? "reward" : settings.command ? "command" : "all";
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
  const trigger = $("trigger").value;
  settings.command = trigger === "command" ? settings.command || "!tts" : "";
  // Rewards belong to one channel, so typing another name disconnects it.
  settings.reward = trigger === "reward" && reward.channel === settings.channel ? reward.id : "";
  return settings;
}

function update() {
  const settings = readForm();
  const trigger = $("trigger").value;
  $("command-panel").hidden = trigger !== "command";
  $("reward-panel").hidden = trigger !== "reward";
  if (stopListening && (trigger !== "reward" || listeningTo !== settings.channel)) stopListening();
  if (!stopListening) showReward(settings);
  const query = toQuery(settings);
  $("volume-value").value = `${settings.volume}%`;
  // Without its reward connected, the link would read all of chat.
  const ready = settings.channel && (trigger !== "reward" || settings.reward);
  $("url").value = ready ? new URL(`overlay.html?${query}`, location.href).href : "";
  $("url").placeholder = settings.channel ? "Connect your reward in step 3 first" : "Type your channel name in step 1 first";
  $("copy").disabled = !ready;
  if (speaker) speaker.output.gain.value = settings.volume / 100;
  try { localStorage.setItem(SAVED, query); } catch { /* storage blocked: just don't remember */ }
}

function rewardNote(text, good = false) {
  $("reward-note").textContent = text;
  $("reward-note").classList.toggle("good", good);
}

function showReward(settings) {
  $("reward-connect").disabled = !settings.channel;
  $("reward-connect").textContent = settings.reward ? "Connect a different one" : "Connect reward";
  if (settings.reward === HIGHLIGHT) rewardNote("Connected to Highlight My Message", true);
  else if (settings.reward) rewardNote(rewardLabel || "Connected to your reward", true);
  else rewardNote(settings.channel ? "" : "Type your channel name in step 1 first");
}

// Watches chat for the next redemption to learn which reward to use, so no Twitch login is needed.
// Only the streamer's own redemption counts: in a live chat, a viewer could redeem something else.
let stopListening = null;
let listeningTo = "";
let rewardLabel = "";
$("reward-connect").addEventListener("click", () => {
  if (stopListening) {
    stopListening();
    return update();
  }
  const channel = readForm().channel;
  listeningTo = channel;
  $("reward-connect").textContent = "Cancel";
  rewardNote("Joining your chat…");
  const disconnect = connectChat(channel, {
    status(text) {
      rewardNote(text.startsWith("Connected") ? `Waiting: redeem it in your chat as ${channel}` : text);
    },
    room() {},
    remove() {},
    message(message) {
      if (message.user.login !== channel || !message.reward) return;
      reward = { id: message.reward, channel };
      rewardLabel = `Connected! Got your message: "${message.text.slice(0, 40)}"`;
      stopListening();
      update();
    },
  });
  stopListening = () => {
    disconnect();
    stopListening = null;
  };
});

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
