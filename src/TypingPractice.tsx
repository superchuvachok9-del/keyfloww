import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Check, Clock3, Crosshair, RotateCcw, Target, Trophy, Zap, Flag, Volume2, X, Play, Upload, Trash2, Music2 } from 'lucide-react'
import { useAppStore, type Language, type SoundProfile } from './store'
import { activateSoundPack, getActiveSoundPack, importSoundPack, listSoundPacks, loadSavedSoundPack, playCompletionSound, playTypingKeySound, removeSoundPack, type SoundPackInfo } from './features/audio/audio'

type Props = { language: Language; onBack: () => void }
type Duration = 15 | 30 | 60
type Mode = 'timed' | 'passage'

const passages: Record<Language, string[]> = {
  ru: [
    'На краю старого города стояла мастерская часовщика. Каждое утро он открывал деревянные ставни, протирал стекло витрины и заводил часы, которые давно перестали показывать точное время. Он говорил, что даже остановившийся механизм хранит память о движении.',
    'Утро началось с тихого дождя. Капли скользили по листьям, собирались на перилах и падали в маленькие лужи. Улица постепенно просыпалась: открывалась булочная, проезжал первый автобус, а из окна второго этажа доносилась негромкая музыка.',
    'Путешественник долго шёл вдоль реки, пока тропа не вывела его к деревянному мосту. За мостом начинался лес, полный незнакомых звуков. Он остановился, прислушался и понял, что спешить сегодня совершенно некуда.',
    'В библиотеке пахло бумагой, деревом и немного пылью. Между высокими стеллажами стояли удобные кресла, а на широком подоконнике лежала раскрытая книга. Солнечный луч медленно двигался по странице, словно тоже пытался прочитать историю.',
    'Маленькая мастерская занимала комнату под самой крышей. На столе лежали инструменты, цветные нити и несколько незаконченных моделей. Хозяин любил создавать вещи, которым находилось применение в самых неожиданных местах.',
    'Когда поезд вышел из тоннеля, за окном показались широкие поля. Небо было чистым, вдали виднелись холмы, а вдоль железной дороги тянулись ряды молодых деревьев. Пассажиры ненадолго отложили телефоны и посмотрели на пейзаж.',
    'В старом саду росла яблоня с широкой кроной. Летом под ней прятались от жары, осенью собирали плоды, а зимой дети рассматривали узоры на ветках. Дерево менялось вместе с годом, но оставалось привычным центром двора.',
    'Архивариус нашёл на верхней полке тонкую тетрадь без названия. На страницах были аккуратные рисунки мостов, башен и улиц, которых уже не существовало. Он понял, что держит в руках не просто записи, а карту исчезнувшего города.',
    'Море было спокойным, и небольшая лодка легко скользила по воде. Рыбак проверил сеть, поправил верёвку и посмотрел на горизонт. День обещал быть длинным, но он не торопился: в этом и заключалась привычная радость его работы.',
    'В научной лаборатории царила сосредоточенная тишина. На экране медленно появлялись линии графика, а исследователь записывал результаты наблюдений. Маленькое открытие редко происходит внезапно. Чаще оно рождается из множества внимательных попыток.',
    'На городской площади установили новые фонари. Вечером их мягкий свет отражался в мокрой брусчатке, а возле фонтана собирались прохожие. Кто-то возвращался домой, кто-то назначал встречу, а кто-то просто наслаждался прохладным воздухом.',
    'Высоко в горах тропа становилась всё уже. Путники делали короткие остановки, пили воду и проверяли карту. За каждым поворотом открывался новый вид: каменные склоны, дальние вершины и облака, плывущие почти на уровне глаз.',
    'В комнате стоял старый радиоприёмник. По вечерам дедушка настраивал его на волну с классической музыкой. Иногда сигнал пропадал, иногда появлялся шум, но мелодия всё равно наполняла дом особенным уютом.',
    'Садовница посадила семена в небольшие глиняные горшки. Она подписала каждый, проверила влажность земли и поставила горшки ближе к окну. Через несколько дней показались первые ростки, и обычное утро стало немного радостнее.',
    'В мастерской художника стоял большой холст. На нём пока были только несколько линий и пятен краски. Художник не пытался закончить работу за один вечер. Он знал, что хорошая картина складывается постепенно, слой за слоем.',
    'Ночной город выглядел совсем иначе, чем днём. В окнах домов горел тёплый свет, редкие машины проезжали по пустым улицам, а витрины отражали фонари. Даже знакомые места казались частью новой истории.',
    'Мальчик собрал небольшой телескоп из готовых деталей. Сначала он долго настраивал резкость, затем увидел лунные кратеры и позвал родителей. В тот вечер обычный балкон превратился для семьи в маленькую обсерваторию.',
    'Ветер принёс запах свежего хлеба из соседней пекарни. У дверей уже стояли люди с бумажными пакетами, а пекарь доставал из печи новую партию булочек. Казалось, весь квартал просыпался благодаря этому простому утреннему ритуалу.',
    'На берегу озера лежали гладкие камни. Вода тихо касалась песка, а над камышами кружили стрекозы. Путник сел на скамью и несколько минут просто наблюдал за отражением облаков, не пытаясь никуда спешить.',
    'Инженер проверил чертёж ещё раз и заметил небольшую неточность. Он исправил линию, пересчитал размеры и только после этого передал документ команде. Внимание к деталям часто экономит гораздо больше времени, чем поспешность.'
  ],
  en: [
    'At the edge of the old town stood a little clockmaker\'s shop. Each morning he opened the wooden shutters, cleaned the window, and wound the clocks that no longer kept perfect time. He believed that even a silent mechanism remembered movement.',
    'The morning began with a gentle rain. Drops slid from the leaves, gathered on the railings, and fell into shallow puddles. The street slowly woke up: the bakery opened, the first bus passed, and quiet music drifted from an upstairs window.',
    'A traveler followed the river until the path led to a wooden bridge. Beyond it waited a forest filled with unfamiliar sounds. He stopped, listened carefully, and realized that there was no reason to hurry today.',
    'The library smelled of paper, polished wood, and a little dust. Comfortable chairs stood between tall shelves, while an open book rested on the wide windowsill. A beam of sunlight moved across the page as if it were reading too.',
    'A small workshop occupied a room beneath the roof. Tools, colored threads, and unfinished models covered the table. Its owner enjoyed making useful objects, especially those that found a purpose in unexpected places.',
    'When the train left the tunnel, wide fields appeared beyond the window. The sky was clear, hills stood in the distance, and young trees followed the railway. Passengers put away their phones for a moment and watched the landscape.',
    'An old apple tree grew in the garden, spreading its branches over the yard. People rested beneath it in summer, gathered fruit in autumn, and admired the frost on its branches in winter. The tree changed with the seasons but remained familiar.',
    'The archivist found a thin notebook on the highest shelf. Its pages held careful drawings of bridges, towers, and streets that no longer existed. He understood that he had discovered more than a collection of notes.',
    'The sea was calm, and a small boat moved easily across the water. The fisherman checked his net, adjusted a rope, and looked toward the horizon. The day promised to be long, but he had learned not to rush.',
    'The research laboratory was quiet and focused. Lines slowly appeared on the screen while the scientist recorded each observation. A small discovery rarely happens all at once. More often, it grows from many patient attempts.',
    'New lamps had been installed in the town square. In the evening their gentle light reflected on the wet stones, and people gathered near the fountain. Some were going home, some were meeting friends, and others simply enjoyed the cool air.',
    'High in the mountains, the path became narrow. The hikers stopped for water and checked their map. Every turn revealed another view: rocky slopes, distant peaks, and clouds drifting almost at eye level.',
    'An old radio stood in the living room. In the evenings, grandfather tuned it to a station playing classical music. Sometimes the signal faded, sometimes a little noise appeared, but the melody still filled the house with warmth.',
    'The gardener placed seeds in small clay pots. She labeled each one, checked the soil, and moved the pots closer to the window. A few days later, the first green shoots appeared and made an ordinary morning feel special.',
    'A large canvas stood in the artist\'s studio. It held only a few lines and patches of color. The artist did not expect to finish the work in one evening. A good painting, he knew, was built slowly, layer by layer.',
    'The city looked different at night. Warm lights glowed in apartment windows, a few cars crossed empty streets, and shop windows reflected the lamps. Familiar places seemed to belong to a brand new story.',
    'A boy assembled a small telescope from a kit. He spent a long time adjusting the focus, then spotted the craters of the Moon and called his parents. That evening, an ordinary balcony became a tiny observatory.',
    'The wind carried the smell of fresh bread from the bakery nearby. People were already waiting by the door with paper bags while the baker brought out another tray. The whole neighborhood seemed to wake up with that simple morning ritual.',
    'Smooth stones rested along the lake shore. Water touched the sand, and dragonflies circled above the reeds. The traveler sat on a bench and watched clouds move across the reflection, without trying to hurry anywhere.',
    'The engineer checked the drawing once more and noticed a small mistake. She corrected the line, checked the measurements, and only then sent the document to the team. Attention to detail often saves more time than rushing.',
    'A quiet village stood between a forest and a wide meadow. Every house had a garden, every path had a name, and neighbors greeted one another on their way to the market. Visitors often remembered the village for its calm rhythm.'
  ],
}

const labels = {
  ru: {
    eyebrow: 'ТРЕНИРОВКА ПЕЧАТИ', title: 'Поймай свой ритм.',
    subtitle: 'Выбери формат тренировки и печатай в комфортном темпе.',
    time: 'ВРЕМЯ', accuracy: 'ТОЧНОСТЬ', speed: 'СКОРОСТЬ', errors: 'ОШИБКИ',
    placeholder: 'Начни печатать здесь...', start: 'Кликни сюда и начни печатать',
    reset: 'Заново', completed: 'Отличная работа!', result: 'Результат тренировки',
    finish: 'Текст пройден', retry: 'Следующий текст', back: 'К обзору',
    correct: 'верно', wrong: 'ошибки', chooseTime: 'ДЛИТЕЛЬНОСТЬ',
    seconds: 'сек', timed: 'На время', passageMode: 'До конца текста',
    hintTimed: 'Таймер запустится автоматически после первого символа.',
    hintPassage: 'Время начнёт считаться с первого символа. Закончи текст или нажми «Завершить».',
    finishButton: 'Завершить', elapsed: 'Затрачено', characters: 'СИМВОЛЫ',
    empty: 'Результат появится здесь после тренировки.',
    sound: 'Звук клавиатуры', importPack: 'Импортировать ZIP', removePack: 'Убрать пак', noPack: 'Используются встроенные звуки', packReady: 'Активный звуковой пак', importError: 'Не удалось импортировать архив', stop: 'Пауза', resume: 'Продолжить', stopped: 'Тренировка на паузе', stoppedHint: 'Время остановлено. Можешь продолжить с того же места или начать заново.',
  },
  en: {
    eyebrow: 'TYPING SESSION', title: 'Find your flow.',
    subtitle: 'Choose a session type and type at your own pace.',
    time: 'TIME', accuracy: 'ACCURACY', speed: 'SPEED', errors: 'ERRORS',
    placeholder: 'Start typing here...', start: 'Click here and start typing',
    reset: 'Reset', completed: 'Nicely done!', result: 'Session results',
    finish: 'Passage completed', retry: 'Next passage', back: 'Back to overview',
    correct: 'correct', wrong: 'mistakes', chooseTime: 'DURATION',
    seconds: 'sec', timed: 'Timed', passageMode: 'Full passage',
    hintTimed: 'The timer starts automatically with your first character.',
    hintPassage: 'The clock starts with your first character. Finish the text or press “Finish”.',
    finishButton: 'Finish', elapsed: 'Elapsed', characters: 'CHARACTERS',
    empty: 'Your result will appear here after your session.',
    sound: 'Keyboard sound', importPack: 'Import ZIP pack', removePack: 'Remove pack', noPack: 'Using built-in sounds', packReady: 'Active sound pack', importError: 'Could not import archive', stop: 'Pause', resume: 'Resume', stopped: 'Session paused', stoppedHint: 'The timer is paused. Resume from where you left off or start over.',
  },
}

const shufflePassages = (length: number, avoid = -1) => {
  const values = Array.from({ length }, (_, index) => index)
  for (let index = values.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[values[index], values[swap]] = [values[swap], values[index]]
  }
  if (values.length > 1 && values[0] === avoid) [values[0], values[1]] = [values[1], values[0]]
  return values
}

const formatTime = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

type SessionRecord = {
  date: string
  language: Language
  mode: Mode
  duration: number
  wpm: number
  accuracy: number
  errors: number
  characters: number
}

function saveSession(record: SessionRecord) {
  try {
    const raw = window.localStorage.getItem('keyflow-sessions')
    const parsed: unknown = raw ? JSON.parse(raw) : []
    const previous = Array.isArray(parsed) ? parsed : []
    window.localStorage.setItem('keyflow-sessions', JSON.stringify([record, ...previous]))
    window.dispatchEvent(new Event('keyflow-session-saved'))
  } catch {
    // Storage can be disabled or full; never interrupt the completed session.
  }
}

export default function TypingPractice({ language, onBack }: Props) {
  const t = labels[language]
  const { practiceLanguage, setPracticeLanguage, soundEnabled, setSoundEnabled, soundProfile, setSoundProfile, soundVolume, setSoundVolume } = useAppStore()
  const contentLanguage = practiceLanguage
  const [mode, setMode] = useState<Mode>('timed')
  const [duration, setDuration] = useState<Duration>(30)
  const [typed, setTyped] = useState('')
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [stopped, setStopped] = useState(false)
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false)
  const [soundPack, setSoundPack] = useState(getActiveSoundPack())
  const [soundPacks, setSoundPacks] = useState<SoundPackInfo[]>([])
  const [soundPackBusy, setSoundPackBusy] = useState(false)
  const [soundPackError, setSoundPackError] = useState('')
  const soundPackInputRef = useRef<HTMLInputElement>(null)
  const [passageOrder, setPassageOrder] = useState(() => shufflePassages(passages[practiceLanguage].length))
  const [passageIndex, setPassageIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [finishElapsed, setFinishElapsed] = useState<number | null>(null)
  const [errors, setErrors] = useState(0)
  const [totalTyped, setTotalTyped] = useState(0)
  const startedAtRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const savedRef = useRef(false)
  useEffect(() => {
    let mounted = true
    void Promise.all([loadSavedSoundPack(), listSoundPacks()])
      .then(([active, packs]) => {
        if (!mounted) return
        setSoundPack(active)
        setSoundPacks(packs)
      })
      .catch(() => {
        if (!mounted) return
        setSoundPack(null)
        setSoundPacks([])
      })
    return () => { mounted = false }
  }, [])

  const passage = useMemo(() => passages[contentLanguage][passageOrder[passageIndex] % passages[contentLanguage].length], [contentLanguage, passageOrder, passageIndex])

  // WPM is based on all correctly entered keystrokes across every passage in the session.
  // This is important in timed mode, where the passage changes several times.
  const accuracy = totalTyped ? Math.round((Math.max(0, totalTyped - errors) / totalTyped) * 100) : 100
  const finalElapsed = finishElapsed ?? elapsed
  const speed = finalElapsed > 0 ? Math.round((Math.max(0, totalTyped - errors) / 5) / (finalElapsed / 60)) : 0
  const progress = Math.min(100, (typed.length / passage.length) * 100)
  const timeValue = mode === 'timed'
    ? `${Math.max(0, duration - Math.floor(elapsed))}`
    : formatTime(elapsed)

  const stopSession = () => {
    if (!running) return
    if (startedAtRef.current !== null) {
      const seconds = (Date.now() - startedAtRef.current) / 1000
      setElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
    }
    setRunning(false)
    setStopped(true)
    inputRef.current?.blur()
  }

  const resumeSession = () => {
    if (!stopped || completed) return
    // Rebase the clock so paused time is excluded from the session.
    startedAtRef.current = Date.now() - elapsed * 1000
    setStopped(false)
    setRunning(true)
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  const finishSession = () => {
    if (completed || !startedAtRef.current) return
    const seconds = Math.max(1, (Date.now() - startedAtRef.current) / 1000)
    setFinishElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
    setElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
    setRunning(false)
    setCompleted(true)
    if (soundEnabled) playCompletionSound(soundVolume)
  }

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      if (startedAtRef.current === null) return
      const seconds = (Date.now() - startedAtRef.current) / 1000
      if (mode === 'timed' && seconds >= duration) {
        setElapsed(duration)
        setFinishElapsed(duration)
        setRunning(false)
        setCompleted(true)
        if (soundEnabled) playCompletionSound(soundVolume)
      } else {
        setElapsed(seconds)
      }
    }, 200)
    return () => window.clearInterval(timer)
  }, [running, mode, duration, soundEnabled, soundVolume])

  useEffect(() => {
    if (!completed || savedRef.current || totalTyped === 0) return
    savedRef.current = true
    saveSession({
      date: new Date().toISOString(),
      language: contentLanguage,
      mode,
      duration: finalElapsed,
      wpm: speed,
      accuracy,
      errors,
      characters: totalTyped,
    })
  }, [completed, totalTyped, language, mode, finalElapsed, speed, accuracy, errors])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const changeContentLanguage = (nextLanguage: Language) => {
    if (running || completed || stopped) return
    setPracticeLanguage(nextLanguage)
    setPassageOrder(shufflePassages(passages[nextLanguage].length))
    setPassageIndex(0)
    setTyped('')
    setElapsed(0)
    setFinishElapsed(null)
    setErrors(0)
    setTotalTyped(0)
    startedAtRef.current = null
    savedRef.current = false
  }

  const reset = (nextPassage = false) => {
    if (nextPassage) {
      if (passageIndex + 1 >= passageOrder.length) {
        setPassageOrder(shufflePassages(passages[contentLanguage].length, passageOrder[passageIndex]))
        setPassageIndex(0)
      } else {
        setPassageIndex((value) => value + 1)
      }
    }
    setTyped('')
    setElapsed(0)
    setFinishElapsed(null)
    setErrors(0)
    setTotalTyped(0)
    startedAtRef.current = null
    setRunning(false)
    setCompleted(false)
    setStopped(false)
    savedRef.current = false
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  const changeMode = (nextMode: Mode) => {
    if (running || completed) return
    setMode(nextMode)
    reset(false)
  }

  const changeDuration = (value: Duration) => {
    setDuration(value)
    reset(false)
  }

  const handleChange = (value: string) => {
    if (completed || stopped) return
    const next = value.slice(0, passage.length)
    let common = 0
    while (common < typed.length && common < next.length && typed[common] === next[common]) common++
    const added = next.slice(common)
    if (added.length) {
      setTotalTyped((count) => count + added.length)
      setErrors((count) => count + [...added].filter((char, index) => char !== passage[common + index]).length)
    }
    setTyped(next)
    if (next.length > 0 && !startedAtRef.current) {
      startedAtRef.current = Date.now()
      setRunning(true)
    }
    if (next.length >= passage.length) {
      if (mode === 'timed') {
        // Timed sessions should keep going instead of ending after the first short passage.
        setTyped('')
        if (passageIndex + 1 >= passageOrder.length) {
          setPassageOrder(shufflePassages(passages[contentLanguage].length, passageOrder[passageIndex]))
          setPassageIndex(0)
        } else {
          setPassageIndex((value) => value + 1)
        }
        window.requestAnimationFrame(() => inputRef.current?.focus())
        return
      }

      const seconds = startedAtRef.current === null ? 1 : Math.max(1, (Date.now() - startedAtRef.current) / 1000)
      setFinishElapsed(seconds)
      setElapsed(seconds)
      setRunning(false)
      setCompleted(true)
      if (soundEnabled) playCompletionSound(soundVolume)
    }
  }

  return (
    <motion.div className="practice-page" initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div className="practice-heading">
        <div>
          <div className="eyebrow"><span className="status-dot" /> {t.eyebrow}</div>
          <h1>{t.title}</h1>
          <p>{t.subtitle}</p>
        </div>
        <button className="practice-back" onClick={onBack}><ArrowLeft size={15} /> {t.back}</button>
      </div>

      <div className="practice-controls">
        <div className="session-options">
          <div className="practice-preferences">
            <label className="preference-select">
              <span>{language === 'ru' ? 'ЯЗЫК ТЕКСТА' : 'TEXT LANGUAGE'}</span>
              <select value={practiceLanguage} disabled={running || completed || stopped} onChange={(event) => changeContentLanguage(event.target.value as Language)}>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </label>
            <div className="sound-settings-wrap">
              <button className={soundSettingsOpen ? 'sound-settings-button active' : 'sound-settings-button'} onClick={() => setSoundSettingsOpen((open) => !open)} aria-expanded={soundSettingsOpen}>
                <Volume2 size={15} /> {t.sound} <span className={soundEnabled ? 'sound-state on' : 'sound-state'}>{soundEnabled ? 'ON' : 'OFF'}</span>
              </button>
              {soundSettingsOpen && <div className="sound-settings-popover">
                <div className="sound-popover-heading"><strong>{t.sound}</strong><button onClick={() => setSoundSettingsOpen(false)} aria-label="Close"><X size={14} /></button></div>
                <label className="sound-toggle">
                  <input type="checkbox" checked={soundEnabled} onChange={(event) => setSoundEnabled(event.target.checked)} />
                  <span>{language === 'ru' ? 'Включить звуки клавиш' : 'Enable key sounds'}</span>
                </label>
                <label className="sound-field">
                  <span>{language === 'ru' ? 'ПРОФИЛЬ' : 'PROFILE'}</span>
                  <select value={soundProfile} disabled={!soundEnabled} onChange={(event) => setSoundProfile(event.target.value as SoundProfile)}>
                    <option value="soft">{language === 'ru' ? 'Мягкий' : 'Soft'}</option>
                    <option value="mechanical">{language === 'ru' ? 'Механический' : 'Mechanical'}</option>
                    <option value="deep">{language === 'ru' ? 'Глубокий' : 'Deep'}</option>
                  </select>
                </label>
                <label className="sound-field">
                  <span>{language === 'ru' ? 'ГРОМКОСТЬ' : 'VOLUME'}</span>
                  <input type="range" min="0" max="1" step="0.05" value={soundVolume} onChange={(event) => setSoundVolume(Number(event.target.value))} disabled={!soundEnabled} />
                </label>
                <div className="sound-pack-manager">
                  <div className="sound-pack-title"><Music2 size={13} /><span>{language === 'ru' ? 'ЗВУКОВОЙ ПАК' : 'SOUND PACK'}</span></div>
                  {soundPacks.length > 0 ? (
                    <div className="sound-pack-library">
                      {soundPacks.map(pack => (
                        <div className={soundPack?.id === pack.id ? 'sound-pack-row active' : 'sound-pack-row'} key={pack.id}>
                          <button type="button" className="sound-pack-select" onClick={async () => {
                            setSoundPackError('')
                            try {
                              const active = await activateSoundPack(pack.id)
                              setSoundPack(active)
                            } catch (error) {
                              setSoundPackError(error instanceof Error ? error.message : t.importError)
                            }
                          }}>
                            <span><strong>{pack.name}</strong><small>{pack.author}</small></span>
                            {soundPack?.id === pack.id && <Check size={14} />}
                          </button>
                          <button type="button" className="sound-pack-delete" onClick={async () => {
                            setSoundPackError('')
                            try {
                              await removeSoundPack(pack.id)
                              setSoundPack(await loadSavedSoundPack())
                              setSoundPacks(await listSoundPacks())
                            } catch (error) {
                              setSoundPackError(error instanceof Error ? error.message : t.importError)
                            }
                          }} title={t.removePack} aria-label={t.removePack}><Trash2 size={13} /></button>
                        </div>
                      ))}
                      {soundPack && <button type="button" className="sound-pack-preview" onClick={() => playTypingKeySound('KeyA', soundProfile, soundVolume)}><Volume2 size={13} /> {language === 'ru' ? 'Прослушать звук A' : 'Preview key A'}</button>}
                    </div>
                  ) : <p className="sound-pack-empty">{t.noPack}</p>}
                  <input ref={soundPackInputRef} className="sound-pack-file" type="file" accept=".zip,application/zip" onChange={async (event) => {
                    const file = event.target.files?.[0]
                    if (!file) return
                    setSoundPackBusy(true)
                    setSoundPackError('')
                    try { const imported = await importSoundPack(file); setSoundPack(imported); setSoundPacks(await listSoundPacks()) }
                    catch (error) { setSoundPackError(error instanceof Error ? error.message : t.importError) }
                    finally { setSoundPackBusy(false); event.target.value = '' }
                  }} />
                  <button type="button" className="sound-pack-import" disabled={soundPackBusy} onClick={() => soundPackInputRef.current?.click()}>
                    <Upload size={13} /> {soundPackBusy ? (language === 'ru' ? 'Импорт...' : 'Importing...') : t.importPack}
                  </button>
                  {soundPackError && <p className="sound-pack-error">{soundPackError}</p>}
                  <small className="sound-pack-note">{language === 'ru' ? 'Поддерживаются ZIP-паки Mechvibes с config.json и WAV.' : 'Supports Mechvibes ZIP packs with config.json and WAV.'}</small>
                </div>
              </div>}
            </div>
          </div>
          <div className="mode-control" aria-label={language === 'ru' ? 'Режим тренировки' : 'Session mode'}>
            <button aria-pressed={mode === 'timed'} className={mode === 'timed' ? 'mode-option selected' : 'mode-option'} disabled={running || completed || stopped} onClick={() => changeMode('timed')}>{t.timed}</button>
            <button aria-pressed={mode === 'passage'} className={mode === 'passage' ? 'mode-option selected' : 'mode-option'} disabled={running || completed || stopped} onClick={() => changeMode('passage')}>{t.passageMode}</button>
          </div>
          {mode === 'timed' && <div className="duration-control">
            <span>{t.chooseTime}</span>
            {([15, 30, 60] as Duration[]).map((value) => (
              <button key={value} className={duration === value ? 'duration-option selected' : 'duration-option'} disabled={running || completed || stopped} onClick={() => changeDuration(value)}>
                {value}{t.seconds}
              </button>
            ))}
          </div>}
        </div>
        <div className="practice-actions">
          {running && <button className="stop-button" onClick={stopSession}><X size={14} /> {t.stop}</button>}
          {mode === 'passage' && running && <button className="finish-button" onClick={finishSession}><Flag size={14} /> {t.finishButton}</button>}
          <button className="reset-button" onClick={() => reset(true)}><RotateCcw size={14} /> {t.reset}</button>
        </div>
      </div>

      <div className="practice-metrics">
        <Metric icon={<Clock3 size={16} />} label={t.time} value={timeValue} suffix={mode === 'timed' ? t.seconds : ''} accent={mode === 'timed' && duration - elapsed <= 5 && running} />
        <Metric icon={<Crosshair size={16} />} label={t.accuracy} value={`${accuracy}`} suffix="%" />
        <Metric icon={<Zap size={16} />} label={t.speed} value={`${speed}`} suffix="WPM" />
        <Metric icon={<Target size={16} />} label={t.errors} value={`${errors}`} suffix="" />
      </div>

      <motion.section className={`typing-panel ${completed ? 'is-completed' : '' } ${running ? 'is-running' : ''}`} onClick={() => inputRef.current?.focus()} layout transition={{ layout: { duration: 0.28, ease: 'easeOut' } }}>
        <div className="typing-panel-top">
          <span>{running ? (language === 'ru' ? 'ИДЁТ ТРЕНИРОВКА' : 'SESSION IN PROGRESS') : stopped ? t.stopped.toUpperCase() : completed ? t.finish.toUpperCase() : (language === 'ru' ? 'ГОТОВ К СТАРТУ' : 'READY WHEN YOU ARE')}</span>
          <span>{typed.length} / {passage.length} {t.characters.toLowerCase()}</span>
        </div>
        <div className="typing-progress"><motion.span animate={{ width: `${progress}%` }} transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }} /></div>
        <div className="passage-text">
          {Array.from(passage).map((char, index) => {
            const isTyped = index < typed.length
            const isCorrect = isTyped && typed[index] === char
            const isCurrent = index === typed.length && !completed
            const justTyped = isTyped && index === typed.length - 1
            return (
              <motion.span
                key={index}
                className={isCurrent ? 'char current' : isTyped ? (isCorrect ? 'char correct' : 'char incorrect') : 'char'}
                animate={justTyped ? { y: [0, -4, 0], scale: [1, 1.08, 1] } : { y: 0, scale: 1 }}
                transition={{ duration: 0.19, ease: 'easeOut' }}
              >
                {char}
              </motion.span>
            )
          })}
        </div>
        <input
          ref={inputRef}
          className="typing-input"
          value={typed}
          onChange={(event) => handleChange(event.target.value)}
          onPaste={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && completed) reset(true)
            if (soundEnabled && !event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1 || (soundEnabled && event.key === 'Backspace')) {
              playTypingKeySound(event.code, soundProfile, soundVolume)
            }
          }}
          disabled={completed || stopped}
          maxLength={passage.length}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={t.placeholder}
        />
        {!running && !completed && !stopped && <button className="typing-start-overlay" onClick={(event) => { event.stopPropagation(); inputRef.current?.focus() }}>{t.start}</button>}
        <div className="typing-panel-footer">
          <span><i className="legend-dot good" /> {t.correct}</span>
          <span><i className="legend-dot bad" /> {t.wrong}</span>
          <span className="typing-hint">{mode === 'timed' ? t.hintTimed : t.hintPassage}</span>
        </div>
      </motion.section>

      {stopped ? (
        <motion.section className="stopped-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div><strong>{t.stopped}</strong><p>{t.stoppedHint}</p></div>
          <div className="stopped-actions">
            <button className="primary-button" onClick={resumeSession}><Play size={14} /> {t.resume}</button>
            <button className="reset-button" onClick={() => reset(false)}><RotateCcw size={14} /> {t.reset}</button>
          </div>
        </motion.section>
      ) : completed ? (
        <motion.section className="result-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="result-icon"><Trophy size={22} /></div>
          <div className="result-copy"><span>{t.result}</span><h2>{t.completed}</h2><p>{totalTyped} {language === 'ru' ? 'нажатий' : 'keystrokes'} · {t.elapsed}: {formatTime(finalElapsed)}</p></div>
          <div className="result-score"><strong>{speed}</strong><span>WPM</span></div>
          <div className="result-score"><strong>{accuracy}%</strong><span>{t.accuracy.toLowerCase()}</span></div>
          <button className="primary-button" onClick={() => reset(true)}><RotateCcw size={15} /> {t.retry}</button>
        </motion.section>
      ) : (
        <div className="practice-bottom-note"><Check size={14} /> {t.empty}</div>
      )}
    </motion.div>
  )
}

function Metric({ icon, label, value, suffix, accent = false }: { icon: ReactNode; label: string; value: string; suffix: string; accent?: boolean }) {
  return (
    <div className={`practice-metric ${accent ? 'metric-warning' : ''}`}>
      <div className="metric-label">{icon}<span>{label}</span></div>
      <div className="metric-value">{value}<small>{suffix}</small></div>
    </div>
  )
}
