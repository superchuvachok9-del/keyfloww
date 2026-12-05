import type { SoundProfile } from '../../store'

let audioContext: AudioContext | null = null

function getContext() {
  if (typeof window === 'undefined') return null
  const AudioContextClass = window.AudioContext
  if (!AudioContextClass) return null
  audioContext ??= new AudioContextClass()
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

/** Small synthesized key sounds. No samples, downloads, or external services. */
export function playKeySound(profile: SoundProfile, volume: number) {
  if (volume <= 0) return
  const context = getContext()
  if (!context) return

  const now = context.currentTime
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const filter = context.createBiquadFilter()

  const settings = {
    soft: { frequency: 520, type: 'sine' as OscillatorType, duration: 0.035, peak: 0.12 },
    mechanical: { frequency: 880, type: 'triangle' as OscillatorType, duration: 0.028, peak: 0.16 },
    deep: { frequency: 260, type: 'triangle' as OscillatorType, duration: 0.045, peak: 0.2 },
  }[profile]

  oscillator.type = settings.type
  oscillator.frequency.setValueAtTime(settings.frequency, now)
  oscillator.frequency.exponentialRampToValueAtTime(settings.frequency * 0.72, now + settings.duration)
  filter.type = 'lowpass'
  filter.frequency.value = profile === 'deep' ? 900 : 2400
  gain.gain.setValueAtTime(Math.max(0.0001, volume * settings.peak), now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration)

  oscillator.connect(filter)
  filter.connect(gain)
  gain.connect(context.destination)
  oscillator.start(now)
  oscillator.stop(now + settings.duration)
}

export function playCompletionSound(volume: number) {
  if (volume <= 0) return
  const context = getContext()
  if (!context) return
  const now = context.currentTime
  ;[660, 880].forEach((frequency, index) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    const start = now + index * 0.11
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume * 0.12, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.25)
  })
}
