// The AI voice: Phonon 31m by Gradium (Apache 2.0). It runs on this PC, so there is no account,
// key or usage limit. The files are downloaded once and kept in the browser's cache.
import { PhononTTS } from "../vendor/phonon-tts/index.js";
import { RANDOM_POOL, VOICE_NAMES, VOICES } from "./voices.js";

// Pinned to exact versions, so an update on Hugging Face can't change or break the overlay.
const HUB = "https://huggingface.co/gradium";
const MODEL = `${HUB}/phonon-31m-en/resolve/92741c5b07d085ff840e26fea8ce43110b87852f`;
const CATALOG = `${HUB}/phonon-voices/resolve/6eb682034a8b7ddf8b0cc14664975b93f1bcb403/voices`;

export function loadVoice({ voice, onProgress }) {
  return PhononTTS.load({
    lang: "en",
    device: "cpu", // leave the graphics card to the game
    threads: 1,
    model: {
      weights: { q8: `${MODEL}/model.q8.gguf` },
      tokenizer: `${MODEL}/tokenizer.json`,
      config: `${MODEL}/config.json`,
      voices: Object.fromEntries(VOICES.map((v) => [v.name, `${CATALOG}/${v.id}.safetensors`])),
    },
    // The other voices are fetched (0.25 MB each) the first time they are used.
    voices: [VOICE_NAMES.includes(voice) ? voice : RANDOM_POOL[0]],
    onProgress,
  });
}

// With "random", the same chatter always gets the same voice.
export function voiceFor(setting, login) {
  if (VOICE_NAMES.includes(setting)) return setting;
  let hash = 2166136261;
  for (const c of login) hash = Math.imul(hash ^ c.codePointAt(0), 16777619) >>> 0;
  return RANDOM_POOL[hash % RANDOM_POOL.length];
}
