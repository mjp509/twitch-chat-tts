// Names of the channel's 7TV, BTTV and FFZ emotes, so they can be said properly or skipped.
// Twitch's own emotes are marked in each message and need no lookup.

const get = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};
const names = (list, key) => (list ?? []).map((e) => e[key]).filter(Boolean);
const ffz = (data) => Object.values(data.sets ?? {}).flatMap((set) => names(set.emoticons, "name"));

const sources = (id) => [
  ["https://7tv.io/v3/emote-sets/global", (d) => names(d.emotes, "name")],
  [`https://7tv.io/v3/users/twitch/${id}`, (d) => names(d.emote_set?.emotes, "name")],
  ["https://api.betterttv.net/3/cached/emotes/global", (d) => names(d, "code")],
  [`https://api.betterttv.net/3/cached/users/twitch/${id}`, (d) => [...names(d.channelEmotes, "code"), ...names(d.sharedEmotes, "code")]],
  ["https://api.frankerfacez.com/v1/set/global", ffz],
  [`https://api.frankerfacez.com/v1/room/id/${id}`, ffz],
];

// Each source is optional: a channel without BTTV answers 404, and that's fine.
export async function loadEmoteNames(roomId, into) {
  await Promise.all(sources(roomId).map(async ([url, read]) => {
    try {
      for (const name of read(await get(url))) into.add(name);
    } catch { /* not set up, or offline */ }
  }));
  return into.size;
}
