import { useEffect, useState } from 'react'
import { games } from './data.js'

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

function EventList({ game }) {
  const now = useNow()

  return (
    <article className="panel" style={{ '--game': game.color }}>
      <GameTitle game={game} />
      {game.events.length === 0 && <p className="muted">Сейчас событий нет</p>}
      <ul>
        {game.events.map((event) => {
          const left = new Date(event.endsAt) - now
          return (
            <li key={event.name}>
              <span>{event.name}</span>
              <span className={left < 48 * 3600000 ? 'time urgent' : 'time'}>
                {formatLeft(left)}
              </span>
            </li>
          )
        })}
      </ul>
    </article>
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
  return (
    <main>
      <header>
        <h1>Game Dashboard</h1>
        <p className="muted">Прототип: данные вымышленные</p>
      </header>

      <h2>События</h2>
      <section className="events">
        {games.map((game) => <EventList key={game.id} game={game} />)}
      </section>

      <h2>Ресурсы</h2>
      <section className="resources">
        {games.map((game) => <ResourceCard key={game.id} game={game} />)}
      </section>
    </main>
  )
}

export default App
