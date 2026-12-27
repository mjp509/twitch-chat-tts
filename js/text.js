// Turns a chat message into something worth hearing, or null to stay quiet.
import { splitList } from "./settings.js";

// Common chat bots. Add your own with the "ignore" setting.
const BOTS = [
  "nightbot", "streamelements", "streamlabs", "moobot", "fossabot", "wizebot", "sery_bot",
  "soundalerts", "pokemoncommunitygame", "botrixoficial", "own3d", "kofistreambot", "commanderroot",
  "tangiabot", "blerp", "frostytoolsdotcom", "creatisbot", "streamstickers", "dixperbro",
];

// Chat shorthand the voice stumbles on. It spells out capitals, so "gg" becomes "GG".
const SHORTHAND = {
  afk: "AFK", dm: "DM", dms: "DMs", fps: "FPS", gg: "GG", ggs: "GGs", lmao: "LMAO", lmfao: "LMFAO", npc: "NPC",
  obs: "OBS", osrs: "OSRS", pc: "PC", pvp: "PVP", rng: "RNG", rpg: "RPG", ttv: "TTV", vip: "VIP", wp: "WP", wtf: "WTF", xp: "XP",
  brb: "be right back", btw: "by the way", fr: "for real", gl: "good luck", glhf: "good luck, have fun",
  hf: "have fun", hru: "how are you", idc: "I don't care", idk: "I don't know", imo: "in my opinion",
  irl: "in real life", istg: "I swear to god", ngl: "not gonna lie", np: "no problem", nvm: "never mind",
  ofc: "of course", omg: "oh my god", pls: "please", plz: "please", rn: "right now", smh: "shaking my head",
  tbh: "to be honest", thx: "thanks", ty: "thank you", tysm: "thank you so much", wyd: "what you doing",
};

// How to say emotes the voice gets wrong. Others are split at capitals: "catJAM" -> "cat jam".
const EMOTES = {
  aintnoway: "ain't no way", edm: "EDM", ez: "easy", frfr: "for real, for real", gigachad: "giga chad", gz: "congrats",
  hecooked: "he cooked", icant: "I can't", iforgor: "I forgor", itsok: "it's okay", kekw: "kek W", lethimcook: "let him cook",
  letsgo: "let's go", lulw: "lul W", noshot: "no shot", nowaying: "no way", ns: "nice shot", nt: "nice try", o7: "salute",
  omegalul: "omega lul", pagman: "pog man", ripbozo: "rip bozo", trueing: "true", wdym: "what do you mean",
  widepeepohappy: "wide peepo happy",
  // Long names the voice would run together.
  catsittingverycomfortablearoundacampfirewithitsfriends: "cat sitting around a campfire with its friends",
  howitfeelstospreadmisinformation: "how it feels to spread misinformation", minorspellingmistake: "minor spelling mistake",
  putthefriesinthebag: "put the fries in the bag",
};

const URL_RE = /\b(?:https?:\/\/|www\.)\S+|\b(?:[\w-]+\.)+(?:com|net|org|tv|gg|io|co|me|ly|app|dev|link|xyz|live|stream|shop|store)\b(?:\/\S*)?/gi;
// Chatterino and 7TV add invisible characters to repeated messages.
const INVISIBLE_RE = /[\u{E0000}-\u{E007F}\u034F\u180E\u200B-\u200F\u2060\uFEFF]/gu;
const EMOJI_RE = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\u{1F1E6}-\u{1F1FF}\u200D\uFE0F\u20E3]/gu;

// Twitch lists emotes as "id:start-end,start-end/id:start-end", counted in code points.
export function twitchEmotes(text, emotes) {
  if (!emotes) return [];
  const chars = Array.from(text);
  return emotes.split("/").map((emote) => {
    const [start, end] = emote.slice(emote.indexOf(":") + 1).split(",")[0].split("-").map(Number);
    return chars.slice(start, end + 1).join("");
  });
}

// "peepoHappy" -> "peepo happy". Faces like ":3" and "D:" have nothing to say, so they give "".
export function speakableEmote(name) {
  const known = name.toLowerCase();
  if (Object.hasOwn(EMOTES, known)) return EMOTES[known];
  if (/^[a-z]$/i.test(name)) return name.toUpperCase(); // "L" and "W"
  if (!/\p{L}{2}|^\p{N}+$/u.test(name)) return "";
  return name
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .replace(/(\p{L})(\p{N})|(\p{N})(\p{L})/gu, "$1$3 $2$4")
    .toLowerCase();
}

// Channels add emotes named "hi", "work" and "100". Those are words first, so they're always read.
const isPlainWord = (name) => /^(?:\p{L}\p{Ll}*|\p{N}+)$/u.test(name);

export function speakable(text) {
  text = text
    .replace(URL_RE, " ")
    .replace(EMOJI_RE, " ")
    .replace(/@(?=\w)/g, "")
    .replace(/_/g, " ")
    .replace(/\blo{2,}l\b/gi, "lol")
    .replace(/\blmao{2,}\b/gi, "lmao")
    .replace(/(\p{L})\1{3,}/gu, "$1$1$1")        // "soooooooo" -> "sooo"
    .replace(/([^\p{L}\p{N}\s])\1+/gu, "$1");     // "!!!!!" -> "!"

  const words = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    // "no no no no no no" -> "no no no"
    const n = words.length;
    const same = (i) => words[i]?.toLowerCase() === word.toLowerCase();
    if (n >= 3 && same(n - 1) && same(n - 2) && same(n - 3)) continue;
    words.push(word);
  }
  return words
    .map((word) => word.replace(/^[\p{L}]+(?=[^\p{L}]*$)/u, (w) =>
      Object.hasOwn(SHORTHAND, w.toLowerCase()) ? SHORTHAND[w.toLowerCase()] : w))
    .join(" ");
}

export function shorten(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return cut.slice(0, space > max / 2 ? space : max).trimEnd();
}

// "xX_DragonSlayer99" -> "x X Dragon Slayer"
export function speakableName({ name, login }) {
  const base = /[a-z]/i.test(name) ? name : login;
  const spoken = base
    .replace(/_/g, " ")
    .replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2")
    .replace(/\d+\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return /[a-z]/i.test(spoken) ? spoken : base;
}

export class Reader {
  constructor(settings, now = Date.now) {
    this.settings = settings;
    this.now = now;
    this.ignored = new Set([...BOTS, ...splitList(settings.ignore)]);
    this.blocked = splitList(settings.block);
    this.emoteNames = new Set(); // 7TV, BTTV and FFZ names, filled in once they load
    this.lastRead = new Map();
    this.lastSpeaker = "";
  }

  isAllowed(user) {
    if (this.ignored.has(user.login)) return false;
    switch (this.settings.who) {
      case "mods": return user.isMod;
      case "vips": return user.isMod || user.isVip;
      case "subs": return user.isMod || user.isVip || user.isSub;
      default: return true;
    }
  }

  // Whole words only, so blocking "ass" doesn't block "class". Names are checked too,
  // and there a match anywhere counts, since names run words together.
  isBlocked(text, user) {
    const words = text.toLowerCase();
    const name = `${user.login} ${user.name.toLowerCase()}`;
    return this.blocked.some((bad) => {
      if (name.includes(bad)) return true;
      const escaped = bad.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(words);
    });
  }

  // Says emotes by name, once each when they're spammed, or drops them if that's turned off.
  handleEmotes(text, native) {
    const isEmote = (word) => this.emoteNames.has(word) || native.includes(word);
    const words = [];
    let last = "";
    for (const word of text.split(/\s+/)) {
      // "KEKW" and "KEKW!!" both count. The exact word is tried first for emotes like "D:".
      const [, before, core, after] = word.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
      const name = isEmote(word) ? word : isEmote(core) ? core : "";
      if (!name) {
        words.push(word);
      } else if (this.settings.emotes) {
        const spoken = speakableEmote(name);
        if (name !== last && spoken) words.push(name === word ? spoken : before + spoken + after);
      } else if (isPlainWord(name) && !native.includes(name)) {
        words.push(word);
      }
      last = name;
    }
    return words.join(" ");
  }

  // The text to say for this message, or null.
  read(message) {
    const { settings } = this;
    const { user } = message;
    if (!this.isAllowed(user)) return null;

    let text = message.text.replace(INVISIBLE_RE, " ").trim();
    if (message.isReply) text = text.replace(/^@\S+\s*/, "");

    const command = settings.command.toLowerCase();
    if (settings.reward) {
      if (message.reward !== settings.reward) return null;
    } else if (command) {
      const [first] = text.split(/\s+/, 1);
      if (first.toLowerCase() !== command) return null;
      text = text.slice(first.length);
    } else if (/^!\w/.test(text)) {
      return null; // commands for other bots
    }

    if (this.isBlocked(text, user)) return null;
    text = speakable(this.handleEmotes(text.trim(), twitchEmotes(message.text, message.emotes)));
    // Checked again as spoken, since a blocked word can hide inside an emote's name.
    if (this.isBlocked(text, user)) return null;
    text = shorten(text, settings.maxLength);
    // The voice speaks English, so skip messages with nothing it can say.
    if (!/[a-z0-9]/i.test(text)) return null;

    const now = this.now();
    if (now - (this.lastRead.get(user.login) ?? -Infinity) < settings.cooldown * 1000) return null;
    this.lastRead.set(user.login, now);

    // Say the name only when the speaker changes.
    const sayName = settings.names && user.login !== this.lastSpeaker;
    this.lastSpeaker = user.login;
    return sayName ? `${speakableName(user)} says: ${text}` : text;
  }
}
