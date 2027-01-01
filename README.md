# Twitch Chat TTS

<p>
<img src="https://img.shields.io/github/stars/mjp509/twitch-chat-tts?style=for-the-badge&label=stars&color=f47ee4&labelColor=1d181d&logo=github" alt="stars">
<img src="https://img.shields.io/github/forks/mjp509/twitch-chat-tts?style=for-the-badge&label=forks&color=f47ee4&labelColor=1d181d&logo=github" alt="forks">
<img src="https://img.shields.io/github/last-commit/mjp509/twitch-chat-tts?style=for-the-badge&label=last%20commit&color=f47ee4&labelColor=1d181d" alt="last commit">
<img src="https://img.shields.io/github/license/mjp509/twitch-chat-tts?style=for-the-badge&label=license&color=f47ee4&labelColor=1d181d" alt="license">
<img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmjp509%2Fmjp509%2Fmain%2Fprofile%2Fbadges%2Ftwitch-chat-tts-views.json&style=for-the-badge&cacheSeconds=3600" alt="views">
</p>
<p>
<img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
<img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
<img src="https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white" alt="CSS">
<img src="https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white" alt="WebAssembly">
<img src="https://img.shields.io/badge/Twitch%20chat-9146FF?style=for-the-badge&logo=twitch&logoColor=white" alt="Twitch chat">
<img src="https://img.shields.io/badge/OBS%20Studio-302E31?style=for-the-badge&logo=obsstudio&logoColor=white" alt="OBS Studio">
<img src="https://img.shields.io/badge/7TV-29B6F6?style=for-the-badge" alt="7TV">
</p>

A free AI voice that reads your Twitch chat out loud in OBS. It's one browser source: paste a link and you're done.

![The setup page: type your channel, pick a voice, choose what gets read, and copy the link into OBS](screenshot.png)

- **Free with no limits.** The voice runs on your own PC, so there's no account, API key or monthly character cap.
- **Fast.** It starts talking about half a second after a message is sent.
- **42 voices.** By default each chatter is given one of 30 natural voices and keeps it. The other 12 are characters, like a pirate, a demon and an ogre.
- **Works with 7TV emotes.** BTTV, FFZ and Twitch emotes too. `catJAM` is said as "cat jam", and a wall of `KEKW` is only said once.
- **Channel points, if you want.** Read everything, only `!tts` messages, or only messages sent through a channel point reward.
- **Made for chat.** Skips bots, commands and links, and knows what "ngl" and "glhf" mean.
- **Safe to leave on.** Deleting a message or timing someone out stops it being read, even halfway through.

## Setup

1. Open **<https://mjp509.github.io/twitch-chat-tts/>**, type your channel name and pick a voice.
2. Copy the link it gives you.
3. In OBS: **Sources → + → Browser**, paste the link into **URL** and tick **Control audio via OBS**.
4. To hear it yourself: **Audio Mixer → Advanced Audio Properties**, and set it to **Monitor and Output**.

The first time, OBS downloads the voice (65 MB) and shows a small progress note. After that the source is invisible.

## Use a channel point reward

With this on, only messages sent through the reward are read. You need Twitch Affiliate or Partner, but there's still nothing to log in to.

1. On Twitch, open **Creator Dashboard → Viewer Rewards → Channel Points** and make a reward. Turn on **Require Viewer to Enter Text**, or the message won't reach chat.
2. On the setup page, set **Which messages** to **Only a channel point reward** and click **Connect reward**.
3. Redeem it in your own chat with any message. The page spots it and adds the reward to your link.
4. Put the new link in your OBS source.

To skip making a reward, redeem Twitch's own **Highlight My Message** in step 3.

The voice doesn't refund points. If a message is blocked by your settings, refund it from Twitch's reward queue.

## Chat commands

For the streamer and mods:

| Command | What it does |
|---|---|
| `!ttsskip` | Stops the message being read |
| `!ttsoff` | Goes quiet and clears the queue |
| `!ttson` | Starts reading again |

## Settings

The setup page covers the main ones. They all live in the link, so you can also edit it by hand:

| Setting | Default | What it does |
|---|---|---|
| `channel` | | Your Twitch channel |
| `voice` | `random` | `random` gives each chatter a voice, or use a name like `Zoey` |
| `volume` | `80` | 0 to 100 |
| `names` | `1` | Say who sent the message. `0` turns it off |
| `who` | `everyone` | `everyone`, `subs`, `vips` or `mods` |
| `command` | | Only read messages starting with this, e.g. `!tts` |
| `reward` | | Only read messages sent through this channel point reward. The setup page fills it in |
| `maxLength` | `200` | Longest message to read, in characters |
| `cooldown` | `0` | Seconds before the same person is read again |
| `maxQueue` | `8` | Messages waiting to be read. Past this, the oldest is dropped. Rewards are never dropped |
| `emotes` | `1` | Say emotes by name. `0` skips them, except ones named like normal words, such as `hi` |
| `block` | | Messages with these words are never read, separated by commas |
| `ignore` | | Accounts that are never read, separated by commas |
| `debug` | `0` | `1` shows what the overlay is doing |

There is no built-in swear filter. If you use Twitch's AutoMod or blocked terms, those messages never reach chat, so they're never read. `block` adds to that.

## Good to know

- **English only.** Messages with no Latin letters or numbers are skipped, and other languages are read with an English accent.
- **It uses some CPU while talking,** about half of one core on a slow PC. It doesn't touch your graphics card.
- **Privacy:** it reads chat anonymously, so there's nothing to log in to. Your chat is turned into speech on your PC and isn't sent anywhere.

## Troubleshooting

- **No sound:** check the source isn't muted in the Audio Mixer. If viewers hear it but you don't, do step 4 of the setup.
- **It ignores my test message:** messages starting with `!`, links and faces like `D:` are skipped on purpose. Add `&debug=1` to the link to see what it's doing.
- **Anything else:** right-click the source and choose **Refresh**.

## Why this voice

I compared the free options for a small streamer:

| Option | Free usage | Catch |
|---|---|---|
| **Phonon 31m** (used here) | Unlimited | English only |
| Kokoro | Unlimited | Too slow in a browser source: 2.2 seconds of work per second of speech, against 0.5 for Phonon on the same PC |
| ElevenLabs, Google, Azure, Amazon | Capped each month | Needs an account and an API key |
| Windows' built-in voices | Unlimited | Sound robotic |

## Run it yourself

With [Node.js](https://nodejs.org) installed, run `npm start` and open <http://localhost:4000>. There's nothing to install or build. `npm test` runs the tests.

To host your own copy, fork this repo and turn on GitHub Pages (**Settings → Pages → Deploy from a branch → main**).

## Credits

- Voice: [Phonon](https://gradium.ai/phonon) by Gradium, built on [Pocket TTS](https://github.com/kyutai-labs/pocket-tts) and Mimi by Kyutai. The [model](https://huggingface.co/gradium/phonon-31m-en) and [voices](https://huggingface.co/gradium/phonon-voices) are Apache 2.0, which allows commercial use, so monetized streams are fine.

## License

[MIT](LICENSE). The files in `vendor/` keep their own licenses.

Not affiliated with or endorsed by Twitch or Gradium. Twitch is a trademark of Twitch Interactive, Inc.

Made by [itsmotch](https://twitch.tv/itsmotch). More stream tools at [itsmotch.com](https://itsmotch.com).
