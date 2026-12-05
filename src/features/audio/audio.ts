import { unzipSync } from 'fflate'
import type { SoundProfile } from '../../store'

type PackConfig = { name?: string; author?: string; audio_file?: string; definitions?: Record<string, { timing?: number[][] }> }
type StoredPack = { zip: ArrayBuffer; name: string; author: string }
type LoadedPack = { name: string; author: string; buffer: AudioBuffer; definitions: Record<string, number[][]> }

let context: AudioContext | null = null
let activePack: LoadedPack | null = null

function getAudioContext() {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  context ??= new window.AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('keyflow-audio', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('packs')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function saveStoredPack(pack: StoredPack) {
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('packs', 'readwrite')
    tx.objectStore('packs').put(pack, 'active')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
async function readStoredPack(): Promise<StoredPack | null> {
  const db = await openDatabase()
  const result = await new Promise<StoredPack | null>((resolve, reject) => {
    const request = db.transaction('packs', 'readonly').objectStore('packs').get('active')
    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(request.error)
  })
  db.close()
  return result
}
async function clearStoredPack() {
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('packs', 'readwrite')
    tx.objectStore('packs').delete('active')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}
async function decodePack(zipBytes: Uint8Array): Promise<LoadedPack> {
  const files = unzipSync(zipBytes)
  const configEntry = files['config.json']
  if (!configEntry) throw new Error('В архиве не найден config.json')
  const config = JSON.parse(new TextDecoder().decode(configEntry)) as PackConfig
  if (!config.audio_file || !config.definitions || typeof config.definitions !== 'object') throw new Error('config.json не похож на звуковой пак Mechvibes')
  const audioEntry = files[config.audio_file] ?? files[config.audio_file.replace(/^.*\//, '')]
  if (!audioEntry) throw new Error(`Не найден аудиофайл: ${config.audio_file}`)
  const audioContext = getAudioContext()
  if (!audioContext) throw new Error('Web Audio API недоступен в этом браузере')
  const audioBytes = audioEntry.buffer.slice(audioEntry.byteOffset, audioEntry.byteOffset + audioEntry.byteLength) as ArrayBuffer
  const buffer = await audioContext.decodeAudioData(audioBytes)
  const definitions: Record<string, number[][]> = {}
  for (const [code, definition] of Object.entries(config.definitions)) {
    const timings = definition.timing
    if (!Array.isArray(timings)) continue
    const valid = timings.filter((pair) => Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1]) && pair[1] > pair[0])
    if (valid.length) definitions[code] = valid
  }
  if (!Object.keys(definitions).length) throw new Error('В паке нет корректных определений клавиш')
  return { name: config.name || 'Custom keyboard', author: config.author || 'Unknown', buffer, definitions }
}
export async function importSoundPack(file: File) {
  if (!file.name.toLowerCase().endsWith('.zip')) throw new Error('Выбери ZIP-архив звукового пака')
  const zip = await file.arrayBuffer()
  const loaded = await decodePack(new Uint8Array(zip))
  await saveStoredPack({ zip, name: loaded.name, author: loaded.author })
  activePack = loaded
  return { name: loaded.name, author: loaded.author, keys: Object.keys(loaded.definitions).length }
}
export async function loadSavedSoundPack() {
  try {
    const saved = await readStoredPack()
    if (!saved) return null
    activePack = await decodePack(new Uint8Array(saved.zip))
    return { name: activePack.name, author: activePack.author, keys: Object.keys(activePack.definitions).length }
  } catch {
    activePack = null
    return null
  }
}
export async function removeSoundPack() {
  activePack = null
  await clearStoredPack()
}
export function getActiveSoundPack() {
  return activePack ? { name: activePack.name, author: activePack.author, keys: Object.keys(activePack.definitions).length } : null
}
function playSynth(profile: SoundProfile, volume: number) {
  const audioContext = getAudioContext()
  if (!audioContext || volume <= 0) return
  const now = audioContext.currentTime
  const oscillator = audioContext.createOscillator()
  const gain = audioContext.createGain()
  const settings = {
    soft: { frequency: 520, type: 'sine' as OscillatorType, duration: 0.035, peak: 0.12 },
    mechanical: { frequency: 880, type: 'triangle' as OscillatorType, duration: 0.028, peak: 0.16 },
    deep: { frequency: 260, type: 'triangle' as OscillatorType, duration: 0.045, peak: 0.2 },
  }[profile]
  oscillator.type = settings.type
  oscillator.frequency.setValueAtTime(settings.frequency, now)
  oscillator.frequency.exponentialRampToValueAtTime(settings.frequency * 0.72, now + settings.duration)
  gain.gain.setValueAtTime(Math.max(0.0001, volume * settings.peak), now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration)
  oscillator.connect(gain)
  gain.connect(audioContext.destination)
  oscillator.start(now)
  oscillator.stop(now + settings.duration)
}
export function playTypingKeySound(code: string, profile: SoundProfile, volume: number) {
  if (volume <= 0) return
  const audioContext = getAudioContext()
  if (activePack && audioContext) {
    const timings = activePack.definitions[code] ?? activePack.definitions.Space
    if (timings?.length) {
      const [startMs, endMs] = timings[Math.floor(Math.random() * timings.length)]
      const source = audioContext.createBufferSource()
      const gain = audioContext.createGain()
      source.buffer = activePack.buffer
      gain.gain.value = volume
      source.connect(gain)
      gain.connect(audioContext.destination)
      const start = startMs / 1000
      const length = Math.min((endMs - startMs) / 1000, activePack.buffer.duration - start)
      if (length > 0) source.start(0, start, length)
      return
    }
  }
  playSynth(profile, volume)
}
export function playCompletionSound(volume: number) {
  const audioContext = getAudioContext()
  if (!audioContext || volume <= 0) return
  const now = audioContext.currentTime
  ;[660, 880].forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator()
    const gain = audioContext.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    const start = now + index * 0.11
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume * 0.12, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24)
    oscillator.connect(gain)
    gain.connect(audioContext.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.25)
  })
}
