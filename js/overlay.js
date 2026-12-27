// The OBS browser source: Twitch chat in, voice out. Nothing is shown on stream except a short
// note during the first download, or when something needs fixing.
import { connectChat } from "./chat.js";
import { loadEmoteNames } from "./emotes.js";
import { parseSettings } from "./settings.js";
import { Speaker } from "./speaker.js";
import { Reader } from "./text.js";
import { loadVoice, voiceFor } from "./voice.js";

const settings = parseSettings(location.search);
const noteEl = document.getElementById("note");
const log = [];

let noteTimer;
function note(text, seconds) {
  clearTimeout(noteTimer);
  noteEl.textContent = text;
  noteEl.hidden = !text;
  if (seconds) noteTimer = setTimeout(() => (settings.debug ? showLog() : note("")), seconds * 1000);
}
function showLog() {
  noteEl.textContent = log.join("\n");
  noteEl.hidden = false;
}
function debug(text) {
  console.log("[chat-tts]", text);
  if (!settings.debug) return;
  log.push(text);
  if (log.length > 12) log.shift();
  showLog();
}

const sleep = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

async function loadWithRetry() {
  for (let wait = 5; ; wait = Math.min(wait * 2, 60)) {
    let downloaded = false;
    try {
      const engine = await loadVoice({
        voice: settings.voice,
        onProgress: ({ loaded, total, cached }) => {
          if (cached || !total || total < 1e6) return;
          downloaded = true;
          note(`Chat TTS: getting the voice, first time only (${Math.round((loaded / total) * 100)}%)`);
        },
      });
      if (downloaded) note(`Chat TTS is ready. Reading twitch.tv/${settings.channel}`, 5);
      return engine;
    } catch (error) {
      console.error(error);
      note(`Chat TTS couldn't load the voice, trying again in ${wait}s\n${error.message}`);
      await sleep(wait);
    }
  }
}

async function start() {
  if (!settings.channel) return note("Chat TTS: add ?channel=yourname to the end of this address");

  const engine = await loadWithRetry();
  const speaker = new Speaker(engine, {
    volume: settings.volume,
    // Viewers paid points for these, so never drop one for being too far back in the queue.
    maxQueue: settings.reward ? Infinity : settings.maxQueue,
    onStart: ({ text, voice }) => debug(`${voice}: ${text}`),
    onError: (error) => debug(`Couldn't say that: ${error.message}`),
  });

  // OBS lets pages play sound right away. A normal browser needs a click first.
  if (speaker.context.state === "suspended") {
    note("Click anywhere to turn the sound on");
    addEventListener("click", () => speaker.context.resume().then(() => note("")), { once: true });
  }

  const reader = new Reader(settings);
  let paused = false;
  let room = "";

  // For mods and the streamer. Returns whether the message was one of these.
  function control({ text, user }) {
    if (!user.isMod) return false;
    switch (text.trim().toLowerCase().split(/\s/)[0]) {
      case "!ttsskip": speaker.skip(); return true;
      case "!ttsoff": paused = true; speaker.clear(); return true;
      case "!ttson": paused = false; return true;
      default: return false;
    }
  }

  connectChat(settings.channel, {
    status: debug,
    room(id) {
      if (id === room) return;
      room = id;
      const load = () => loadEmoteNames(id, reader.emoteNames);
      load().then((n) => debug(`Knows ${n} 7TV, BTTV and FFZ emotes`));
      setInterval(load, 10 * 60_000); // pick up emotes added during the stream
    },
    message(message) {
      if (control(message) || paused) return;
      const text = reader.read(message);
      if (text) speaker.add({ text, voice: voiceFor(settings.voice, message.user.login), message });
    },
    remove: (predicate) => speaker.remove(predicate),
  });
}

start();
