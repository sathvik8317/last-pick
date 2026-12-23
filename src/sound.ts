export type Sound = 'start' | 'right' | 'wrong' | 'late' | 'over'

/** Pitch in Hz, start and length in seconds. */
type Note = readonly [pitch: number, at: number, length: number]

const SOUNDS: Record<Sound, { wave: OscillatorType; notes: readonly Note[] }> = {
  start: { wave: 'triangle', notes: [[330, 0, 0.1], [440, 0.1, 0.1], [660, 0.2, 0.2]] },
  right: { wave: 'triangle', notes: [[523, 0, 0.09], [784, 0.08, 0.18]] },
  wrong: { wave: 'square', notes: [[165, 0, 0.12], [117, 0.12, 0.24]] },
  late: { wave: 'sine', notes: [[392, 0, 0.14], [294, 0.15, 0.25]] },
  over: { wave: 'triangle', notes: [[523, 0, 0.15], [392, 0.16, 0.15], [330, 0.32, 0.15], [262, 0.48, 0.45]] },
}

let context: AudioContext | null = null
let on = true

/** Call this from a tap or key press. Until then `play` does nothing. */
export function unlock(): void {
  context ??= new AudioContext()
  void context.resume()
}

/** Turns sound on or off, and returns whether it is now on. */
export function toggleSound(): boolean {
  on = !on
  return on
}

/** The higher the streak multiplier, the higher the sound. */
export function play(sound: Sound, multiplier = 1): void {
  if (!context || !on) return
  const { wave, notes } = SOUNDS[sound]
  for (const [pitch, at, length] of notes) {
    const from = context.currentTime + at
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = wave
    oscillator.frequency.value = pitch * 2 ** ((2 * (multiplier - 1)) / 12)
    // A square wave sounds much louder than the others at the same level.
    gain.gain.setValueAtTime(0.0001, from)
    gain.gain.exponentialRampToValueAtTime(wave === 'square' ? 0.07 : 0.2, from + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(from)
    oscillator.stop(from + length)
  }
}
