import test from "node:test";
import assert from "node:assert/strict";
import { parseLine, toMessage } from "../js/chat.js";
import { cleanChannel, DEFAULTS, parseSettings, toQuery } from "../js/settings.js";

test("parses a chat message", () => {
  const m = toMessage(parseLine("@badges=moderator/1;display-name=Sam;emotes=25:0-4;id=abc;mod=1;reply-parent-msg-id=x :sam!sam@sam.tmi.twitch.tv PRIVMSG #chan :Kappa hi : there"));
  assert.equal(m.text, "Kappa hi : there");
  assert.equal(m.id, "abc");
  assert.equal(m.isReply, true);
  assert.deepEqual(m.user, { login: "sam", name: "Sam", isMod: true, isVip: false, isSub: false });
});

test("parses /me, broadcaster, and lines without text", () => {
  const m = toMessage(parseLine("@badges=broadcaster/1,founder/0 :sam!sam@sam.tmi.twitch.tv PRIVMSG #chan :\x01ACTION waves\x01"));
  assert.equal(m.text, "waves");
  assert.equal(m.user.isMod && m.user.isSub, true);
  assert.equal(m.user.name, "sam");
  assert.deepEqual(parseLine("@room-id=42 :tmi.twitch.tv ROOMSTATE #chan"), { tags: { "room-id": "42" }, nick: "tmi.twitch.tv", command: "ROOMSTATE", text: "" });
  assert.equal(parseLine("PING :tmi.twitch.tv").text, "tmi.twitch.tv");
  assert.equal(parseLine("@target-user-id=1 :tmi.twitch.tv CLEARCHAT #chan :sam").text, "sam");
  assert.equal(parseLine(":tmi.twitch.tv CLEARCHAT #chan").text, "");
  assert.equal(parseLine(":tmi.twitch.tv 001 justinfan1 :Welcome").command, "001");
});

test("knows which channel point reward a message came through", () => {
  const reward = (tags) => toMessage(parseLine(`@${tags} :sam!sam@sam.tmi.twitch.tv PRIVMSG #chan :hi`)).reward;
  assert.equal(reward("custom-reward-id=abc-123;id=1"), "abc-123");
  assert.equal(reward("id=1;msg-id=highlighted-message"), "highlight");
  assert.equal(reward("id=1;msg-id=announcement"), "");
  assert.equal(reward("id=1"), "");
});

test("settings survive the trip through a URL", () => {
  assert.equal(toQuery({ ...DEFAULTS, channel: "sam" }), "channel=sam");
  const settings = { ...DEFAULTS, channel: "sam", names: false, volume: 0, command: "!tts", block: "a&b, c=d", reward: "abc-123" };
  assert.deepEqual(parseSettings("?" + toQuery(settings)), settings);
});

test("bad settings fall back to the defaults", () => {
  const s = parseSettings("?volume=loud&maxQueue=-1&cooldown=&nope=1&__proto__=x");
  assert.deepEqual(s, DEFAULTS);
  assert.equal(parseSettings("?volume=900").volume, 100);
});

test("accepts a channel however it's pasted", () => {
  for (const input of ["Sam", "@Sam", "#sam", " https://www.twitch.tv/Sam?x=1 ", "twitch.tv/sam/videos", "https://www.twitch.tv/popout/sam/chat"]) {
    assert.equal(cleanChannel(input), "sam");
  }
});
