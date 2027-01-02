import type { Cue, Sound } from './cues'
import { isMuted } from './muted'

/** Recordings, several of each so that a sound heard all the time does not grate. See LICENSE.txt. */
const FILES = import.meta.glob<string>('./files/*.mp3', { eager: true, query: '?url', import: 'default' })

type Recording = 'place' | 'draw' | 'stone'

const recordings: Record<Recording, AudioBuffer[]> = { place: [], draw: [], stone: [] }
const lastPlayed: Partial<Record<Recording, AudioBuffer>> = {}

let context: AudioContext | null = null
let output: AudioNode
let noise: AudioBuffer

async function load(audio: AudioContext, path: string, url: string) {
  const name = path.match(/(\w+)-\d+\.mp3$/)?.[1] as Recording
  try {
    const data = await (await fetch(url)).arrayBuffer()
    recordings[name].push(await audio.decodeAudioData(data))
  } catch {
    // A sound that fails to load is one that is not heard. The game goes on.
  }
}

/** Created on demand: nothing is downloaded for those who play muted. */
function getContext(): AudioContext | null {
  if (context || typeof AudioContext === 'undefined') return context

  context = new AudioContext()
  const volume = context.createGain()
  volume.gain.value = 0.6
  // Keeps sounds that fall together from distorting.
  volume.connect(context.createDynamicsCompressor()).connect(context.destination)
  output = volume

  noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

  for (const [path, url] of Object.entries(FILES)) void load(context, path, url)
  return context
}

/**
 * Browsers keep a page silent until it is touched. Not `once`: phones also suspend the audio
 * when the page goes to the background.
 */
function wake() {
  if (isMuted()) return
  const audio = getContext()
  if (audio && audio.state !== 'running') void audio.resume().catch(() => {})
}

if (typeof window !== 'undefined') {
  for (const gesture of ['pointerup', 'keydown']) window.addEventListener(gesture, wake)
}

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** A gain that opens at once and fades out, which is all the shape these sounds need. */
function envelope(
  audio: AudioContext,
  at: number,
  peak: number,
  attack: number,
  length: number,
  target = output,
): GainNode {
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(target)
  return gain
}

/** One of the recordings, never the last one again, at a slightly different pitch. */
function playRecording(audio: AudioContext, name: Recording, at: number, volume: number, pitch = 1) {
  const all = recordings[name]
  const choices = all.length > 1 ? all.filter((buffer) => buffer !== lastPlayed[name]) : all
  const buffer = choices[Math.floor(Math.random() * choices.length)]
  if (!buffer) return
  lastPlayed[name] = buffer

  const source = audio.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = pitch * between(0.94, 1.06)
  const gain = audio.createGain()
  gain.gain.value = volume * between(0.85, 1)
  source.connect(gain).connect(output)
  source.start(at)
}

function playNote(
  audio: AudioContext,
  frequency: number,
  at: number,
  volume: number,
  length: number,
  target = output,
) {
  // The softer octave above is what makes it a bell rather than a beep.
  for (const [multiple, share] of [
    [1, 1],
    [2.01, 0.3],
  ]) {
    const oscillator = audio.createOscillator()
    oscillator.frequency.value = frequency * multiple
    oscillator.connect(envelope(audio, at, volume * share, 0.008, length / multiple, target))
    oscillator.start(at)
    oscillator.stop(at + length)
  }
}

type Rush = { type: 'lowpass' | 'bandpass'; from: number; to: number; volume: number; attack: number; length: number }

/** Noise through a filter that slides: stone dragged over stone or a gust. */
function playRush(audio: AudioContext, at: number, { type, from, to, volume, attack, length }: Rush, target = output) {
  const source = audio.createBufferSource()
  source.buffer = noise
  source.loop = true
  const filter = audio.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(from, at)
  filter.frequency.exponentialRampToValueAtTime(to, at + length)
  source.connect(filter).connect(envelope(audio, at, volume, attack, length, target))
  source.start(at)
  source.stop(at + length)
}

/** Notes one after the other, `step` seconds apart, each left to ring. */
function playPhrase(audio: AudioContext, notes: number[], at: number, step: number, volume: number, length: number) {
  notes.forEach((note, index) => playNote(audio, note, at + index * step, volume, length))
}

const HALL_SECONDS = 2.8
const HALL_VOLUME = 0.55

let hallInput: AudioNode | null = null

/** Way into a great hall, whose echo is noise that dies away and darkens. Made on first use. */
function getHall(audio: AudioContext): AudioNode {
  if (hallInput) return hallInput

  const size = Math.floor(audio.sampleRate * HALL_SECONDS)
  const echo = audio.createBuffer(2, size, audio.sampleRate)
  for (const channel of [0, 1]) {
    const samples = echo.getChannelData(channel)
    let smooth = 0
    // The first instants are left silent, which keeps the start of a sound clear.
    for (let i = Math.floor(audio.sampleRate * 0.015); i < size; i++) {
      const progress = i / size
      smooth += (0.5 - 0.42 * progress) * (Math.random() * 2 - 1 - smooth)
      samples[i] = smooth * (1 - progress) ** 2.4
    }
  }

  const input = audio.createGain()
  // Long sounds seem louder than short ones; this evens them out.
  input.gain.value = 0.8
  const reverb = audio.createConvolver()
  reverb.buffer = echo
  const wet = audio.createGain()
  wet.gain.value = HALL_VOLUME
  input.connect(output)
  input.connect(reverb).connect(wet).connect(output)
  hallInput = input
  return input
}

/** Where a throat resonates when it sings "ah", which is what turns a buzz into a voice. */
const VOWEL = [
  { frequency: 650, sharpness: 5, share: 1 },
  { frequency: 1080, sharpness: 8, share: 0.6 },
  { frequency: 2650, sharpness: 10, share: 0.25 },
]

/** Voices that swell from nothing and are cut off at their loudest. */
function playChoir(audio: AudioContext, target: AudioNode, notes: number[], at: number, length: number) {
  const end = at + length
  const swell = audio.createGain()
  swell.gain.setValueAtTime(0.0001, at)
  swell.gain.exponentialRampToValueAtTime(0.066, at + length * 0.45)
  swell.gain.exponentialRampToValueAtTime(0.55, end - 0.015)
  swell.gain.exponentialRampToValueAtTime(0.0001, end)
  swell.connect(target)

  const throat = VOWEL.map(({ frequency, sharpness, share }) => {
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = sharpness
    const gain = audio.createGain()
    gain.gain.value = share
    filter.connect(gain).connect(swell)
    return filter
  })

  for (const note of notes) {
    // Three singers a note, never quite in tune nor trembling together.
    for (const detune of [-9, 0, 8]) {
      const voice = audio.createOscillator()
      voice.type = 'sawtooth'
      voice.detune.value = detune
      voice.frequency.setValueAtTime(note * 0.99, at)
      voice.frequency.exponentialRampToValueAtTime(note, end)
      for (const filter of throat) voice.connect(filter)

      const vibrato = audio.createOscillator()
      vibrato.frequency.value = between(4.6, 5.6)
      const depth = audio.createGain()
      depth.gain.value = 9
      vibrato.connect(depth).connect(voice.detune)

      for (const oscillator of [voice, vibrato]) {
        oscillator.start(at)
        oscillator.stop(end)
      }
    }
  }
}

/** A drum the size of a house, further away than it sounds. */
function playBlow(audio: AudioContext, target: AudioNode, at: number) {
  const length = 1.7
  // Saturated: small speakers have no deep bass, and only its overtones tell it is there.
  const grit = audio.createWaveShaper()
  grit.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 2.4))
  grit.oversample = '4x'
  grit.connect(envelope(audio, at, 0.2, 0.006, length, target))

  const drum = audio.createOscillator()
  drum.frequency.setValueAtTime(194, at)
  drum.frequency.exponentialRampToValueAtTime(33, at + length)
  drum.connect(grit)
  drum.start(at)
  drum.stop(at + length)

  playRush(audio, at, { type: 'lowpass', from: 1800, to: 90, volume: 0.135, attack: 0.004, length: 0.75 }, target)
}

/** In hertz. */
const NOTE = {
  D3: 146.8,
  A3: 220,
  C4: 261.6,
  D4: 293.7,
  Eb4: 311.1,
  F4: 349.2,
  G4: 392,
  Ab4: 415.3,
  A4: 440,
  Bb4: 466.2,
  C5: 523.3,
  D5: 587.3,
  Eb5: 622.3,
  E5: 659.3,
  F5: 698.5,
  G5: 784,
  A5: 880,
  B5: 987.8,
  C6: 1046.5,
  D6: 1174.7,
  E6: 1318.5,
  Fs6: 1480,
  G6: 1568,
  B6: 1975.5,
  C7: 2093,
  E7: 2637,
  B7: 3951,
}

const SOUNDS: Record<Sound, (audio: AudioContext, at: number) => void> = {
  // A tap on glass: heard, but not an alarm.
  tick: (audio, at) => playNote(audio, NOTE.B5, at, 0.1, 0.12),
  // In step with the cards leaving the deck, see HandCard.
  deal: (audio, at) => {
    for (let card = 0; card < 6; card++) playRecording(audio, 'draw', at + card * 0.075, 0.45)
  },
  draw: (audio, at) => playRecording(audio, 'draw', at, 0.4),
  place: (audio, at) => playRecording(audio, 'place', at, 0.9),
  // Follows the stone, which takes half a second to reach its owner, see StoneMarker.
  stone: (audio, at) => {
    playRush(audio, at, { type: 'lowpass', from: 260, to: 520, volume: 1.8, attack: 0.25, length: 0.42 })
    playRecording(audio, 'stone', at + 0.36, 1, 0.8)
  },
  turn: (audio, at) => {
    playPhrase(audio, [NOTE.E5, NOTE.B5], at, 0.12, 0.16, 0.8)
  },
  // Glass: high notes in a quick spill.
  diamond: (audio, at) => playPhrase(audio, [NOTE.B6, NOTE.E7, NOTE.G6, NOTE.B7], at, 0.055, 0.08, 0.7),
  // A gust that rises into a chord left hanging.
  spell: (audio, at) => {
    playRush(audio, at, { type: 'bandpass', from: 300, to: 2600, volume: 0.5, attack: 0.35, length: 0.6 })
    playPhrase(audio, [NOTE.E5, NOTE.B5, NOTE.Fs6], at + 0.3, 0.05, 0.09, 1.3)
  },
  // Something vast wakes up: a far choir swells, stops short and a deep blow answers.
  god: (audio, at) => {
    const hall = getHall(audio)
    const length = 1.2
    playChoir(audio, hall, [NOTE.D3, NOTE.A3, NOTE.D4, NOTE.F4, NOTE.A4], at, length)
    playBlow(audio, hall, at + length + 0.04)
    for (const note of [NOTE.D5, NOTE.A5, NOTE.D6]) playNote(audio, note, at + length + 0.04, 0.05, 1.8, hall)
  },
  // Treasure found: two chords climb, note by note, and open into a third.
  prize: (audio, at) => {
    playPhrase(audio, [NOTE.Ab4, NOTE.C5, NOTE.Eb5, NOTE.Bb4, NOTE.D5, NOTE.F5], at, 0.065, 0.12, 0.35)
    for (const note of [NOTE.C4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6]) playNote(audio, note, at + 0.42, 0.11, 1.5)
    playPhrase(audio, [NOTE.E6, NOTE.G6, NOTE.C7], at + 0.56, 0.08, 0.04, 0.8)
  },
  // Up the major chord, which then rings whole.
  win: (audio, at) => {
    playPhrase(audio, [NOTE.C5, NOTE.E5, NOTE.G5], at, 0.13, 0.16, 0.6)
    for (const note of [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6]) playNote(audio, note, at + 0.42, 0.13, 1.8)
    playPhrase(audio, [NOTE.G6, NOTE.C7, NOTE.E7], at + 0.62, 0.09, 0.05, 1)
  },
  // Down the minor one, softer and slower: a sigh, not a punishment.
  lose: (audio, at) => {
    playPhrase(audio, [NOTE.C5, NOTE.G4, NOTE.Eb4], at, 0.24, 0.13, 1)
    playNote(audio, NOTE.C4, at + 0.76, 0.15, 1.8)
  },
}

/**
 * Plays right now or not at all: with the audio still blocked everything would pile up, to
 * come out at once on the first tap.
 */
export function play(cues: Cue[]) {
  if (isMuted() || !cues.length) return
  const audio = getContext()
  if (audio?.state !== 'running') return
  for (const { sound, delay } of cues) SOUNDS[sound](audio, audio.currentTime + delay)
}
