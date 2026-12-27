// Anonymous, read-only connection to Twitch chat. No login, no token.

export const HIGHLIGHT = "highlight";

export function parseLine(line) {
  const tags = {};
  let rest = line;
  if (rest[0] === "@") {
    const end = rest.indexOf(" ");
    for (const pair of rest.slice(1, end).split(";")) {
      const i = pair.indexOf("=");
      tags[pair.slice(0, i)] = pair.slice(i + 1);
    }
    rest = rest.slice(end + 1);
  }
  const m = rest.match(/^(?::(\S+) )?([A-Z]+|\d{3})(?: ((?!:).*?))?(?: :(.*))?$/);
  if (!m) return null;
  return { tags, nick: (m[1] || "").split("!")[0], command: m[2], text: m[4] ?? "" };
}

export function toMessage({ tags, nick, text }) {
  const badges = (tags.badges || "").split(",").map((b) => b.split("/")[0]);
  const isBroadcaster = badges.includes("broadcaster");
  // /me messages arrive as \x01ACTION text\x01. Emote positions count from the text inside.
  const action = text.match(/^\x01ACTION (.*)\x01$/);
  return {
    id: tags.id || "",
    text: action ? action[1] : text,
    emotes: tags.emotes || "",
    isReply: Boolean(tags["reply-parent-msg-id"]),
    // The channel point reward this was sent through, or "". Custom rewards only appear in chat
    // when they ask the viewer for text. "Highlight My Message" has no id, so it gets a name.
    reward: tags["custom-reward-id"] || (tags["msg-id"] === "highlighted-message" ? HIGHLIGHT : ""),
    user: {
      login: nick.toLowerCase(),
      name: tags["display-name"] || nick,
      isMod: tags.mod === "1" || isBroadcaster,
      isVip: tags.vip === "1" || badges.includes("vip"),
      isSub: tags.subscriber === "1" || badges.includes("subscriber") || badges.includes("founder"),
    },
  };
}

// on: { message(msg), remove(predicate), room(id), status(text) }
// Returns a function that disconnects.
export function connectChat(channel, on) {
  let backoff = 1000;
  let stopped = false;
  let ws;

  function open() {
    if (stopped) return;
    ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443");
    // Twitch pings about every 5 minutes. If it goes quiet for longer, the connection is dead.
    let watchdog;
    const alive = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(() => ws.close(), 6.5 * 60_000);
    };

    ws.onopen = () => {
      alive();
      ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
      ws.send("PASS SCHMOOPIIE");
      ws.send("NICK justinfan" + Math.floor(10000 + Math.random() * 80000));
      ws.send("JOIN #" + channel);
    };

    ws.onmessage = (event) => {
      alive();
      for (const raw of event.data.split("\r\n")) {
        if (!raw) continue;
        const line = parseLine(raw);
        if (!line) continue;
        switch (line.command) {
          case "PING":
            ws.send("PONG :" + line.text);
            break;
          case "RECONNECT":
            ws.close();
            break;
          case "ROOMSTATE":
            // Sent on joining, and again (without room-id changes) when chat modes change.
            backoff = 1000;
            if (line.tags["room-id"]) on.room(line.tags["room-id"]);
            on.status("Connected to #" + channel);
            break;
          case "PRIVMSG":
            on.message(toMessage(line));
            break;
          case "CLEARMSG": // one message deleted
            on.remove((m) => m.id === line.tags["target-msg-id"]);
            break;
          case "CLEARCHAT": // a timeout or ban (text = their login), or the whole chat cleared
            on.remove((m) => !line.text || m.user.login === line.text.toLowerCase());
            break;
        }
      }
    };

    ws.onclose = () => {
      clearTimeout(watchdog);
      if (stopped) return;
      on.status(`Chat disconnected, retrying in ${backoff / 1000}s`);
      setTimeout(open, backoff);
      backoff = Math.min(backoff * 2, 30_000);
    };
  }
  open();

  return () => {
    stopped = true;
    ws.close();
  };
}
