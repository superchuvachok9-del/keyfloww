import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import {
  Activity, ArrowRight, Award, Check, Clock3,
  ChevronRight, Command, Flame, Globe2, Keyboard, LayoutDashboard,
  Moon, MoreHorizontal, Play, Sparkles, Sun, Target,
  Trophy, Zap, Lock,
} from 'lucide-react'
import { useAppStore, type Section } from './store'
import TypingPractice from './TypingPractice'

const content = {
  ru: {
    nav: 'МЕНЮ', overview: 'Обзор', practice: 'Практика',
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
    nav: 'MENU', overview: 'Overview', practice: 'Practice',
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
  { id: 'statistics', icon: Activity, key: 'statistics' },
  { id: 'achievements', icon: Trophy, key: 'achievements' },
] as const


type SessionRecord = { date: string; language: 'ru' | 'en'; duration: number; wpm: number; accuracy: number; errors: number; characters: number }

function readSessions(): SessionRecord[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem('keyflow-sessions') || '[]')
    if (!Array.isArray(value)) return []

    return value.flatMap((item): SessionRecord[] => {
      if (!item || typeof item !== 'object') return []
      const session = item as Record<string, unknown>
      if (typeof session.date !== 'string' || !Number.isFinite(new Date(session.date).getTime())) return []
      if (typeof session.wpm !== 'number' || !Number.isFinite(session.wpm)) return []
      if (typeof session.duration !== 'number' || !Number.isFinite(session.duration)) return []

      const accuracy = typeof session.accuracy === 'number' && Number.isFinite(session.accuracy)
        ? Math.max(0, Math.min(100, session.accuracy))
        : 0
      const errors = typeof session.errors === 'number' && Number.isFinite(session.errors)
        ? Math.max(0, Math.floor(session.errors))
        : 0
      const characters = typeof session.characters === 'number' && Number.isFinite(session.characters)
        ? Math.max(0, Math.floor(session.characters))
        : 0

      return [{
        date: session.date,
        language: session.language === 'en' ? 'en' : 'ru',
        duration: Math.max(0, session.duration),
        wpm: Math.max(0, session.wpm),
        accuracy,
        errors,
        characters,
      }]
    })
  } catch {
    return []
  }
}

function readOnboardingDismissed() {
  try {
    return window.localStorage.getItem('keyflow-onboarding-dismissed') === 'true'
  } catch {
    return false
  }
}

function sameDay(a: Date, b: Date) {
  return Number.isFinite(a.getTime()) && Number.isFinite(b.getTime()) &&
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

export default function App() {
  const { theme, toggleTheme, language, setLanguage, section, setSection } = useAppStore()
  const t = content[language]
  const activeTitle = t[section]
  const [profileOpen, setProfileOpen] = useState(false)
  const [onboardingDismissed, setOnboardingDismissed] = useState(readOnboardingDismissed)

  const [chartPeriod, setChartPeriod] = useState<'week' | 'month'>('week')
  const [chartMetric, setChartMetric] = useState<'speed' | 'accuracy'>('speed')
  const [sessions, setSessions] = useState<SessionRecord[]>(readSessions)
  const [achievementFilter, setAchievementFilter] = useState<'all' | 'unlocked' | 'locked'>('all')

  useEffect(() => {
    if (!profileOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setProfileOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [profileOpen])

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
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    const days = [...new Set(sessions.map((session) => {
      const date = new Date(session.date)
      if (Number.isNaN(date.getTime()) || date > today) return null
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
  // XP is derived from saved sessions, so progress survives reloads without a second storage system.
  const sessionXp = sessions.reduce((sum, session) => (
    sum + 10 + Math.min(20, Math.floor(session.duration / 60)) + (session.accuracy >= 95 ? 5 : 0)
  ), 0)
  const sessionsByDay = new Map<string, SessionRecord[]>()
  sessions.forEach((session) => {
    const date = new Date(session.date)
    if (!Number.isFinite(date.getTime())) return
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    sessionsByDay.set(key, [...(sessionsByDay.get(key) || []), session])
  })
  const dailyRewardFor = (daySessions: SessionRecord[]) => {
    const seconds = daySessions.reduce((sum, session) => sum + session.duration, 0)
    const hasAccuracyGoal = daySessions.some((session) => session.accuracy >= 95)
    return (daySessions.length >= 1 ? 20 : 0) + (seconds >= 300 ? 25 : 0) + (hasAccuracyGoal ? 15 : 0)
  }
  const historicalDailyXp = [...sessionsByDay.values()].reduce((sum, daySessions) => sum + dailyRewardFor(daySessions), 0)
  const totalXp = sessionXp + historicalDailyXp
  const levelSize = 250
  const level = Math.floor(totalXp / levelSize) + 1
  const levelProgress = (totalXp % levelSize) / levelSize * 100
  const xpToNextLevel = levelSize - (totalXp % levelSize)
  const todaySeconds = todaySessions.reduce((sum, session) => sum + session.duration, 0)
  const todayBestAccuracy = Math.max(0, ...todaySessions.map((session) => session.accuracy))
  const dailyTasks = [
    {
      id: 'session',
      title: language === 'ru' ? 'Заверши тренировку' : 'Complete a session',
      description: language === 'ru' ? 'Одна завершённая тренировка за сегодня' : 'Finish one typing session today',
      current: Math.min(1, todaySessions.length),
      target: 1,
      reward: 20,
      completed: todaySessions.length >= 1,
      progressLabel: `${Math.min(1, todaySessions.length)} / 1`,
    },
    {
      id: 'minutes',
      title: language === 'ru' ? 'Потренируйся 5 минут' : 'Practice for 5 minutes',
      description: language === 'ru' ? 'Общее время печати за сегодня' : 'Total typing time today',
      current: Math.min(300, todaySeconds),
      target: 300,
      reward: 25,
      completed: todaySeconds >= 300,
      progressLabel: `${Math.floor(Math.min(300, todaySeconds) / 60)}:${String(Math.floor(Math.min(300, todaySeconds) % 60)).padStart(2, '0')} / 5:00`,
    },
    {
      id: 'accuracy',
      title: language === 'ru' ? 'Добейся точности 95%' : 'Reach 95% accuracy',
      description: language === 'ru' ? 'В любой одной тренировке за сегодня' : 'In any single session today',
      current: Math.min(95, todayBestAccuracy),
      target: 95,
      reward: 15,
      completed: todayBestAccuracy >= 95,
      progressLabel: `${Math.min(95, Math.round(todayBestAccuracy))}% / 95%`,
    },
  ]
  const todayBonusXp = dailyTasks.reduce((sum, task) => sum + (task.completed ? task.reward : 0), 0)
  const chartDays = chartPeriod === 'week' ? 7 : 30
  const periodStart = new Date()
  periodStart.setHours(0, 0, 0, 0)
  periodStart.setDate(periodStart.getDate() - chartDays + 1)
  const previousPeriodStart = new Date(periodStart)
  previousPeriodStart.setDate(previousPeriodStart.getDate() - chartDays)
  const chartData = useMemo(() => {
    const days = Array.from({ length: chartDays }, (_, index) => {
      const date = new Date()
      date.setHours(0, 0, 0, 0)
      date.setDate(date.getDate() - (chartDays - index - 1))
      const matches = sessions.filter((session) => sameDay(new Date(session.date), date))
      const average = matches.length ? matches.reduce((sum, session) => sum + session.wpm, 0) / matches.length : 0
      const accuracy = matches.length ? matches.reduce((sum, session) => sum + session.accuracy, 0) / matches.length : 0
      return { average, accuracy, count: matches.length, date }
    })
    const max = chartMetric === 'speed' ? Math.max(1, ...days.map((day) => day.average)) : 100
    return days.map((day) => {
      const value = chartMetric === 'speed' ? day.average : day.accuracy
      return { ...day, height: day.count ? Math.max(8, value / max * 100) : 3 }
    })
  }, [sessions, chartDays, chartMetric])
  const periodSessions = sessions.filter((session) => {
    const date = new Date(session.date)
    return Number.isFinite(date.getTime()) && date >= periodStart && date <= new Date()
  })
  const periodAverage = periodSessions.length ? Math.round(periodSessions.reduce((sum, session) => sum + session.wpm, 0) / periodSessions.length) : 0
  const periodAccuracy = periodSessions.length ? Math.round(periodSessions.reduce((sum, session) => sum + session.accuracy, 0) / periodSessions.length) : 0
  const previousPeriodSessions = sessions.filter((session) => {
    const date = new Date(session.date)
    return Number.isFinite(date.getTime()) && date >= previousPeriodStart && date < periodStart
  })
  const previousPeriodAverage = previousPeriodSessions.length ? Math.round(previousPeriodSessions.reduce((sum, session) => sum + session.wpm, 0) / previousPeriodSessions.length) : 0
  const previousPeriodAccuracy = previousPeriodSessions.length ? Math.round(previousPeriodSessions.reduce((sum, session) => sum + session.accuracy, 0) / previousPeriodSessions.length) : 0
  const metricChange = previousPeriodSessions.length
    ? (chartMetric === 'speed' ? periodAverage - previousPeriodAverage : periodAccuracy - previousPeriodAccuracy)
    : null
  const metricUnit = chartMetric === 'speed' ? 'WPM' : 'pp'
  const averageAccuracy = sessions.length ? Math.round(sessions.reduce((sum, session) => sum + (Number(session.accuracy) || 0), 0) / sessions.length) : 0
  const totalPracticeSeconds = sessions.reduce((sum, session) => sum + Math.max(0, Number(session.duration) || 0), 0)
  const totalPracticeMinutes = Math.floor(totalPracticeSeconds / 60)

  const totalCharacters = sessions.reduce((sum, session) => sum + Math.max(0, Number(session.characters) || 0), 0)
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
        <a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); setSection('overview'); setProfileOpen(false) }}>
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
        <button className="profile-button" onClick={() => setProfileOpen((open) => !open)} aria-expanded={profileOpen} aria-controls="profile-popover">
          <div className="avatar">K</div>
          <div className="profile-copy"><strong>Keyboarder</strong><span>{t.beginner}</span></div>
          <MoreHorizontal size={19} className="muted-icon" />
        </button>
        {profileOpen && <div id="profile-popover" className="profile-popover" role="status"><strong>Keyboarder</strong><span>{language === 'ru' ? 'Локальный профиль' : 'Local profile'}</span><p>{language === 'ru' ? 'Прогресс тренировок сохраняется на этом устройстве.' : 'Your practice progress is saved on this device.'}</p></div>}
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

            {sessions.length === 0 && !onboardingDismissed && (
              <section className="onboarding-card" aria-labelledby="onboarding-title">
                <div className="onboarding-mark"><Sparkles size={18} /></div>
                <div className="onboarding-copy">
                  <span className="section-kicker">{language === 'ru' ? 'БЫСТРЫЙ СТАРТ' : 'QUICK START'}</span>
                  <h2 id="onboarding-title">{language === 'ru' ? 'Начни с первой тренировки' : 'Start with your first session'}</h2>
                  <p>{language === 'ru' ? 'Выбери язык, напечатай небольшой текст и посмотри на свою скорость и точность.' : 'Choose a language, type a short passage, and see your speed and accuracy.'}</p>
                  <div className="onboarding-steps">
                    <span><i>01</i>{language === 'ru' ? 'Выбери RU или EN' : 'Choose RU or EN'}</span>
                    <span><i>02</i>{language === 'ru' ? 'Начни печатать' : 'Start typing'}</span>
                    <span><i>03</i>{language === 'ru' ? 'Изучи результат' : 'Review your result'}</span>
                  </div>
                </div>
                <div className="onboarding-actions">
                  <button className="primary-button" onClick={() => { setOnboardingDismissed(true); try { window.localStorage.setItem('keyflow-onboarding-dismissed', 'true') } catch {} setSection('practice') }}>
                    <Play size={15} fill="currentColor" /> {language === 'ru' ? 'Начать' : 'Get started'} <ArrowRight size={15} />
                  </button>
                  <button className="onboarding-dismiss" onClick={() => { setOnboardingDismissed(true); try { window.localStorage.setItem('keyflow-onboarding-dismissed', 'true') } catch {} }}>
                    {language === 'ru' ? 'Скрыть' : 'Dismiss'}
                  </button>
                </div>
              </section>
            )}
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
                <div className="panel-heading"><div><span className="section-kicker">{t.level}</span><h3>{language === 'ru' ? 'Опыт' : 'Experience'}</h3></div><div className="level-icon"><Trophy size={18} /></div></div>
                <div className="level-number"><strong>{String(level).padStart(2, '0')}</strong><span> {language === 'ru' ? 'уровень' : 'level'}</span></div>
                <div className="level-progress"><span style={{ width: levelProgress + '%' }} /></div>
                <p className="level-caption">{language === 'ru' ? 'Ещё ' + xpToNextLevel + ' XP до следующего уровня' : xpToNextLevel + ' XP to the next level'}</p>
                <div className="progress-footer"><span><Check size={14} /> {sessions.length} {t.sessions}</span><strong>{totalXp.toLocaleString()} XP</strong></div>
              </section>
            </div>
            <section className="panel daily-challenges-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">{language === 'ru' ? 'НА СЕГОДНЯ' : 'FOR TODAY'}</span><h3>{language === 'ru' ? 'Ежедневные задания' : 'Daily challenges'}</h3></div>
                <div className="daily-xp-badge"><Sparkles size={14} /> +{todayBonusXp} XP</div>
              </div>
              <div className="daily-challenge-grid">
                {dailyTasks.map((task) => (
                  <article className={task.completed ? 'daily-task is-complete' : 'daily-task'} key={task.id}>
                    <div className="daily-task-heading"><strong>{task.title}</strong><span>+{task.reward} XP</span></div>
                    <p>{task.description}</p>
                    <div className="daily-task-progress"><span style={{ width: Math.min(100, task.current / task.target * 100) + '%' }} /></div>
                    <div className="daily-task-meta"><small>{task.progressLabel}</small>{task.completed && <span><Check size={12} /> {language === 'ru' ? 'Готово' : 'Done'}</span>}</div>
                  </article>
                ))}
              </div>
            </section>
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
            <section className="panel performance-panel">
              <div className="panel-heading">
                <div><span className="section-kicker">{language === 'ru' ? 'ДИНАМИКА' : 'PERFORMANCE'}</span><h3>{language === 'ru' ? 'Результаты по дням' : 'Daily performance'}</h3></div>
                <div className="performance-controls">
                  <div className="metric-switch">
                    <button aria-pressed={chartMetric === 'speed'} className={chartMetric === 'speed' ? 'active' : ''} onClick={() => setChartMetric('speed')}>{language === 'ru' ? 'Скорость' : 'Speed'}</button>
                    <button aria-pressed={chartMetric === 'accuracy'} className={chartMetric === 'accuracy' ? 'active' : ''} onClick={() => setChartMetric('accuracy')}>{language === 'ru' ? 'Точность' : 'Accuracy'}</button>
                  </div>
                  <div className="period-switch">
                    <button aria-pressed={chartPeriod === 'week'} className={chartPeriod === 'week' ? 'active' : ''} onClick={() => setChartPeriod('week')}>{language === 'ru' ? '7 дней' : '7 days'}</button>
                    <button aria-pressed={chartPeriod === 'month'} className={chartPeriod === 'month' ? 'active' : ''} onClick={() => setChartPeriod('month')}>{language === 'ru' ? '30 дней' : '30 days'}</button>
                  </div>
                </div>
              </div>
              <div className="performance-metrics">
                <div className="performance-summary"><strong>{chartMetric === 'speed' ? periodAverage : periodAccuracy}</strong><span>{chartMetric === 'speed' ? 'WPM' : '%'}</span><small>{chartMetric === 'speed' ? (language === 'ru' ? 'средняя скорость за период' : 'average speed for this period') : (language === 'ru' ? 'средняя точность за период' : 'average accuracy for this period')}</small></div>
                <div className="period-comparison">
                  <span>{language === 'ru' ? 'К прошлому периоду' : 'vs previous period'}</span>
                  <strong className={metricChange === null ? '' : metricChange > 0 ? 'is-positive' : metricChange < 0 ? 'is-negative' : ''}>
                    {metricChange === null ? '—' : `${metricChange > 0 ? '+' : ''}${metricChange} ${metricUnit}`}
                  </strong>
                  <small>{previousPeriodSessions.length ? `${previousPeriodSessions.length} ${language === 'ru' ? 'трен.' : 'sessions'}` : (language === 'ru' ? 'Нет данных' : 'No data')}</small>
                </div>
              </div>
              <div className={chartPeriod === 'month' ? 'performance-bars month-bars' : 'performance-bars'}>
                {chartData.map((day) => <div className="performance-bar-slot" key={day.date.toISOString()} title={chartMetric === 'speed' ? (day.count ? Math.round(day.average) + ' WPM · ' + day.count + ' ' + (language === 'ru' ? 'трен.' : 'sessions') : (language === 'ru' ? 'Нет тренировок' : 'No sessions')) : (day.count ? Math.round(day.accuracy) + '% · ' + day.count + ' ' + (language === 'ru' ? 'трен.' : 'sessions') : (language === 'ru' ? 'Нет тренировок' : 'No sessions'))}>
                  <div className="performance-bar-track"><span style={{ height: day.height + '%' }} className={day.count ? 'has-data' : ''} /></div>
                  {chartPeriod === 'week' ? <small>{day.date.toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', { weekday: 'short' })}</small> : null}
                </div>)}
              </div>
              <div className="performance-legend"><span><i /> {chartMetric === 'speed' ? (language === 'ru' ? 'Средняя скорость по дням' : 'Daily average speed') : (language === 'ru' ? 'Средняя точность по дням' : 'Daily average accuracy')}</span><span>{periodSessions.length} {language === 'ru' ? 'тренировок' : 'sessions'}</span></div>
            </section>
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
        ) : section === 'achievements' ? (
          <motion.div className="page-content achievements-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="welcome-row">
              <div>
                <div className="eyebrow"><span className="status-dot" /> {language === 'ru' ? 'ТВОИ ДОСТИЖЕНИЯ' : 'YOUR ACHIEVEMENTS'}</div>
                <h1>{language === 'ru' ? 'Каждый шаг имеет значение.' : 'Every step counts.'}</h1>
                <p className="welcome-subtitle">{language === 'ru' ? 'Награды открываются автоматически по мере твоего прогресса.' : 'Earn achievements automatically as you make progress.'}</p>
              </div>
            </div>
            <section className="achievement-hero">
              <div className="achievement-hero-orbit"><Trophy size={42} /></div>
              <div className="achievement-hero-copy"><span className="section-kicker">{language === 'ru' ? 'ТВОЯ КОЛЛЕКЦИЯ' : 'YOUR COLLECTION'}</span><h2>{language === 'ru' ? 'Маленькие победы. Большой прогресс.' : 'Small wins. Serious progress.'}</h2><p>{language === 'ru' ? 'Каждая награда отражает навык, который ты уже прокачал.' : 'Every badge marks a skill you have worked to build.'}</p></div>
              <div className="achievement-hero-score"><strong>{achievementItems.filter((item) => item.unlocked).length}<span>/{achievementItems.length}</span></strong><small>{language === 'ru' ? 'ОТКРЫТО' : 'UNLOCKED'}</small><div className="achievement-summary-progress"><i style={{ width: (achievementItems.filter((item) => item.unlocked).length / achievementItems.length * 100) + '%' }} /></div></div>
            </section>
            <div className="achievement-toolbar">
              <div><span className="section-kicker">{language === 'ru' ? 'НАГРАДЫ' : 'BADGES'}</span><strong>{language === 'ru' ? 'Твои достижения' : 'Your achievements'}</strong></div>
              <div className="achievement-filters">
                <button aria-pressed={achievementFilter === 'all'} className={achievementFilter === 'all' ? 'active' : ''} onClick={() => setAchievementFilter('all')}>{language === 'ru' ? 'Все' : 'All'}</button>
                <button aria-pressed={achievementFilter === 'unlocked'} className={achievementFilter === 'unlocked' ? 'active' : ''} onClick={() => setAchievementFilter('unlocked')}>{language === 'ru' ? 'Открытые' : 'Unlocked'}</button>
                <button aria-pressed={achievementFilter === 'locked'} className={achievementFilter === 'locked' ? 'active' : ''} onClick={() => setAchievementFilter('locked')}>{language === 'ru' ? 'Впереди' : 'Locked'}</button>
              </div>
            </div>
            <div className="achievement-grid">
              {achievementItems.filter((item) => achievementFilter === 'all' || (achievementFilter === 'unlocked' ? item.unlocked : !item.unlocked)).map((item, index) => <article className={`achievement-card ${item.unlocked ? 'is-unlocked' : ''}`} key={item.id} style={{ animationDelay: (index * 45) + 'ms' }}>
                <div className="achievement-icon">{item.icon}</div><div className="achievement-copy"><div className="achievement-card-kicker">{item.unlocked ? (language === 'ru' ? 'ПОЛУЧЕНО' : 'UNLOCKED') : (language === 'ru' ? 'СЛЕДУЮЩАЯ ЦЕЛЬ' : 'NEXT MILESTONE')}</div><h3>{item.title}</h3><p>{item.description}</p><div className="achievement-progress"><span style={{ width: Math.min(100, item.current / item.target * 100) + '%' }} /></div><small>{item.id === 'five-hours' ? Math.floor(item.current / 60) + ' / 300 ' + (language === 'ru' ? 'мин' : 'min') : Math.min(item.current, item.target).toLocaleString()} / {item.target.toLocaleString()}</small></div>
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
      <div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span><span className="stat-label">{label}</span></div>
      <div className="stat-value">{value}<span>{suffix}</span></div>
      {progress !== undefined ? <div className="mini-progress"><span style={{ width: `${progress}%` }} /></div> : <div className="stat-detail">{detail}</div>}
    </div>
  )
}