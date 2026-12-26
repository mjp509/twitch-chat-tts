import test from "node:test";
import assert from "node:assert/strict";
import { Reader, removeTwitchEmotes, shorten, speakable, speakableName } from "../js/text.js";
import { DEFAULTS } from "../js/settings.js";

const user = (login, extra = {}) => ({ login, name: login, isMod: false, isVip: false, isSub: false, ...extra });
const msg = (text, extra = {}) => ({ id: "1", text, emotes: "", isReply: false, user: user("sam"), ...extra });
const reader = (settings, now) => new Reader({ ...DEFAULTS, names: false, ...settings }, now);

test("cleans up text", () => {
  for (const [input, expected] of [
    ["hello there", "hello there"],
    ["LOOOOL that was soooooooo good", "lol that was sooo good"],
    ["what?!?! no way!!!!!!", "what?!?! no way!"],
    ["I have 10000 points", "I have 10000 points"],
    ["check https://evil.example/x?y=1 out", "check out"],
    ["go to twitch.tv/someone now", "go to now"],
    ["ok. so what", "ok. so what"],
    ["nice 🔥🔥 play 👨‍👩‍👧", "nice play"],
    ["no no no no no no", "no no no"],
    ["gg everyone", "GG everyone"],
    ["idk, maybe", "I don't know, maybe"],
    ["HELLO CHAT", "HELLO CHAT"],
    ["hey @some_user hi", "hey some user hi"],
    ["constructor toString", "constructor toString"],
  ]) assert.equal(speakable(input), expected);
});

test("removes Twitch emotes by position, counting emoji as one character", () => {
  assert.equal(removeTwitchEmotes("Kappa hi Kappa", "25:0-4,9-13").trim(), "hi");
  assert.equal(removeTwitchEmotes("🔥 Kappa hi", "25:2-6").replace(/\s+/g, " "), "🔥 hi");
});

test("shortens at a word", () => {
  assert.equal(shorten("one two three four", 12), "one two");
  assert.equal(shorten("short", 12), "short");
  assert.equal(shorten("a".repeat(50), 10), "a".repeat(10));
});

test("makes names sayable", () => {
  assert.equal(speakableName({ name: "xX_DragonSlayer99", login: "xx_dragonslayer99" }), "x X Dragon Slayer");
  assert.equal(speakableName({ name: "日本語", login: "nihongo" }), "nihongo");
  assert.equal(speakableName({ name: "mjp509", login: "mjp509" }), "mjp");
});

test("stays quiet for bots, commands, links and emote-only messages", () => {
  const r = reader();
  r.emoteNames.add("KEKW").add("D:");
  assert.equal(r.read(msg("hi", { user: user("nightbot") })), null);
  assert.equal(r.read(msg("!discord")), null);
  assert.equal(r.read(msg("https://a.com/b")), null);
  assert.equal(r.read(msg("KEKW KEKW")), null);
  assert.equal(r.read(msg("Kappa", { emotes: "25:0-4" })), null);
  assert.equal(r.read(msg("привет")), null);
  assert.equal(r.read(msg("that was great KEKW")), "that was great");
  assert.equal(r.read(msg("KEKW, no way D:")), "no way");
  assert.equal(r.read(msg("hello \u{E0000}")), "hello");
});

test("reads emotes when asked to", () => {
  const r = reader({ emotes: true });
  r.emoteNames.add("KEKW");
  assert.equal(r.read(msg("Kappa KEKW", { emotes: "25:0-4" })), "Kappa KEKW");
});

test("drops the @name at the start of a reply", () => {
  assert.equal(reader().read(msg("@streamer good one", { isReply: true })), "good one");
});

test("command mode reads only that command", () => {
  const r = reader({ command: "!tts" });
  assert.equal(r.read(msg("hello")), null);
  assert.equal(r.read(msg("!TTS hello")), "hello");
  assert.equal(r.read(msg("!ttsx hello")), null);
  assert.equal(r.read(msg("!tts")), null);
});

test("who can be read", () => {
  const sub = user("a", { isSub: true }), vip = user("b", { isVip: true }), mod = user("c", { isMod: true });
  const heard = (who) => [user("d"), sub, vip, mod].map((u) => reader({ who }).read(msg("hi", { user: u })) !== null);
  assert.deepEqual(heard("everyone"), [true, true, true, true]);
  assert.deepEqual(heard("subs"), [false, true, true, true]);
  assert.deepEqual(heard("vips"), [false, false, true, true]);
  assert.deepEqual(heard("mods"), [false, false, false, true]);
});

test("blocked words match whole words in messages, and anywhere in names", () => {
  const r = reader({ block: "Ass, c++, two words" });
  assert.equal(r.read(msg("nice ass")), null);
  assert.equal(r.read(msg("I love c++!")), null);
  assert.equal(r.read(msg("these two words here")), null);
  assert.equal(r.read(msg("first class")), "first class");
  assert.equal(r.read(msg("hi", { user: user("bigasshat") })), null);
});

test("cooldown is per person", () => {
  let now = 0;
  const r = reader({ cooldown: 10 }, () => now);
  assert.equal(r.read(msg("one")), "one");
  now = 9_000;
  assert.equal(r.read(msg("two")), null);
  assert.equal(r.read(msg("other", { user: user("kim") })), "other");
  now = 10_000;
  assert.equal(r.read(msg("three")), "three");
});

test("says the name only when the speaker changes", () => {
  const r = reader({ names: true });
  assert.equal(r.read(msg("one")), "sam says: one");
  assert.equal(r.read(msg("two")), "two");
  assert.equal(r.read(msg("three", { user: user("kim") })), "kim says: three");
  assert.equal(r.read(msg("four")), "sam says: four");
});
