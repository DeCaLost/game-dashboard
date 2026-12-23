import { useEffect, useState } from 'react'
import { games } from './data.js'
import { routines, nextReset } from './routines.js'
import { manual } from './manual.js'
import SyncButtons from './SyncButtons.jsx'

function useNow() {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return now
}

function formatLeft(ms) {
  if (ms <= 0) return 'Завершено'
  const minutes = Math.floor(ms / 60000)
  const d = Math.floor(minutes / 1440)
  const h = Math.floor((minutes % 1440) / 60)
  const m = minutes % 60
  return d > 0 ? `${d} д ${h} ч` : `${h} ч ${m} мин`
}

const fullTimeFormat = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow', // GMT+3
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

// Что ввёл пользователь и когда. Хранится в браузере.
function loadSaved(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved) return saved
  } catch {
    // данных нет или они повреждены: берём значение из data.js
  }
  return { value: fallback, at: Date.now() }
}

function GameTitle({ game }) {
  return (
    <h3 className="title">
      {game.icon ? (
        <img className="badge" src={import.meta.env.BASE_URL + game.icon} alt="" />
      ) : (
        <span className="badge">{game.id.toUpperCase()}</span>
      )}
      {game.name}
    </h3>
  )
}

function EventList({ game, events }) {
  const now = useNow()
  // Отметки «выполнено» и «скрыто до» для каждого события
  const [marks, setMarks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`marks-${game.id}`)) ?? {}
    } catch {
      return {}
    }
  })

  useEffect(() => {
    localStorage.setItem(`marks-${game.id}`, JSON.stringify(marks))
  }, [game.id, marks])

  const idOf = (event) => `${event.name}|${event.endsAt}`

  function mark(event, changes) {
    const id = idOf(event)
    setMarks({ ...marks, [id]: { ...marks[id], ...changes } })
  }

  const hidden = events.filter((e) => marks[idOf(e)]?.hiddenUntil > now)
  // Выполненные уезжают вниз
  const visible = events
    .filter((e) => !hidden.includes(e))
    .sort((a, b) => Number(!!marks[idOf(a)]?.done) - Number(!!marks[idOf(b)]?.done))

  return (
    <article className="panel" style={{ '--game': game.color }}>
      <GameTitle game={game} />
      {visible.length === 0 && <p className="muted">Сейчас событий нет</p>}
      <ul>
        {visible.map((event) => {
          const left = new Date(event.endsAt) - now
          const done = !!marks[idOf(event)]?.done
          return (
            <li key={idOf(event)} className={done ? 'done' : ''}>
              <button
                type="button"
                className="action"
                aria-pressed={done}
                title={done ? 'Вернуть в невыполненные' : 'Выполнено'}
                onClick={() => mark(event, { done: !done })}
              >
                ✓
              </button>
              <button
                type="button"
                className="action"
                title="Скрыть на 24 часа"
                onClick={() => mark(event, { hiddenUntil: Date.now() + 86400000 })}
              >
                🕒
              </button>
              {event.image && (
                <img className="event-image" src={event.image} alt="" referrerPolicy="no-referrer" />
              )}
              <span className="event-name">{event.name}</span>
              <span className={left < 48 * 3600000 ? 'time urgent' : 'time'}>
                {formatLeft(left)}
              </span>
            </li>
          )
        })}
      </ul>
      {hidden.length > 0 && (
        <button
          type="button"
          className="action show-hidden"
          onClick={() => {
            const next = { ...marks }
            hidden.forEach((e) => (next[idOf(e)] = { ...next[idOf(e)], hiddenUntil: 0 }))
            setMarks(next)
          }}
        >
          Показать скрытые ({hidden.length})
        </button>
      )}
    </article>
  )
}

// Галочка «ежедневки сделаны». Хранит время ближайшего сброса.
function DailyCheck({ gameId }) {
  const key = `daily-${gameId}`
  const now = useNow()
  const [until, setUntil] = useState(() => Number(localStorage.getItem(key)))
  const done = until > now

  function toggle() {
    // Часы по UTC: 03:00 = 06:00 GMT+3, для Endfield 09:00 = 12:00 GMT+3
    const reset = new Date()
    reset.setUTCHours(gameId === 'ake' ? 9 : 3, 0, 0, 0)
    if (reset.getTime() <= Date.now()) reset.setUTCDate(reset.getUTCDate() + 1)

    const next = done ? 0 : reset.getTime()
    localStorage.setItem(key, next)
    setUntil(next)
  }

  return (
    <button
      type="button"
      className="daily"
      aria-pressed={done}
      aria-label="Ежедневки выполнены"
      title="Ежедневки выполнены"
      onClick={toggle}
    >
      ✓
    </button>
  )
}

function ResourceCard({ game }) {
  const { resource } = game
  const key = `resource-${game.id}`
  const now = useNow()
  const [saved, setSaved] = useState(() => loadSaved(key, resource.current))

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(saved))
  }, [key, saved])

  const step = resource.minutes * 60000
  const gained = Math.max(0, Math.floor((now - saved.at) / step))
  // Сверх максимума энергия сама не растёт
  const current = Math.max(saved.value, Math.min(resource.max, saved.value + gained))
  const fullAt = saved.at + (resource.max - saved.value) * step

  function change(value) {
    setSaved({ value: Math.max(0, value), at: Date.now() })
  }

  return (
    <article className="panel" style={{ '--game': game.color }}>
      <DailyCheck gameId={game.id} />
      <GameTitle game={game} />
      <p className="muted">{resource.name}</p>
      <div className="amount">
        <button type="button" onClick={() => change(current - 1)} aria-label="Убавить">−</button>
        <input
          type="number"
          min="0"
          value={current}
          onChange={(e) => change(Math.floor(Number(e.target.value)))}
          onFocus={(e) => e.target.select()}
          aria-label={resource.name}
        />
        <button type="button" onClick={() => change(current + 1)} aria-label="Прибавить">+</button>
        <span className="muted">/ {resource.max}</span>
      </div>
      <progress value={current} max={resource.max} aria-label={resource.name} />
      <p className="muted">
        {current >= resource.max
          ? 'Полностью восстановлено'
          : `Полное ${fullTimeFormat.format(fullAt)} (GMT+3)`}
      </p>
    </article>
  )
}

function App() {
  const [loaded, setLoaded] = useState({})
  const now = useNow()

  useEffect(() => {
    fetch(import.meta.env.BASE_URL + 'events.json')
      .then((response) => response.json())
      .then(setLoaded)
      .catch(() => console.warn('Не удалось загрузить events.json'))
  }, [])

  // Берём загруженные события, а если их нет — из data.js
  function eventsFor(game) {
    const regular = (routines[game.id] ?? []).map((task) => ({
      name: task.name,
      endsAt: nextReset(task.every, now),
    }))
    // Для игр без регулярных дел пока остаются примеры из data.js
    const fallback = routines[game.id] ? [] : game.events

    return [...regular, ...(manual[game.id] ?? []), ...(loaded[game.id] ?? fallback)]
      .filter((event) => !(event.startsAt > now) && new Date(event.endsAt) > now)
      .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt))
  }

  return (
    <main>
      <header>
        <h1>Game Dashboard</h1>
        <p className="muted">Silver Palace и значения ресурсов пока примеры</p>
        <SyncButtons />
      </header>

      <h2>События</h2>
      <section className="events">
        {games.map((game) => <EventList key={game.id} game={game} events={eventsFor(game)} />)}
      </section>

      <h2>Ресурсы</h2>
      <section className="resources">
        {games.map((game) => <ResourceCard key={game.id} game={game} />)}
      </section>
    </main>
  )
}

export default App
