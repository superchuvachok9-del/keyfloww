import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Check, Clock3, Crosshair, RotateCcw, Target, Trophy, Zap, Flag } from 'lucide-react'
import type { Language } from './store'

type Props = { language: Language; onBack: () => void }
type Duration = 15 | 30 | 60
type Mode = 'timed' | 'passage'

const passages: Record<Language, string[]> = {
  ru: [
    'Хорошая скорость печати начинается не с быстрых пальцев, а с точных движений. Сохраняй спокойный ритм, смотри на текст и позволяй рукам запоминать расположение клавиш. Каждый день небольшая практика делает набор текста увереннее и свободнее.',
    'Не пытайся обогнать собственный темп. Сначала найди удобный ритм и старайся не смотреть на клавиатуру. Ошибки — часть обучения: замечай их, исправляй и продолжай. Постепенно движения станут привычными, а мысли будут превращаться в слова почти без усилий.',
    'Сосредоточься на следующем символе, а не на всём предложении сразу. Ровный темп помогает сохранять точность и не уставать. Когда пальцы запомнят основные сочетания, скорость начнёт расти естественно. Главное — заниматься регулярно и получать удовольствие от процесса.',
  ],
  en: [
    'Great typing does not begin with fast fingers. It starts with calm and accurate movement. Find a steady rhythm, keep your eyes on the text, and let your hands learn where each key lives. A little practice every day makes writing feel easier and more natural.',
    'Do not rush to beat your own speed. Find a comfortable pace and try not to look at the keyboard. Mistakes are part of learning: notice them, correct them, and keep moving. With time your fingers will remember the patterns and words will flow with less effort.',
    'Focus on the next character instead of the whole paragraph. A steady rhythm helps you stay accurate and avoid fatigue. Once your fingers remember the common patterns, speed will grow naturally. The key is to practice regularly and enjoy the process.',
  ],
}

const labels = {
  ru: {
    eyebrow: 'ТРЕНИРОВКА ПЕЧАТИ', title: 'Поймай свой ритм.',
    subtitle: 'Выбери формат тренировки и печатай в комфортном темпе.',
    time: 'ВРЕМЯ', accuracy: 'ТОЧНОСТЬ', speed: 'СКОРОСТЬ', errors: 'ОШИБКИ',
    placeholder: 'Начни печатать здесь…', start: 'Кликни сюда и начни печатать',
    reset: 'Заново', completed: 'Отличная работа!', result: 'Результат тренировки',
    finish: 'Текст пройден', retry: 'Следующий текст', back: 'К обзору',
    correct: 'верно', wrong: 'ошибки', chooseTime: 'ДЛИТЕЛЬНОСТЬ',
    seconds: 'сек', timed: 'На время', passageMode: 'До конца текста',
    hintTimed: 'Таймер запустится автоматически после первого символа.',
    hintPassage: 'Время начнёт считаться с первого символа. Закончи текст или нажми «Завершить».',
    finishButton: 'Завершить', elapsed: 'Затрачено', characters: 'СИМВОЛЫ',
    empty: 'Результат появится здесь после тренировки.',
  },
  en: {
    eyebrow: 'TYPING SESSION', title: 'Find your flow.',
    subtitle: 'Choose a session type and type at your own pace.',
    time: 'TIME', accuracy: 'ACCURACY', speed: 'SPEED', errors: 'ERRORS',
    placeholder: 'Start typing here…', start: 'Click here and start typing',
    reset: 'Reset', completed: 'Nicely done!', result: 'Session results',
    finish: 'Passage completed', retry: 'Next passage', back: 'Back to overview',
    correct: 'correct', wrong: 'mistakes', chooseTime: 'DURATION',
    seconds: 'sec', timed: 'Timed', passageMode: 'Full passage',
    hintTimed: 'The timer starts automatically with your first character.',
    hintPassage: 'The clock starts with your first character. Finish the text or press “Finish”.',
    finishButton: 'Finish', elapsed: 'Elapsed', characters: 'CHARACTERS',
    empty: 'Your result will appear here after your session.',
  },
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
    window.localStorage.setItem('keyflow-sessions', JSON.stringify([record, ...previous].slice(0, 100)))
    window.dispatchEvent(new Event('keyflow-session-saved'))
  } catch {
    // Storage can be disabled or full; never interrupt the completed session.
  }
}

export default function TypingPractice({ language, onBack }: Props) {
  const t = labels[language]
  const [mode, setMode] = useState<Mode>('timed')
  const [duration, setDuration] = useState<Duration>(30)
  const [typed, setTyped] = useState('')
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [passageIndex, setPassageIndex] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [finishElapsed, setFinishElapsed] = useState<number | null>(null)
  const [errors, setErrors] = useState(0)
  const [totalTyped, setTotalTyped] = useState(0)
  const startedAtRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const savedRef = useRef(false)
  const passage = useMemo(() => passages[language][passageIndex % passages[language].length], [language, passageIndex])

  const correctCount = useMemo(
    () => [...typed].reduce((count, char, index) => count + (char === passage[index] ? 1 : 0), 0),
    [typed, passage],
  )
  const accuracy = totalTyped ? Math.round(((totalTyped - errors) / totalTyped) * 100) : 100
  const finalElapsed = finishElapsed ?? elapsed
  const speed = finalElapsed > 0 ? Math.round((correctCount / 5) / (finalElapsed / 60)) : 0
  const progress = Math.min(100, (typed.length / passage.length) * 100)
  const timeValue = mode === 'timed'
    ? `${Math.max(0, duration - Math.floor(elapsed))}`
    : formatTime(elapsed)

  const finishSession = () => {
    if (completed || !startedAtRef.current) return
    const seconds = Math.max(1, (Date.now() - startedAtRef.current) / 1000)
    setFinishElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
    setElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
    setRunning(false)
    setCompleted(true)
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
      } else {
        setElapsed(seconds)
      }
    }, 200)
    return () => window.clearInterval(timer)
  }, [running, mode, duration])

  useEffect(() => {
    if (!completed || savedRef.current || totalTyped === 0) return
    savedRef.current = true
    saveSession({
      date: new Date().toISOString(),
      language,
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

  const reset = (nextPassage = false) => {
    if (nextPassage) setPassageIndex((value) => value + 1)
    setTyped('')
    setElapsed(0)
    setFinishElapsed(null)
    setErrors(0)
    setTotalTyped(0)
    startedAtRef.current = null
    setRunning(false)
    setCompleted(false)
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
    if (completed) return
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
      const seconds = startedAtRef.current === null ? 1 : Math.max(1, (Date.now() - startedAtRef.current) / 1000)
      setFinishElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
      setElapsed(mode === 'timed' ? Math.min(duration, seconds) : seconds)
      setRunning(false)
      setCompleted(true)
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
          <div className="mode-control" aria-label={language === 'ru' ? 'Режим тренировки' : 'Session mode'}>
            <button className={mode === 'timed' ? 'mode-option selected' : 'mode-option'} disabled={running || completed} onClick={() => changeMode('timed')}>{t.timed}</button>
            <button className={mode === 'passage' ? 'mode-option selected' : 'mode-option'} disabled={running || completed} onClick={() => changeMode('passage')}>{t.passageMode}</button>
          </div>
          {mode === 'timed' && <div className="duration-control">
            <span>{t.chooseTime}</span>
            {([15, 30, 60] as Duration[]).map((value) => (
              <button key={value} className={duration === value ? 'duration-option selected' : 'duration-option'} disabled={running || completed} onClick={() => changeDuration(value)}>
                {value}{t.seconds}
              </button>
            ))}
          </div>}
        </div>
        <div className="practice-actions">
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
          <span>{running ? (language === 'ru' ? 'ИДЁТ ТРЕНИРОВКА' : 'SESSION IN PROGRESS') : completed ? t.finish.toUpperCase() : (language === 'ru' ? 'ГОТОВ К СТАРТУ' : 'READY WHEN YOU ARE')}</span>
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
          }}
          disabled={completed}
          maxLength={passage.length}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={t.placeholder}
        />
        {!running && !completed && <button className="typing-start-overlay" onClick={(event) => { event.stopPropagation(); inputRef.current?.focus() }}>{t.start}</button>}
        <div className="typing-panel-footer">
          <span><i className="legend-dot good" /> {t.correct}</span>
          <span><i className="legend-dot bad" /> {t.wrong}</span>
          <span className="typing-hint">{mode === 'timed' ? t.hintTimed : t.hintPassage}</span>
        </div>
      </motion.section>

      {completed ? (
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
