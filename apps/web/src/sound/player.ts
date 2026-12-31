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
function envelope(audio: AudioContext, at: number, peak: number, attack: number, length: number): GainNode {
  const gain = audio.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(output)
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

function playNote(audio: AudioContext, frequency: number, at: number, volume: number, length: number) {
  // The softer octave above is what makes it a bell rather than a beep.
  for (const [multiple, share] of [
    [1, 1],
    [2.01, 0.3],
  ]) {
    const oscillator = audio.createOscillator()
    oscillator.frequency.value = frequency * multiple
    oscillator.connect(envelope(audio, at, volume * share, 0.008, length / multiple))
    oscillator.start(at)
    oscillator.stop(at + length)
  }
}

/** Stone dragged over stone: noise with everything but the rumble taken out. */
function playDrag(audio: AudioContext, at: number, length: number) {
  const source = audio.createBufferSource()
  source.buffer = noise
  const filter = audio.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(260, at)
  filter.frequency.linearRampToValueAtTime(520, at + length)
  source.connect(filter).connect(envelope(audio, at, 1.8, length * 0.6, length))
  source.start(at)
  source.stop(at + length)
}

const SOUNDS: Record<Sound, (audio: AudioContext, at: number) => void> = {
  // In step with the cards leaving the deck, see HandCard.
  deal: (audio, at) => {
    for (let card = 0; card < 6; card++) playRecording(audio, 'draw', at + card * 0.075, 0.45)
  },
  draw: (audio, at) => playRecording(audio, 'draw', at, 0.4),
  place: (audio, at) => playRecording(audio, 'place', at, 0.9),
  // Follows the stone, which takes half a second to reach its owner, see StoneMarker.
  stone: (audio, at) => {
    playDrag(audio, at, 0.42)
    playRecording(audio, 'stone', at + 0.36, 1, 0.8)
    ;[1318.5, 1976, 2637].forEach((note, index) => playNote(audio, note, at + 0.45 + index * 0.07, 0.07, 0.9))
  },
  turn: (audio, at) => {
    playNote(audio, 659.3, at, 0.16, 0.5)
    playNote(audio, 987.8, at + 0.12, 0.16, 0.8)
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
