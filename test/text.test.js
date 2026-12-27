import test from "node:test";
import assert from "node:assert/strict";
import { Reader, shorten, speakable, speakableEmote, speakableName, twitchEmotes } from "../js/text.js";
import { DEFAULTS } from "../js/settings.js";

const user = (login, extra = {}) => ({ login, name: login, isMod: false, isVip: false, isSub: false, ...extra });
const msg = (text, extra = {}) => ({ id: "1", text, emotes: "", isReply: false, reward: "", user: user("sam"), ...extra });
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

test("finds Twitch emotes by position, counting emoji as one character", () => {
  assert.deepEqual(twitchEmotes("Kappa hi Kappa", "25:0-4,9-13"), ["Kappa"]);
  assert.deepEqual(twitchEmotes("🔥 Kappa hi LUL", "25:2-6/99:11-13"), ["Kappa", "LUL"]);
  assert.deepEqual(twitchEmotes("hi", ""), []);
});

test("says emote names", () => {
  for (const [name, expected] of [
    ["catJAM", "cat jam"], ["peepoHappy", "peepo happy"], ["PETTHEMODS", "petthemods"], ["KEKW", "kek W"], ["EZ", "easy"],
    ["5Head", "5 head"], ["OMEGALUL", "omega lul"], ["FeelsRainMan", "feels rain man"], ["L", "L"], ["o7", "salute"],
    ["hi", "hi"], ["D:", ""], [":3", ""], ["???", ""], ["constructor", "constructor"],
  ]) assert.equal(speakableEmote(name), expected);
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

test("stays quiet for bots, commands, links and other alphabets", () => {
  const r = reader();
  assert.equal(r.read(msg("hi", { user: user("nightbot") })), null);
  assert.equal(r.read(msg("!discord")), null);
  assert.equal(r.read(msg("https://a.com/b")), null);
  assert.equal(r.read(msg("привет")), null);
  assert.equal(r.read(msg("hello \u{E0000}")), "hello");
});

const SEVENTV = ["KEKW", "catJAM", "hi", "ok", "work", "gg", "motch", "WAIT", "100", "D:"];

test("says 7TV emotes, once when spammed", () => {
  const r = reader();
  SEVENTV.forEach((name) => r.emoteNames.add(name));
  for (const [input, expected] of [
    ["hi motch", "hi motch"],
    ["ok gg", "ok GG"],
    ["KEKW", "kek W"],
    ["KEKW KEKW KEKW KEKW", "kek W"],
    ["that was great KEKW", "that was great kek W"],
    ["KEKW!!! no way D:", "kek W! no way"],
    ["catJAM KEKW catJAM", "cat jam kek W cat jam"],
    ["WAIT what", "wait what"],
    ["I have 100 points", "I have 100 points"],
    ["D:", null],
  ]) assert.equal(r.read(msg(input)), expected);
  assert.equal(r.read(msg("nice LUL LUL Kappa", { emotes: "425618:5-7,9-11/25:13-17" })), "nice lul kappa");
});

test("skipping emotes still reads the ones named like normal words", () => {
  const r = reader({ emotes: false });
  SEVENTV.forEach((name) => r.emoteNames.add(name));
  assert.equal(r.read(msg("hi motch 100")), "hi motch 100");
  assert.equal(r.read(msg("going to work catJAM KEKW, bye")), "going to work bye");
  assert.equal(r.read(msg("KEKW catJAM")), null);
  assert.equal(r.read(msg("Kappa", { emotes: "25:0-4" })), null);
});

test("blocked words are caught inside emote names", () => {
  const r = reader({ block: "rude" });
  r.emoteNames.add("peepoRUDE");
  assert.equal(r.read(msg("peepoRUDE")), null);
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

test("reward mode reads only that reward", () => {
  const r = reader({ reward: "abc", command: "!tts" });
  assert.equal(r.read(msg("hello")), null);
  assert.equal(r.read(msg("!tts hello")), null);
  assert.equal(r.read(msg("hello", { reward: "other" })), null);
  assert.equal(r.read(msg("hello", { reward: "abc" })), "hello");
  assert.equal(r.read(msg("!wow", { reward: "abc" })), "!wow");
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
