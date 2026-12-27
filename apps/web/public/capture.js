// 40 ms frames at 16 kHz. Resamples hardware rates (e.g. 44.1 / 48 kHz) down to 16 kHz.
const TARGET_RATE = 16000
const FRAME_SIZE = 640

class Capture extends AudioWorkletProcessor {
  frame = new Int16Array(FRAME_SIZE)
  pos = 0
  energy = 0
  acc = 0
  count = 0
  prev = 0

  push(sample, frameTime) {
    this.energy += sample * sample
    this.frame[this.pos++] = 32767 * Math.max(-1, Math.min(1, sample))
    if (this.pos === FRAME_SIZE) {
      const frame = this.frame.buffer
      const rms = Math.sqrt(this.energy / FRAME_SIZE)
      this.port.postMessage({frame, frameTime, rms, speech: rms > 0.035}, [frame])
      this.frame = new Int16Array(FRAME_SIZE)
      this.energy = this.pos = 0
    }
  }

  process(inputs) {
    const mono = inputs[0] && inputs[0][0]
    if (!mono) return true
    if (sampleRate === TARGET_RATE) {
      for (let i = 0; i < mono.length; i++) {
        this.push(mono[i], currentTime + (i + 1) / sampleRate)
      }
      return true
    }
    const step = sampleRate / TARGET_RATE
    if (step > 1) {
      // Fractional box-averaging decimation: exact for 48 kHz (3:1) and 44.1 kHz (2.75625:1).
      for (let i = 0; i < mono.length; i++) {
        const s = mono[i]
        let rem = 1
        while (rem > 0) {
          const need = step - this.count
          if (rem < need) {
            this.acc += s * rem
            this.count += rem
            rem = 0
          } else {
            this.acc += s * need
            rem -= need
            const out = this.acc / step
            this.acc = 0
            this.count = 0
            this.push(out, currentTime + (i + 1 - rem) / sampleRate)
          }
        }
      }
    } else {
      // Linear upsampling fallback if a device ever runs below 16 kHz.
      for (let i = 0; i < mono.length; i++) {
        const s = mono[i]
        while (this.count < 1) {
          const out = this.prev + (s - this.prev) * this.count
          this.push(out, currentTime + (i + this.count) / sampleRate)
          this.count += step
        }
        this.count -= 1
        this.prev = s
      }
    }
    return true
  }
}

registerProcessor('capture', Capture)
