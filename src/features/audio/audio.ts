import { unzipSync } from 'fflate'
import type { SoundProfile } from '../../store'

type PackConfig = { name?: string; author?: string; audio_file?: string; definitions?: Record<string, { timing?: number[][] }> }
type StoredPack = { id: string; zip: ArrayBuffer; name: string; author: string }
type LoadedPack = { id: string; name: string; author: string; buffer: AudioBuffer; definitions: Record<string, number[][]> }
export type SoundPackInfo = { id: string; name: string; author: string; keys: number }

let context: AudioContext | null = null
let activePack: LoadedPack | null = null

function getAudioContext() {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  try {
    context ??= new window.AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => undefined)
    return context
  } catch {
    return null
  }
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('keyflow-audio', 1)
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('packs')) request.result.createObjectStore('packs') }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}
async function requestDb<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('packs', mode)
      const request = action(tx.objectStore('packs'))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
async function storePack(pack: StoredPack) {
  await requestDb('readwrite', store => store.put(pack, 'pack:' + pack.id))
  await requestDb('readwrite', store => store.put(pack.id, 'activeId'))
}
async function getActiveStoredPack(): Promise<StoredPack | null> {
  const activeId = await requestDb<string | undefined>('readonly', store => store.get('activeId'))
  if (activeId) return (await requestDb<StoredPack | undefined>('readonly', store => store.get('pack:' + activeId))) ?? null
  const legacy = await requestDb<StoredPack | null>('readonly', store => store.get('active'))
  if (!legacy) return null
  const migrated = { ...legacy, id: legacy.id || 'legacy-pack' }
  await storePack(migrated)
  await requestDb('readwrite', store => store.delete('active'))
  return migrated
}
async function getAllStoredPacks(): Promise<StoredPack[]> {
  const keys = await requestDb<IDBValidKey[]>('readonly', store => store.getAllKeys())
  const packKeys = keys.filter(key => typeof key === 'string' && key.startsWith('pack:'))
  const packs = await Promise.all(packKeys.map(key => requestDb<StoredPack | undefined>('readonly', store => store.get(key))))
  return packs.filter((pack): pack is StoredPack => Boolean(pack))
}
async function decodePack(zipBytes: Uint8Array, id: string): Promise<LoadedPack> {
  if (zipBytes.byteLength > 50 * 1024 * 1024) throw new Error('ZIP слишком большой (максимум 50 МБ)')
  const files = unzipSync(zipBytes)
  const totalSize = Object.values(files).reduce((sum, file) => sum + file.byteLength, 0)
  if (totalSize > 100 * 1024 * 1024) throw new Error('Распакованный пак превышает 100 МБ')
  const configEntry = files['config.json'] ?? Object.entries(files).find(([name]) => name.endsWith('/config.json'))?.[1]
  if (!configEntry || configEntry.byteLength > 2 * 1024 * 1024) throw new Error('В архиве не найден корректный config.json')
  let config: PackConfig
  try { config = JSON.parse(new TextDecoder().decode(configEntry)) as PackConfig }
  catch { throw new Error('Не удалось прочитать config.json') }
  if (!config.audio_file || !config.definitions || typeof config.definitions !== 'object') throw new Error('Архив не похож на звуковой пак Mechvibes')
  const audioName = config.audio_file.replace(/\\/g, '/')
  const baseName = audioName.split('/').pop() || audioName
  const audioEntry = files[audioName] ?? files[baseName] ?? Object.entries(files).find(([name]) => name.endsWith('/' + baseName))?.[1]
  if (!audioEntry) throw new Error('Не найден аудиофайл: ' + config.audio_file)
  const audioContext = getAudioContext()
  if (!audioContext) throw new Error('Web Audio API недоступен в этом браузере')
  const bytes = audioEntry.buffer.slice(audioEntry.byteOffset, audioEntry.byteOffset + audioEntry.byteLength) as ArrayBuffer
  const buffer = await audioContext.decodeAudioData(bytes)
  const definitions: Record<string, number[][]> = {}
  for (const [code, definition] of Object.entries(config.definitions)) {
    const timings = definition.timing
    if (!Array.isArray(timings)) continue
    const valid = timings.filter(pair => Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1]) && pair[0] >= 0 && pair[1] > pair[0] && pair[0] < buffer.duration * 1000)
      .map(pair => [pair[0], Math.min(pair[1], buffer.duration * 1000)])
      .filter(pair => pair[1] > pair[0])
    if (valid.length) definitions[code] = valid
  }
  if (!Object.keys(definitions).length) throw new Error('В паке нет корректных определений клавиш')
  return { id, name: config.name || 'Custom keyboard', author: config.author || 'Unknown', buffer, definitions }
}
function toInfo(pack: LoadedPack | StoredPack): SoundPackInfo {
  return { id: pack.id, name: pack.name, author: pack.author, keys: 'definitions' in pack ? Object.keys(pack.definitions).length : 0 }
}
export async function importSoundPack(file: File): Promise<SoundPackInfo> {
  if (!file.name.toLowerCase().endsWith('.zip')) throw new Error('Выбери ZIP-архив звукового пака')
  if (file.size > 50 * 1024 * 1024) throw new Error('ZIP слишком большой (максимум 50 МБ)')
  const zip = await file.arrayBuffer()
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : 'pack-' + Date.now() + '-' + Math.random().toString(36).slice(2)
  const loaded = await decodePack(new Uint8Array(zip), id)
  await storePack({ id, zip, name: loaded.name, author: loaded.author })
  activePack = loaded
  return toInfo(loaded)
}
export async function loadSavedSoundPack(): Promise<SoundPackInfo | null> {
  try {
    const saved = await getActiveStoredPack()
    if (!saved) { activePack = null; return null }
    activePack = await decodePack(new Uint8Array(saved.zip), saved.id)
    return toInfo(activePack)
  } catch { activePack = null; return null }
}
export async function listSoundPacks(): Promise<SoundPackInfo[]> {
  return (await getAllStoredPacks()).map(pack => toInfo(pack))
}
export async function activateSoundPack(id: string): Promise<SoundPackInfo> {
  const saved = await requestDb<StoredPack | undefined>('readonly', store => store.get('pack:' + id))
  if (!saved) throw new Error('Звуковой пак не найден')
  const loaded = await decodePack(new Uint8Array(saved.zip), saved.id)
  await requestDb('readwrite', store => store.put(saved.id, 'activeId'))
  activePack = loaded
  return toInfo(loaded)
}
export async function removeSoundPack(id?: string) {
  const target = id || activePack?.id
  if (!target) return
  const activeId = await requestDb<string | undefined>('readonly', store => store.get('activeId'))
  await requestDb('readwrite', store => store.delete('pack:' + target))
  if (activeId === target) {
    const remaining = (await getAllStoredPacks())[0]
    if (remaining) {
      await requestDb('readwrite', store => store.put(remaining.id, 'activeId'))
      activePack = await decodePack(new Uint8Array(remaining.zip), remaining.id)
    } else {
      await requestDb('readwrite', store => store.delete('activeId'))
      activePack = null
    }
  }
}
export function getActiveSoundPack(): SoundPackInfo | null { return activePack ? toInfo(activePack) : null }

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
  oscillator.connect(gain); gain.connect(audioContext.destination)
  oscillator.start(now); oscillator.stop(now + settings.duration)
}
export function playTypingKeySound(code: string, profile: SoundProfile, volume: number) {
  if (volume <= 0) return
  const audioContext = getAudioContext()
  const timings = activePack?.definitions[code]
  if (activePack && audioContext && timings?.length) {
    const [startMs, endMs] = timings[Math.floor(Math.random() * timings.length)]
    const source = audioContext.createBufferSource()
    const gain = audioContext.createGain()
    source.buffer = activePack.buffer
    gain.gain.value = Math.max(0, Math.min(1, volume))
    source.connect(gain); gain.connect(audioContext.destination)
    const start = startMs / 1000
    const length = Math.min((endMs - startMs) / 1000, activePack.buffer.duration - start)
    if (length > 0) source.start(0, start, length)
    return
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
    oscillator.type = 'sine'; oscillator.frequency.value = frequency
    const start = now + index * 0.11
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume * 0.12, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24)
    oscillator.connect(gain); gain.connect(audioContext.destination)
    oscillator.start(start); oscillator.stop(start + 0.25)
  })
}
