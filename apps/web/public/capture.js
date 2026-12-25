// 40 ms frames at 16 kHz. Simple energy gate for Phase 0.
class Capture extends AudioWorkletProcessor {
  frame = new Int16Array(640)
  pos = 0
  energy = 0
  process(inputs) {
    const mono = inputs[0][0]
    if (!mono) return true
    for (let i=0; i<mono.length; i++) {
      const sample = mono[i]
      this.energy += sample * sample
      this.frame[this.pos++] = 32767 * Math.max(-1, Math.min(1, sample))
      if (this.pos === 640) {
        const frame = this.frame.buffer
        this.port.postMessage({frame, frameTime: currentTime+(i+1)/sampleRate, speech: Math.sqrt(this.energy / 640) > 0.035}, [frame])
        this.frame = new Int16Array(640)
        this.energy = this.pos = 0
      }
    }
    return true
  }
}
registerProcessor('capture', Capture)
