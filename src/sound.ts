import type { Tool } from './rules'

export type Sound = 'start' | 'right' | 'wrong' | 'late' | 'over' | Tool

/** Pitch in Hz, start and length in seconds. */
type Note = readonly [pitch: number, at: number, length: number]

const SOUNDS: Record<Sound, { wave: OscillatorType; notes: readonly Note[] }> = {
  start: { wave: 'triangle', notes: [[330, 0, 0.1], [440, 0.1, 0.1], [660, 0.2, 0.2]] },
  right: { wave: 'triangle', notes: [[523, 0, 0.09], [784, 0.08, 0.18]] },
  wrong: { wave: 'square', notes: [[165, 0, 0.12], [117, 0.12, 0.24]] },
  late: { wave: 'sine', notes: [[392, 0, 0.14], [294, 0.15, 0.25]] },
  over: { wave: 'triangle', notes: [[523, 0, 0.15], [392, 0.16, 0.15], [330, 0.32, 0.15], [262, 0.48, 0.45]] },
  net: { wave: 'sine', notes: [[880, 0, 0.07], [660, 0.06, 0.07], [495, 0.12, 0.1]] },
  drill: { wave: 'sawtooth', notes: [[110, 0, 0.06], [124, 0.06, 0.06], [110, 0.12, 0.06], [124, 0.18, 0.1]] },
  lamp: { wave: 'sine', notes: [[1319, 0, 0.06], [1760, 0.06, 0.2]] },
  wall: { wave: 'square', notes: [[98, 0, 0.08], [73, 0.08, 0.16]] },
  blast: { wave: 'sawtooth', notes: [[196, 0, 0.08], [131, 0.07, 0.1], [82, 0.16, 0.18]] },
  hose: { wave: 'triangle', notes: [[988, 0, 0.05], [1175, 0.05, 0.05], [932, 0.1, 0.05], [1109, 0.15, 0.08]] },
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

/** The higher the streak multiplier, the higher the sound. `wait` is in ms. */
export function play(sound: Sound, multiplier = 1, wait = 0): void {
  if (!context || !on) return
  const { wave, notes } = SOUNDS[sound]
  for (const [pitch, at, length] of notes) {
    const from = context.currentTime + wait / 1000 + at
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = wave
    oscillator.frequency.value = pitch * 2 ** ((2 * (multiplier - 1)) / 12)
    // Square and sawtooth waves sound much louder than the others at the same level.
    gain.gain.setValueAtTime(0.0001, from)
    gain.gain.exponentialRampToValueAtTime(wave === 'square' || wave === 'sawtooth' ? 0.07 : 0.2, from + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, from + length)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(from)
    oscillator.stop(from + length)
  }
}
