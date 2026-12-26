// Speaks messages one at a time, playing each one while it is still being generated.

const GAP = 0.25; // seconds of quiet between messages

export class Speaker {
  // engine: { sampleRate, stream(text, { voice, signal }) -> async iterable of Float32Array }
  constructor(engine, { volume = 80, maxQueue = 8, onStart = () => {}, onError = () => {} } = {}) {
    this.engine = engine;
    this.maxQueue = Math.max(1, maxQueue);
    this.onStart = onStart;
    this.onError = onError;
    this.queue = [];
    this.current = null;
    // Audio held back before a message starts. Grows if this PC can't generate fast enough.
    this.lead = 0.15;

    this.context = new AudioContext({ sampleRate: engine.sampleRate });
    this.output = this.context.createGain();
    this.output.gain.value = volume / 100;
    this.output.connect(this.context.destination);
  }

  // item: { text, voice, message }
  add(item) {
    this.queue.push(item);
    // Stay close to live: when chat outruns the voice, drop the oldest waiting message.
    while (this.queue.length > this.maxQueue) this.queue.shift();
    if (!this.current) this.#run();
  }

  skip() {
    this.current?.abort.abort();
  }

  clear() {
    this.queue.length = 0;
    this.skip();
  }

  // Drops waiting messages that match, and cuts off the one being spoken if it does.
  remove(predicate) {
    this.queue = this.queue.filter((item) => !predicate(item.message));
    if (this.current && predicate(this.current.item.message)) this.skip();
  }

  async #run() {
    while (this.queue.length) {
      const item = this.queue.shift();
      const abort = new AbortController();
      this.current = { item, abort };
      try {
        await this.#speak(item, abort.signal);
      } catch (error) {
        this.onError(error, item);
      }
      this.current = null;
    }
  }

  async #speak({ text, voice, message }, signal) {
    const { context } = this;
    const gain = context.createGain();
    gain.connect(this.output);
    signal.addEventListener("abort", () => gain.disconnect(), { once: true });

    let playAt = 0; // when the next piece should start, on the audio clock
    let underruns = 0;
    for await (const pcm of this.engine.stream(text, { voice, signal })) {
      if (signal.aborted) return;
      if (!pcm.length) continue;
      const buffer = context.createBuffer(1, pcm.length, this.engine.sampleRate);
      buffer.copyToChannel(pcm, 0);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      if (playAt === 0) {
        this.onStart({ text, voice, message });
        playAt = context.currentTime + this.lead;
      } else if (playAt < context.currentTime) {
        underruns++;
        playAt = context.currentTime + this.lead;
      }
      source.start(playAt);
      playAt += buffer.duration;
    }
    if (underruns) this.lead = Math.min(this.lead * 2, 1.5);
    await this.#wait(playAt + GAP - context.currentTime, signal);
    gain.disconnect();
  }

  #wait(seconds, signal) {
    if (signal.aborted || seconds <= 0) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, seconds * 1000);
      signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
    });
  }
}
