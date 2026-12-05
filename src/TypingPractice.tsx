import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ArrowLeft, Check, Clock3, Crosshair, RotateCcw, Target, Trophy, Zap } from 'lucide-react'
import type { Language } from './store'

type Props = { language: Language; onBack: () => void }
type Duration = 15 | 30 | 60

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
    subtitle: 'Печатай текст ниже. Не спеши — точность важнее скорости.',
    time: 'ВРЕМЯ', accuracy: 'ТОЧНОСТЬ', speed: 'СКОРОСТЬ', errors: 'ОШИБКИ',
    placeholder: 'Начни печатать здесь…', start: 'Кликни сюда и начни печатать',
    reset: 'Заново', completed: 'Отличная работа!', result: 'Результат тренировки',
    finish: 'Текст пройден', retry: 'Повторить тренировку', back: 'К обзору',
    correct: 'верно', wrong: 'ошибки', remaining: 'Осталось',
    chooseTime: 'ДЛИТЕЛЬНОСТЬ', seconds: 'сек', hint: 'Подсказка: просто начни набирать текст — таймер запустится автоматически.',
    empty: 'Твой результат появится здесь после первой тренировки.',
  },
  en: {
    eyebrow: 'TYPING SESSION', title: 'Find your flow.',
    subtitle: 'Type the passage below. Take your time — accuracy comes first.',
    time: 'TIME', accuracy: 'ACCURACY', speed: 'SPEED', errors: 'ERRORS',
    placeholder: 'Start typing here…', start: 'Click here and start typing',
    reset: 'Reset', completed: 'Nicely done!', result: 'Session results',
    finish: 'Passage completed', retry: 'Try again', back: 'Back to overview',
    correct: 'correct', wrong: 'mistakes', remaining: 'Left',
    chooseTime: 'DURATION', seconds: 'sec', hint: 'Tip: just start typing — the timer begins automatically.',
    empty: 'Your result will appear here after your first session.',
  },
}

export default function TypingPractice({ language, onBack }: Props) {
  const t = labels[language]
  const [duration, setDuration] = useState<Duration>(30)
  const [remaining, setRemaining] = useState<number>(30)
  const [typed, setTyped] = useState('')
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [passageIndex, setPassageIndex] = useState(0)
  const [finishElapsed, setFinishElapsed] = useState<number | null>(null)
  const startedAtRef = useRef<number | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const savedRef = useRef(false)
  const passage = useMemo(() => passages[language][passageIndex % passages[language].length], [language, passageIndex])

  const correctCount = useMemo(
    () => [...typed].reduce((count, char, index) => count + (char === passage[index] ? 1 : 0), 0),
    [typed, passage],
  )
  const errors = typed.length - correctCount
  const accuracy = typed.length ? Math.round((correctCount / typed.length) * 100) : 100
  const elapsed = finishElapsed ?? (duration - remaining)
  const speed = elapsed > 0 ? Math.round((correctCount / 5) / (elapsed / 60)) : 0
  const progress = Math.min(100, (typed.length / passage.length) * 100)

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setRemaining((value) => {
        if (value <= 1) {
          window.clearInterval(timer)
          setRunning(false)
          setFinishElapsed(duration)
          setCompleted(true)
          return 0
        }
        return value - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (completed && !savedRef.current && typed.length > 0) {
      savedRef.current = true
      const record = {
        date: new Date().toISOString(),
        language,
        duration: elapsed,
        wpm: speed,
        accuracy,
        errors,
        characters: typed.length,
      }
      try {
        const previous = JSON.parse(localStorage.getItem('keyflow-sessions') || '[]') as typeof record[]
        localStorage.setItem('keyflow-sessions', JSON.stringify([record, ...previous].slice(0, 100)))
      } catch {
        localStorage.setItem('keyflow-sessions', JSON.stringify([record]))
      }
    }
  }, [completed, typed, language, elapsed, speed, accuracy, errors])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const reset = (nextPassage = false) => {
    if (nextPassage) setPassageIndex((value) => value + 1)
    setTyped('')
    setFinishElapsed(null)
    startedAtRef.current = null
    setRemaining(duration)
    setRunning(false)
    setCompleted(false)
    savedRef.current = false
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }

  const changeDuration = (value: Duration) => {
    setDuration(value)
    setRemaining(value)
    setTyped('')
    setFinishElapsed(null)
    startedAtRef.current = null
    setRunning(false)
    setCompleted(false)
    savedRef.current = false
  }

  const handleChange = (value: string) => {
    if (completed) return
    const next = value.slice(0, passage.length)
    setTyped(next)
    if (next.length > 0 && !running) {
      startedAtRef.current = Date.now()
      setRunning(true)
    }
    if (next.length >= passage.length) {
      const seconds = startedAtRef.current === null ? 1 : Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
      setFinishElapsed(seconds)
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
        <div className="duration-control">
          <span>{t.chooseTime}</span>
          {([15, 30, 60] as Duration[]).map((value) => (
            <button key={value} className={duration === value ? 'duration-option selected' : 'duration-option'} disabled={running || completed} onClick={() => changeDuration(value)}>
              {value}{t.seconds}
            </button>
          ))}
        </div>
        <button className="reset-button" onClick={() => reset(true)}><RotateCcw size={14} /> {t.reset}</button>
      </div>

      <div className="practice-metrics">
        <Metric icon={<Clock3 size={16} />} label={t.time} value={`${remaining}`} suffix={t.seconds} accent={remaining <= 5 && running} />
        <Metric icon={<Crosshair size={16} />} label={t.accuracy} value={`${accuracy}`} suffix="%" />
        <Metric icon={<Zap size={16} />} label={t.speed} value={`${speed}`} suffix="WPM" />
        <Metric icon={<Target size={16} />} label={t.errors} value={`${errors}`} suffix="" />
      </div>

      <section className={`typing-panel ${completed ? 'is-completed' : ''}`}>
        <div className="typing-panel-top">
          <span>{running ? (language === 'ru' ? 'ИДЁТ ТРЕНИРОВКА' : 'SESSION IN PROGRESS') : completed ? t.finish.toUpperCase() : (language === 'ru' ? 'ГОТОВ К СТАРТУ' : 'READY WHEN YOU ARE')}</span>
          <span>{typed.length} / {passage.length}</span>
        </div>
        <div className="typing-progress"><span style={{ width: `${progress}%` }} /></div>
        <div className="passage-text" onClick={() => inputRef.current?.focus()}>
          {Array.from(passage).map((char, index) => {
            const isTyped = index < typed.length
            const isCorrect = isTyped && typed[index] === char
            const isCurrent = index === typed.length && !completed
            return <span key={index} className={isCurrent ? 'char current' : isTyped ? (isCorrect ? 'char correct' : 'char incorrect') : 'char'}>{char}</span>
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
        {!running && !completed && <button className="typing-start-overlay" onClick={() => inputRef.current?.focus()}>{t.start}</button>}
        <div className="typing-panel-footer">
          <span><i className="legend-dot good" /> {t.correct}</span>
          <span><i className="legend-dot bad" /> {t.wrong}</span>
          <span className="typing-hint">{t.hint}</span>
        </div>
      </section>

      {completed ? (
        <motion.section className="result-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="result-icon"><Trophy size={22} /></div>
          <div className="result-copy"><span>{t.result}</span><h2>{t.completed}</h2><p>{language === 'ru' ? 'Каждая тренировка делает тебя увереннее.' : 'Every session makes you more confident.'}</p></div>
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
