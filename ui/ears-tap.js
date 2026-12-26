// Vangt het geluid van de microfoon op in blokjes van een tiende seconde.
registerProcessor('tap', class extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1600); this.n = 0; }
  process([[ch]]) {
    if (ch) for (let i = 0; i < ch.length; i++) { this.b[this.n++] = ch[i]; if (this.n === 1600) { this.port.postMessage(this.b.slice()); this.n = 0; } }
    return true;
  }
});
