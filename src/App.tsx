import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, Award, BookOpen, Check, Clock3,
  ChevronRight, Command, Flame, Globe2, Keyboard, LayoutDashboard,
  Moon, MoreHorizontal, Play, Sparkles, Sun, Target,
  Trophy, Zap, Lock,
} from 'lucide-react'
import { useAppStore, type Section } from './store'
import TypingPractice from './TypingPractice'

const content = {
  ru: {
    nav: 'МЕНЮ', overview: 'Обзор', practice: 'Практика', learn: 'Обучение',
    statistics: 'Статистика', achievements: 'Достижения', today: 'СЕГОДНЯ',
    greeting: 'Каждое нажатие —', greetingAccent: 'ближе к мастерству.',
    subtitle: 'Найди свой ритм. Остальное придёт с практикой.',
    start: 'Начать тренировку', daily: 'Дневная цель', minutes: 'минут',
    of: 'из', streak: 'Дней подряд', best: 'Личный рекорд',
    speed: 'Скорость печати', accuracy: 'Точность', week: 'Эта неделя',
    activity: 'Активность', recent: 'Последние тренировки',
    viewAll: 'Все результаты', coming: 'Раздел готовится',
    comingText: 'Здесь скоро появится всё необходимое для твоего прогресса.',
    focus: 'ФОКУС ДНЯ', focusTitle: 'Точность важнее скорости',
    focusText: 'Сначала печатай без ошибок. Скорость придёт сама.',
    level: 'Уровень', beginner: 'Начинающий', sessions: 'тренировок',
    words: 'слов в минуту', avg: 'Среднее за 7 дней',
  },
  en: {
    nav: 'MENU', overview: 'Overview', practice: 'Practice', learn: 'Learn',
    statistics: 'Statistics', achievements: 'Achievements', today: 'TODAY',
    greeting: 'Every keystroke brings you', greetingAccent: 'closer to mastery.',
    subtitle: 'Find your rhythm. The rest comes with practice.',
    start: 'Start training', daily: 'Daily goal', minutes: 'minutes',
    of: 'of', streak: 'Day streak', best: 'Personal best',
    speed: 'Typing speed', accuracy: 'Accuracy', week: 'This week',
    activity: 'Activity', recent: 'Recent sessions',
    viewAll: 'View results', coming: 'Coming soon',
    comingText: 'Everything you need to track your progress will be here.',
    focus: 'DAILY FOCUS', focusTitle: 'Accuracy before speed',
    focusText: 'Start by typing without mistakes. Speed will follow.',
    level: 'Level', beginner: 'Beginner', sessions: 'sessions',
    words: 'words per minute', avg: '7-day average',
  },
}

const navItems = [
  { id: 'overview', icon: LayoutDashboard, key: 'overview' },
  { id: 'practice', icon: Keyboard, key: 'practice' },
  { id: 'learn', icon: BookOpen, key: 'learn' },
  { id: 'statistics', icon: Activity, key: 'statistics' },
  { id: 'achievements', icon: Trophy, key: 'achievements' },
] as const


type SessionRecord = { date: string; language: 'ru' | 'en'; duration: number; wpm: number; accuracy: number; errors: number; characters: number }

function readSessions(): SessionRecord[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem('keyflow-sessions') || '[]')
    return Array.isArray(value) ? value.filter((item) => item && typeof item.date === 'string' && typeof item.wpm === 'number' && typeof item.duration === 'number') : []
  } catch {
    return []
  }
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export default function App() {
  const { theme, toggleTheme, language, setLanguage, practiceLanguage, setPracticeLanguage, section, setSection } = useAppStore()
  const t = content[language]
  const activeTitle = t[section]
  const [profileOpen, setProfileOpen] = useState(false)

  const [chartPeriod, setChartPeriod] = useState<'week' | 'month'>('week')
  const [sessions, setSessions] = useState<SessionRecord[]>(readSessions)

  useEffect(() => {
    const refresh = () => setSessions(readSessions())
    window.addEventListener('keyflow-session-saved', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('keyflow-session-saved', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const todaySessions = sessions.filter((session) => sameDay(new Date(session.date), new Date()))
  const todayMinutes = Math.floor(todaySessions.reduce((sum, session) => sum + session.duration, 0) / 60)
  const bestWpm = sessions.reduce((best, session) => Math.max(best, session.wpm), 0)
  const activeDays = new Set(sessions.map((session) => new Date(session.date).toDateString()))
  const streak = (() => {
    const cursor = new Date()
    if (!activeDays.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
    let count = 0
    while (activeDays.has(cursor.toDateString())) {
      count++
      cursor.setDate(cursor.getDate() - 1)
    }
    return count
  })()
  const longestStreak = (() => {
    const days = [...new Set(sessions.map((session) => {
      const date = new Date(session.date)
      if (Number.isNaN(date.getTime())) return null
      date.setHours(0, 0, 0, 0)
      return date.getTime()
    }).filter((value): value is number => value !== null))].sort((a, b) => a - b)
    let current = 0
    let longest = 0
    let previous: number | null = null
    for (const day of days) {
      if (previous !== null) {
        const next = new Date(previous)
        next.setDate(next.getDate() + 1)
        current = next.getTime() === day ? current + 1 : 1
      } else {
        current = 1
      }
      longest = Math.max(longest, current)
      previous = day
    }
    return longest
  })()
  const level = Math.min(10, Math.floor(sessions.length / 5) + 1)
  const levelProgress = level === 10 ? 100 : (sessions.length % 5) * 20
  const chartDays = chartPeriod === 'week' ? 7 : 30
  const chartData = useMemo(() => {
    const days = Array.from({ length: chartDays }, (_, index) => {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - (chartDays - index - 1))
      const matches = sessions.filter((session) => sameDay(new Date(session.date), date))
      const average = matches.length ? matches.reduce((sum, session) => sum + session.wpm, 0) / matches.length : 0
      return { average, count: matches.length }
    })
    const max = Math.max(1, ...days.map((day) => day.average))
    return days.map((day) => ({ ...day, height: day.average ? Math.max(8, day.average / max * 100) : 3 }))
  }, [sessions, chartDays])
  const periodSessions = sessions.filter((session) => Date.now() - new Date(session.date).getTime() <= chartDays * 86400000)
  const periodAverage = periodSessions.length ? Math.round(periodSessions.reduce((sum, session) => sum + session.wpm, 0) / periodSessions.length) : 0
  const averageAccuracy = sessions.length ? Math.round(sessions.reduce((sum, session) => sum + (Number(session.accuracy) || 0), 0) / sessions.length) : 0
  const totalPracticeSeconds = sessions.reduce((sum, session) => sum + Math.max(0, Number(session.duration) || 0), 0)
  const totalPracticeMinutes = Math.floor(totalPracticeSeconds / 60)

  const totalCharacters = sessions.reduce((sum, session) => sum + Math.max(0, Number(session.characters) || 0), 0)
  const completedLessonsStorageKey = 'keyflow-completed-lessons'
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(window.localStorage.getItem(completedLessonsStorageKey) || '[]')
      return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
    } catch { return [] }
  })
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null)
  const [drillInput, setDrillInput] = useState('')
  const [drillErrors, setDrillErrors] = useState(0)
  const markLessonComplete = (id: string) => {
    setCompletedLessons((current) => {
      if (current.includes(id)) return current
      const next = [...current, id]
      try { window.localStorage.setItem(completedLessonsStorageKey, JSON.stringify(next)) } catch { /* Keep progress for this session. */ }
      return next
    })
  }
  const learningLessons = [
    { id: 'home-row', exercise: practiceLanguage === 'ru' ? 'аа фф ыы вв оо лл дд жж фыва олдж фыва олдж' : 'aa ff ss dd jj kk ll aa ss dd jj kk ll', level: '01', title: language === 'ru' ? 'Домашний ряд' : 'Home row', keys: practiceLanguage === 'ru' ? 'Ф Ы В А О Л Д Ж' : 'A S D F J K L ;', time: '5 min', description: language === 'ru' ? 'Поставь пальцы на базовые клавиши и научись возвращать их в исходное положение.' : 'Place your fingers on the home keys and learn to return to the starting position.', tip: language === 'ru' ? 'Не смотри на клавиатуру. Почувствуй небольшие выступы на клавишах Ф и Ж.' : 'Keep your eyes off the keyboard. Feel the small bumps on F and J.' },
    { id: 'top-row', exercise: practiceLanguage === 'ru' ? 'йц ук ен гш щз хх йцуке нгшщз йцукенгшщз' : 'qw er ty ui op qwer tyui op qwertyuiop', level: '02', title: language === 'ru' ? 'Верхний ряд' : 'Top row', keys: practiceLanguage === 'ru' ? 'Й Ц У К Е Н Г Ш Щ З Х' : 'Q W E R T Y U I O P', time: '7 min', description: language === 'ru' ? 'Освой движение пальцев вверх, не теряя опору на домашнем ряду.' : 'Learn the upward finger movement without losing your home-row position.', tip: language === 'ru' ? 'Возвращай каждый палец на домашнюю клавишу после нажатия.' : 'Return each finger to its home key after every press.' },
    { id: 'bottom-row', exercise: practiceLanguage === 'ru' ? 'яч см ит ьб юю ячсмит ьбю ячсмитбю' : 'zx cv bn nm zx cv bn zxcvbnm', level: '03', title: language === 'ru' ? 'Нижний ряд' : 'Bottom row', keys: practiceLanguage === 'ru' ? 'Я Ч С М И Т Ь Б Ю' : 'Z X C V B N M', time: '7 min', description: language === 'ru' ? 'Добавь нижний ряд и научись точно опускать пальцы.' : 'Add the bottom row and build accuracy with downward reaches.', tip: language === 'ru' ? 'Двигай пальцами, а не всей кистью. Не торопись.' : 'Move your fingers, not your whole hand. Take your time.' },
    { id: 'shift', exercise: practiceLanguage === 'ru' ? 'Фыва Олдж Йцук Енгш Щзхъ Ячсм Итбю' : 'Asdf Jkl Qwer Tyui Zxcv Bnm', level: '04', title: language === 'ru' ? 'Заглавные буквы' : 'Capital letters', keys: 'Shift + буква', time: '5 min', description: language === 'ru' ? 'Научись нажимать Shift противоположной рукой.' : 'Practice using Shift with the opposite hand from the letter.', tip: language === 'ru' ? 'Для заглавной буквы используй Shift другой рукой, чтобы не ломать ритм.' : 'Use the opposite hand for Shift to keep your rhythm balanced.' },
    { id: 'punctuation', exercise: practiceLanguage === 'ru' ? '12345, 67890. Привет! Как дела? Да, хорошо.' : '12345, 67890. Hello! How are you? Fine, thanks.', level: '05', title: language === 'ru' ? 'Знаки и цифры' : 'Punctuation and numbers', keys: '.,!? 12345', time: '8 min', description: language === 'ru' ? 'Добавь в навык цифры, знаки препинания и специальные символы.' : 'Bring numbers, punctuation, and common symbols into your muscle memory.', tip: language === 'ru' ? 'Сначала добейся точности, затем постепенно увеличивай темп.' : 'Build accuracy first, then gradually increase your pace.' },
    { id: 'flow', exercise: practiceLanguage === 'ru' ? 'Точность приходит с практикой. Печатай спокойно и ровно.' : 'Accuracy grows with practice. Type calmly and keep a steady rhythm.', level: '06', title: language === 'ru' ? 'Ритм и скорость' : 'Rhythm and speed', keys: 'Все клавиши', time: '10 min', description: language === 'ru' ? 'Соедини знакомые движения в ровный поток без лишнего напряжения.' : 'Combine familiar movements into a steady flow without unnecessary tension.', tip: language === 'ru' ? 'Сохраняй одинаковый ритм. Не ускоряйся ценой ошибок.' : 'Keep a steady rhythm. Do not trade accuracy for speed.' },
  ]
  const achievementItems = [
    { id: 'first-session', icon: <Play size={18} />, title: language === 'ru' ? 'Первый шаг' : 'First steps', description: language === 'ru' ? 'Заверши первую тренировку' : 'Complete your first session', current: sessions.length, target: 1, unlocked: sessions.length >= 1 },
    { id: 'ten-sessions', icon: <Keyboard size={18} />, title: language === 'ru' ? 'Входишь в ритм' : 'Finding your rhythm', description: language === 'ru' ? 'Заверши 10 тренировок' : 'Complete 10 sessions', current: sessions.length, target: 10, unlocked: sessions.length >= 10 },
    { id: 'hundred-sessions', icon: <Trophy size={18} />, title: language === 'ru' ? 'Мастер привычки' : 'Habit builder', description: language === 'ru' ? 'Заверши 100 тренировок' : 'Complete 100 sessions', current: sessions.length, target: 100, unlocked: sessions.length >= 100 },
    { id: 'speed-40', icon: <Zap size={18} />, title: language === 'ru' ? 'Быстрые пальцы' : 'Quick fingers', description: language === 'ru' ? 'Достигни скорости 40 WPM' : 'Reach 40 WPM', current: bestWpm, target: 40, unlocked: bestWpm >= 40 },
    { id: 'speed-80', icon: <Zap size={18} />, title: language === 'ru' ? 'На высокой скорости' : 'Full speed', description: language === 'ru' ? 'Достигни скорости 80 WPM' : 'Reach 80 WPM', current: bestWpm, target: 80, unlocked: bestWpm >= 80 },
    { id: 'accuracy-98', icon: <Target size={18} />, title: language === 'ru' ? 'Точность' : 'Precision', description: language === 'ru' ? 'Покажи точность 98% в тренировке' : 'Reach 98% accuracy in a session', current: Math.max(0, ...sessions.map((session) => session.accuracy || 0)), target: 98, unlocked: sessions.some((session) => session.accuracy >= 98) },
    { id: 'ten-thousand', icon: <Award size={18} />, title: language === 'ru' ? 'Тысячи нажатий' : 'Keystroke collector', description: language === 'ru' ? 'Набери 10 000 символов' : 'Type 10,000 characters', current: totalCharacters, target: 10000, unlocked: totalCharacters >= 10000 },
    { id: 'five-hours', icon: <Clock3 size={18} />, title: language === 'ru' ? 'Время инвестиций' : 'Time well spent', description: language === 'ru' ? 'Проведи за печатью 5 часов' : 'Practice for 5 hours', current: totalPracticeSeconds, target: 18000, unlocked: totalPracticeSeconds >= 18000 },
    { id: 'streak-3', icon: <Flame size={18} />, title: language === 'ru' ? 'Три дня подряд' : 'Three-day streak', description: language === 'ru' ? 'Тренируйся 3 дня подряд' : 'Practice 3 days in a row', current: longestStreak, target: 3, unlocked: longestStreak >= 3 },
  ]


  return (
    <div className="app-shell" data-theme={theme}>
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setSection('overview')}>
          <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
          <span>keyflow<span className="brand-dot">.</span></span>
        </a>

        <div className="side-label">{t.nav}</div>
        <nav className="navigation">
          {navItems.map(({ id, icon: Icon, key }) => (
            <button key={id} className={`nav-item ${section === id ? 'active' : ''}`} onClick={() => setSection(id as Section)}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{t[key]}</span>
              {section === id && <span className="nav-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon"><Sparkles size={16} /></div>
          <span className="tip-label">{t.focus}</span>
          <strong>{t.focusTitle}</strong>
          <p>{t.focusText}</p>
        </div>
        <button className="profile-button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen}>
          <div className="avatar">K</div>
          <div className="profile-copy"><strong>Keyboarder</strong><span>{t.beginner}</span></div>
          <MoreHorizontal size={19} className="muted-icon" />
        </button>
        {profileOpen && <div className="profile-popover"><strong>Keyboarder</strong><span>{language === 'ru' ? 'Локальный профиль' : 'Local profile'}</span><p>{language === 'ru' ? 'Прогресс тренировок сохраняется на этом устройстве.' : 'Your practice progress is saved on this device.'}</p></div>}
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>KEYFLOW</span><ChevronRight size={14} /><strong>{activeTitle}</strong></div>
          <div className="top-actions">
            <button className="icon-button language-button" onClick={() => setLanguage(language === 'ru' ? 'en' : 'ru')} aria-label="Change language">
              <Globe2 size={16} /><span>{language.toUpperCase()}</span>
            </button>
            <button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <div className="top-avatar">K</div>
          </div>
        </header>

        {section === 'practice' ? (
          <TypingPractice language={language} onBack={() => setSection('overview')} />
        ) : section === 'overview' ? (
          <motion.div className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><span className="status-dot" /> {t.today}</div>
                <h1>{t.greeting}<br /><span>{t.greetingAccent}</span></h1>
                <p className="welcome-subtitle">{t.subtitle}</p>
              </div>
              <div className="welcome-decoration"><div className="deco-ring ring-one" /><div className="deco-ring ring-two" /><div className="deco-core"><Keyboard size={31} /></div><span className="deco-spark spark-one">✳</span><span className="deco-spark spark-two">✦</span></div>
            </div>

            <section className="hero-card">
              <div className="hero-copy">
                <div className="hero-kicker"><Zap size={14} fill="currentColor" /> QUICK SESSION</div>
                <h2>{language === 'ru' ? 'Время войти в поток.' : 'Time to get in the flow.'}</h2>
                <p>{language === 'ru' ? 'Короткая тренировка сегодня — большой результат завтра.' : 'A short session today makes a big difference tomorrow.'}</p>
                <button className="primary-button" onClick={() => setSection('practice')}><Play size={16} fill="currentColor" /> {t.start}<ArrowRight size={16} /></button>
              </div>
              <div className="hero-visual">
                <div className="keycap keycap-a">A</div><div className="keycap keycap-s">S</div><div className="keycap keycap-d">D</div><div className="keycap keycap-f">F</div>
                <div className="keycap keycap-j">J</div><div className="keycap keycap-k">K</div><div className="keycap keycap-l">L</div>
                <div className="visual-glow" />
              </div>
            </section>

            <div className="stats-grid">
              <StatCard icon={<Target size={17} />} label={t.daily} value={String(todayMinutes)} suffix={` / 15 ${t.minutes}`} progress={Math.min(100, todayMinutes / 15 * 100)} tone="lime" />
              <StatCard icon={<Flame size={17} />} label={t.streak} value={String(streak)} suffix={language === 'ru' ? ' дн.' : ' days'} detail={language === 'ru' ? 'Активных дней подряд' : 'Active days in a row'} tone="orange" />
              <StatCard icon={<Award size={17} />} label={t.best} value={String(bestWpm)} suffix=" WPM" detail={sessions.length ? (language === 'ru' ? 'Лучший результат' : 'Personal record') : (language === 'ru' ? 'Пока нет тренировок' : 'No sessions yet')} tone="violet" />
            </div>

            <div className="lower-grid">
              <section className="panel activity-panel">
                <div className="panel-heading"><div><span className="section-kicker">{t.week}</span><h3>{t.activity}</h3></div><button className="subtle-button" onClick={() => setChartPeriod((period) => period === 'week' ? 'month' : 'week')}>{chartPeriod === 'week' ? (language === 'ru' ? 'Последние 7 дней' : 'Last 7 days') : (language === 'ru' ? 'Последние 30 дней' : 'Last 30 days')} <ChevronRight size={14} /></button></div>
                <div className="chart-summary"><strong>{periodAverage ? periodAverage + ' WPM' : '—'}</strong><span>{periodSessions.length} {language === 'ru' ? 'тренировок за период' : 'sessions in period'}</span></div>
                <div className="bar-chart">{chartData.map((day, i) => <div key={i} className="bar-track" title={(day.average ? Math.round(day.average) + ' WPM' : '—') + ' · ' + day.count}><div className={`bar ${day.count ? 'bar-current' : ''}`} style={{ height: day.height + '%' }} /></div>)}</div>
                <div className="chart-labels"><span>{chartPeriod === 'week' ? (language === 'ru' ? '7 ДНЕЙ НАЗАД' : '7 DAYS AGO') : (language === 'ru' ? '30 ДНЕЙ НАЗАД' : '30 DAYS AGO')}</span><span>{language === 'ru' ? 'СЕГОДНЯ' : 'TODAY'}</span></div>
              </section>
              <section className="panel progress-panel">
                <div className="panel-heading"><div><span className="section-kicker">{t.level}</span><h3>{t.beginner}</h3></div><div className="level-icon"><Trophy size={18} /></div></div>
                <div className="level-number"><strong>{String(level).padStart(2, '0')}</strong><span> / 10</span></div>
                <div className="level-progress"><span style={{ width: levelProgress + '%' }} /></div>
                <p className="level-caption">{language === 'ru' ? 'Ещё ' + (5 - sessions.length % 5) + ' тренировок до следующего уровня' : (5 - sessions.length % 5) + ' sessions to the next level'}</p>
                <div className="progress-footer"><span><Check size={14} /> {sessions.length} {t.sessions}</span><ArrowDownRight size={16} /></div>
              </section>
            </div>
            <div className="footer-note"><span>KEYFLOW</span><span>MADE FOR YOUR FLOW <span className="footer-star">✳</span></span></div>
          </motion.div>
        ) : section === 'statistics' ? (
          <motion.div className="page-content statistics-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><span className="status-dot" /> {language === 'ru' ? 'ТВОЙ ПРОГРЕСС' : 'YOUR PROGRESS'}</div>
                <h1>{language === 'ru' ? 'Цифры говорят.' : 'Progress in numbers.'}</h1>
                <p className="welcome-subtitle">{language === 'ru' ? 'История тренировок и динамика результатов.' : 'Your session history and performance over time.'}</p>
              </div>
            </div>
            <div className="stats-grid">
              <StatCard icon={<Activity size={17} />} label={language === 'ru' ? 'ТРЕНИРОВКИ' : 'SESSIONS'} value={String(sessions.length)} suffix="" detail={language === 'ru' ? 'Сохранённых занятий' : 'Saved sessions'} tone="lime" />
              <StatCard icon={<Zap size={17} />} label={language === 'ru' ? 'СРЕДНЯЯ СКОРОСТЬ' : 'AVERAGE SPEED'} value={sessions.length ? String(Math.round(sessions.reduce((sum, session) => sum + session.wpm, 0) / sessions.length)) : '0'} suffix=" WPM" detail={language === 'ru' ? 'По всем тренировкам' : 'Across all sessions'} tone="violet" />
              <StatCard icon={<Target size={17} />} label={language === 'ru' ? 'СРЕДНЯЯ ТОЧНОСТЬ' : 'AVERAGE ACCURACY'} value={String(averageAccuracy)} suffix="%" detail={language === 'ru' ? 'По всем тренировкам' : 'Across all sessions'} tone="orange" />
              <StatCard icon={<Clock3 size={17} />} label={language === 'ru' ? 'ВРЕМЯ ПЕЧАТИ' : 'TIME TYPED'} value={String(totalPracticeMinutes)} suffix={language === 'ru' ? ' мин' : ' min'} detail={language === 'ru' ? 'Суммарное время' : 'Total practice time'} tone="lime" />
            </div>
            <section className="panel history-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">{language === 'ru' ? 'ЖУРНАЛ' : 'ACTIVITY LOG'}</span><h3>{language === 'ru' ? 'Последние тренировки' : 'Recent sessions'}</h3></div>
                <span className="history-count">{sessions.length} {language === 'ru' ? 'всего' : 'total'}</span>
              </div>
              {sessions.length === 0 ? (
                <div className="history-empty">
                  <div className="empty-icon"><Keyboard size={25} /></div>
                  <strong>{language === 'ru' ? 'Пока нет тренировок' : 'No sessions yet'}</strong>
                  <p>{language === 'ru' ? 'Заверши первую тренировку, и результаты появятся здесь.' : 'Complete your first session and its results will appear here.'}</p>
                  <button className="primary-button" onClick={() => setSection('practice')}><Play size={15} fill="currentColor" /> {t.start}</button>
                </div>
              ) : (
                <div className="history-table-wrap">
                  <table className="history-table">
                    <thead><tr>
                      <th>{language === 'ru' ? 'ДАТА' : 'DATE'}</th>
                      <th>{language === 'ru' ? 'ЯЗЫК' : 'LANGUAGE'}</th>
                      <th>WPM</th>
                      <th>{language === 'ru' ? 'ТОЧНОСТЬ' : 'ACCURACY'}</th>
                      <th>{language === 'ru' ? 'ОШИБКИ' : 'ERRORS'}</th>
                      <th>{language === 'ru' ? 'ВРЕМЯ' : 'TIME'}</th>
                    </tr></thead>
                    <tbody>
                      {sessions.slice(0, 30).map((session, index) => {
                        const date = new Date(session.date)
                        const validDate = !Number.isNaN(date.getTime())
                        const seconds = Math.max(0, Math.floor(Number(session.duration) || 0))
                        return <tr key={session.date + '-' + index}>
                          <td>{validDate ? date.toLocaleString(language === 'ru' ? 'ru-RU' : 'en-US', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                          <td><span className="history-language">{session.language === 'en' ? 'EN' : 'RU'}</span></td>
                          <td className="history-wpm">{Math.max(0, Math.round(session.wpm || 0))}</td>
                          <td>{Math.max(0, Math.min(100, Math.round(session.accuracy || 0)))}%</td>
                          <td>{Math.max(0, Math.round(session.errors || 0))}</td>
                          <td>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</td>
                        </tr>
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </motion.div>
        ) : section === 'learn' ? (
          <motion.div className="page-content learning-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><span className="status-dot" /> {language === 'ru' ? 'ПУТЬ К СЛЕПОЙ ПЕЧАТИ' : 'TOUCH TYPING ROADMAP'}</div>
                <h1>{language === 'ru' ? 'Учись по шагам.' : 'Learn one step at a time.'}</h1>
                <p className="welcome-subtitle">{language === 'ru' ? 'Короткие уроки, правильная техника и устойчивый прогресс.' : 'Short lessons, good technique, and steady progress.'}</p>
              </div>
            </div>
            <section className="learning-intro panel">
              <div className="learning-intro-icon"><BookOpen size={22} /></div>
              <div><span className="section-kicker">{language === 'ru' ? 'ТВОЙ МАРШРУТ' : 'YOUR LEARNING PATH'}</span><h2>{language === 'ru' ? 'От первых клавиш до уверенного ритма' : 'From your first keys to a confident rhythm'}</h2><p>{language === 'ru' ? 'Выполняй короткие упражнения. Урок засчитывается после точного ввода текста с точностью не ниже 90%.' : 'Complete short typing drills. A lesson is passed after entering the text with at least 90% accuracy.'}</p><label className="lesson-language-control"><span>{language === 'ru' ? 'ЯЗЫК УПРАЖНЕНИЙ' : 'PRACTICE LANGUAGE'}</span><select value={practiceLanguage} onChange={(event) => { setPracticeLanguage(event.target.value as 'ru' | 'en'); setActiveLessonId(null); setDrillInput(''); setDrillErrors(0) }}><option value="ru">Русский</option><option value="en">English</option></select></label></div>
              <div className="learning-progress"><strong>{completedLessons.length}/{learningLessons.length}</strong><span>{language === 'ru' ? 'уроков' : 'lessons'}</span><div><i style={{ width: (completedLessons.length / learningLessons.length * 100) + '%' }} /></div></div>
            </section>
            {activeLessonId && (() => {
              const activeLesson = learningLessons.find((lesson) => lesson.id === activeLessonId)
              if (!activeLesson) return null
              const completed = drillInput === activeLesson.exercise
              return <section className="lesson-drill panel">
                <div className="lesson-drill-heading">
                  <div><span className="section-kicker">{language === 'ru' ? 'ПРАКТИЧЕСКОЕ УПРАЖНЕНИЕ' : 'TYPING EXERCISE'}</span><h2>{activeLesson.title}</h2></div>
                  <button className="subtle-button" onClick={() => { setActiveLessonId(null); setDrillInput(''); setDrillErrors(0) }}>{language === 'ru' ? 'Закрыть' : 'Close'} <ChevronRight size={14} /></button>
                </div>
                <p className="lesson-drill-description">{language === 'ru' ? 'Напечатай текст ниже. Можно исправлять ошибки клавишей Backspace. Вставка текста отключена.' : 'Type the text below. You can correct mistakes with Backspace. Pasting is disabled.'}</p>
                <div className="lesson-drill-target" aria-label={language === 'ru' ? 'Текст для ввода' : 'Text to type'}>
                  {[...activeLesson.exercise].map((char, index) => <span key={index} className={index < drillInput.length ? (drillInput[index] === char ? 'drill-char correct' : 'drill-char incorrect') : index === drillInput.length ? 'drill-char current' : 'drill-char'}>{char === ' ' ? '\u00a0' : char}</span>)}
                </div>
                <textarea className="lesson-drill-input" value={drillInput} onChange={(event) => {
                  const next = event.target.value.slice(0, activeLesson.exercise.length)
                  if (next.length > drillInput.length && next.startsWith(drillInput)) {
                    const added = next.slice(drillInput.length)
                    const start = drillInput.length
                    setDrillErrors((count) => count + [...added].filter((char, offset) => char !== activeLesson.exercise[start + offset]).length)
                  }
                  setDrillInput(next)
                  if (next === activeLesson.exercise) {
                    const totalAttempts = activeLesson.exercise.length + drillErrors
                    const finalAccuracy = Math.round(activeLesson.exercise.length / Math.max(1, totalAttempts) * 100)
                    if (finalAccuracy >= 90) markLessonComplete(activeLesson.id)
                  }
                }} onPaste={(event) => event.preventDefault()} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') event.preventDefault() }} onClick={(event) => event.currentTarget.setSelectionRange(event.currentTarget.value.length, event.currentTarget.value.length)} placeholder={language === 'ru' ? 'Начни печатать здесь...' : 'Start typing here...'} rows={3} autoFocus />
                <div className="lesson-drill-footer">
                  <div className="lesson-drill-metrics"><span>{Math.min(drillInput.length, activeLesson.exercise.length)} / {activeLesson.exercise.length} {language === 'ru' ? 'символов' : 'characters'}</span><span>{language === 'ru' ? 'Ошибки' : 'Errors'}: {drillErrors}</span><span>{language === 'ru' ? 'Точность' : 'Accuracy'}: {Math.round(Math.max(0, drillInput.length - [...drillInput].filter((char, index) => char !== activeLesson.exercise[index]).length) / Math.max(1, drillInput.length + drillErrors) * 100)}%</span></div>
                  {completed && completedLessons.includes(activeLesson.id) ? <strong className="lesson-drill-success"><Check size={16} /> {language === 'ru' ? 'Урок успешно пройден!' : 'Lesson completed!'}</strong> : completed ? <strong className="lesson-drill-warning">{language === 'ru' ? 'Точность ниже 90%. Начни заново и попробуй ещё раз.' : 'Accuracy is below 90%. Restart and try again.'}</strong> : null}
                  <button className="lesson-action" onClick={() => { setDrillInput(''); setDrillErrors(0) }}>{language === 'ru' ? 'Начать заново' : 'Restart exercise'}</button>
                </div>
              </section>
            })()}
            <div className="lesson-grid">
              {learningLessons.map((lesson, index) => {
                const done = completedLessons.includes(lesson.id)
                const available = index === 0 || completedLessons.includes(learningLessons[index - 1].id)
                return <article className={`lesson-card ${done ? 'is-done' : ''} ${!available ? 'is-locked' : ''}`} key={lesson.id}>
                  <div className="lesson-card-top"><span className="lesson-number">{lesson.level}</span><span className="lesson-time">{lesson.time}</span>{done && <Check size={16} className="lesson-check" />}</div>
                  <h3>{lesson.title}</h3><p>{lesson.description}</p>
                  <div className="lesson-keys">{lesson.keys}</div>
                  <div className="lesson-tip"><Sparkles size={14} /><span>{lesson.tip}</span></div>
                  <button className={done ? 'lesson-action completed' : 'lesson-action'} disabled={!available || done} onClick={() => { setActiveLessonId(lesson.id); setDrillInput(''); setDrillErrors(0) }}>{done ? (language === 'ru' ? 'Урок пройден' : 'Completed') : !available ? (language === 'ru' ? 'Сначала предыдущий урок' : 'Complete the previous lesson first') : activeLessonId === lesson.id ? (language === 'ru' ? 'Упражнение открыто' : 'Exercise open') : (language === 'ru' ? 'Начать упражнение' : 'Start exercise')}</button>
                </article>
              })}
            </div>
            <div className="learning-footer panel"><div><strong>{language === 'ru' ? 'Закрепи навык на практике' : 'Reinforce what you learned'}</strong><p>{language === 'ru' ? 'После урока потренируйся в KEYFLOW и следи за точностью.' : 'After a lesson, practice in KEYFLOW and keep an eye on accuracy.'}</p></div><button className="primary-button" onClick={() => setSection('practice')}><Play size={15} fill="currentColor" /> {t.start}<ArrowRight size={15} /></button></div>
          </motion.div>
        ) : section === 'achievements' ? (
          <motion.div className="page-content achievements-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><span className="status-dot" /> {language === 'ru' ? 'ТВОИ ДОСТИЖЕНИЯ' : 'YOUR ACHIEVEMENTS'}</div>
                <h1>{language === 'ru' ? 'Каждый шаг имеет значение.' : 'Every step counts.'}</h1>
                <p className="welcome-subtitle">{language === 'ru' ? 'Награды открываются автоматически по мере твоего прогресса.' : 'Earn achievements automatically as you make progress.'}</p>
              </div>
            </div>
            <div className="achievement-summary panel"><div className="achievement-summary-icon"><Trophy size={23} /></div><div><strong>{achievementItems.filter((item) => item.unlocked).length} / {achievementItems.length}</strong><span>{language === 'ru' ? 'достижений открыто' : 'achievements unlocked'}</span></div><div className="achievement-summary-progress"><i style={{ width: (achievementItems.filter((item) => item.unlocked).length / achievementItems.length * 100) + '%' }} /></div></div>
            <div className="achievement-grid">
              {achievementItems.map((item) => <article className={`achievement-card ${item.unlocked ? 'is-unlocked' : ''}`} key={item.id}>
                <div className="achievement-icon">{item.icon}</div><div className="achievement-copy"><h3>{item.title}</h3><p>{item.description}</p><div className="achievement-progress"><span style={{ width: Math.min(100, item.current / item.target * 100) + '%' }} /></div><small>{item.id === 'five-hours' ? Math.floor(item.current / 60) + ' / 300 ' + (language === 'ru' ? 'мин' : 'min') : Math.min(item.current, item.target).toLocaleString()} / {item.target.toLocaleString()}</small></div>
                <span className="achievement-status">{item.unlocked ? <Check size={16} /> : <Lock size={15} />}</span>
              </article>)}
            </div>
          </motion.div>
        ) : (
          <motion.div className="empty-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="empty-icon"><Keyboard size={30} /></div>
            <span className="eyebrow">KEYFLOW / {String(section).toUpperCase()}</span>
            <h1>{activeTitle}</h1>
            <p>{t.comingText}</p>
            <button className="primary-button" onClick={() => setSection('overview')}>{language === 'ru' ? 'Вернуться к обзору' : 'Back to overview'} <ArrowRight size={16} /></button>
          </motion.div>
        )}
      </main>
    </div>
  )
}

function StatCard({ icon, label, value, suffix, detail, progress, tone }: {
  icon: ReactNode
  label: string
  value: string
  suffix: string
  detail?: string
  progress?: number
  tone: 'lime' | 'orange' | 'violet'
}) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-label">{label}</span><MoreHorizontal size={17} className="muted-icon" /></div>
      <div className="stat-value">{value}<span>{suffix}</span></div>
      {progress !== undefined ? <div className="mini-progress"><span style={{ width: `${progress}%` }} /></div> : <div className="stat-detail">{detail}</div>}
    </div>
  )
}