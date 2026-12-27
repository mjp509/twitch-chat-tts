// Every setting lives in the overlay's URL, so there is nothing to save or host.
// overlay.html?channel=yourname&voice=random&volume=60

export const DEFAULTS = {
  channel: "",       // Twitch channel to read
  voice: "random",   // "random" gives each chatter their own voice, or a voice name
  volume: 80,        // 0 - 100
  names: true,       // say who sent the message
  who: "everyone",   // "everyone", "subs", "vips" or "mods"
  command: "",       // only read messages starting with this, e.g. "!tts" (empty = read all chat)
  reward: "",        // only read messages sent through this channel point reward (its id, or "highlight")
  maxLength: 200,    // longest message to read, in characters
  maxQueue: 8,       // messages waiting to be read; past this the oldest is dropped
  cooldown: 0,       // seconds before the same person is read again
  emotes: true,      // say emotes by name (false skips them)
  ignore: "",        // extra accounts to never read, comma separated
  block: "",         // words that stop a message being read, comma separated
  debug: false,      // show what the overlay is doing
};

export function parseSettings(search) {
  const settings = { ...DEFAULTS };
  for (const [key, value] of new URLSearchParams(search)) {
    if (!Object.hasOwn(DEFAULTS, key)) continue;
    const type = typeof DEFAULTS[key];
    if (type === "number") {
      const n = Number(value);
      if (value.trim() !== "" && Number.isFinite(n) && n >= 0) settings[key] = n;
    } else if (type === "boolean") {
      settings[key] = value === "1" || value === "true";
    } else {
      settings[key] = value.trim();
    }
  }
  settings.volume = Math.min(settings.volume, 100);
  settings.channel = cleanChannel(settings.channel);
  return settings;
}

// Only what differs from the defaults, to keep the URL short.
export function toQuery(settings) {
  const query = new URLSearchParams();
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const value = settings[key];
    if (value === undefined || value === fallback) continue;
    query.set(key, typeof fallback === "boolean" ? (value ? "1" : "0") : value);
  }
  return query.toString();
}

// Accepts "Name", "@name", "#name" or a twitch.tv link.
export function cleanChannel(input) {
  return String(input)
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.|m\.)?twitch\.tv\/(?:popout\/)?/i, "")
    .replace(/^[@#]/, "")
    .split(/[/?#\s]/)[0]
    .toLowerCase();
}

export const splitList = (s) => s.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
