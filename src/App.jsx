import { useEffect, useState } from 'react'
import { games } from './data.js'
import { manual } from './manual.js'
import SyncButtons from './SyncButtons.jsx'
import { routines, nextReset, art } from './routines.js'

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

// Свои активности пользователя: форма добавления
function AddTask({ onAdd }) {
  const [name, setName] = useState('')
  const [every, setEvery] = useState('day')

  function add() {
    if (!name.trim()) return
    onAdd({ id: Date.now(), name: name.trim(), every })
    setName('')
  }

  return (
    <div className="add-task">
      <input
        value={name}
        placeholder="Своя активность"
        aria-label="Название активности"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && add()}
      />
      <select value={every} aria-label="Повтор" onChange={(e) => setEvery(e.target.value)}>
        <option value="day">каждый день</option>
        <option value="week">каждую неделю</option>
        <option value="month">каждый месяц</option>
      </select>
      <button type="button" className="action" onClick={add} aria-label="Добавить">+</button>
    </div>
  )
}

function EventList({ game, events: gameEvents, tab, hideDone }) {
  // Свёрнутость запоминается на этом устройстве
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(`view-collapsed-${game.id}`) === 'true',
  )

  useEffect(() => {
    localStorage.setItem(`view-collapsed-${game.id}`, collapsed)
  }, [game.id, collapsed])
  const now = useNow()
  const [custom, setCustom] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`custom-${game.id}`)) ?? []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(`custom-${game.id}`, JSON.stringify(custom))
  }, [game.id, custom])

  // У Endfield сброс на 6 часов позже
  const shift = game.id === 'ake' ? 6 * 3600000 : 0
  const own = custom.map((task) => ({
    name: task.name,
    customId: task.id,
    type: 'custom',
    endsAt: nextReset(task.every, now - shift) + shift,
  }))
  const events = [...gameEvents, ...own]
    .filter((e) => tab === 'all' || (e.type ?? 'events') === tab)
    .sort((a, b) => new Date(a.endsAt) - new Date(b.endsAt))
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
    .filter((e) => !hidden.includes(e) && !(hideDone && marks[idOf(e)]?.done))
    .sort((a, b) => Number(!!marks[idOf(a)]?.done) - Number(!!marks[idOf(b)]?.done))

  return (
    <article className="panel" style={{ '--game': game.color }}>
      <div className="card-head">
        <GameTitle game={game} />
        <button
          type="button"
          className="action collapse"
          aria-expanded={!collapsed}
          aria-label={collapsed ? `Развернуть ${game.name}` : `Свернуть ${game.name}`}
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? '+' : '−'}
        </button>
      </div>
      <div hidden={collapsed}>
      {visible.length === 0 && <p className="muted">Сейчас событий нет</p>}
      <ul>
        {visible.map((event) => {
          const left = new Date(event.endsAt) - now
          const done = !!marks[idOf(event)]?.done
          const custom_art = art[event.name]
          const icon = custom_art?.icon ? import.meta.env.BASE_URL + custom_art.icon : event.image
          const bg = custom_art?.bg ? import.meta.env.BASE_URL + custom_art.bg : event.bg || icon
          return (
            <li
              key={idOf(event)}
              className={done ? 'done' : ''}
              style={bg ? { '--art': `url("${bg}")` } : undefined}
            >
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
              {icon && (
                <img className="event-image" src={icon} alt="" referrerPolicy="no-referrer" />
              )}
              <span className="event-name">{event.name}</span>
              <span className={left < 48 * 3600000 ? 'time urgent' : 'time'}>
                {formatLeft(left)}
              </span>
              {event.customId && (
                <button
                  type="button"
                  className="action"
                  aria-label="Удалить активность"
                  onClick={() => setCustom(custom.filter((t) => t.id !== event.customId))}
                >
                  ✕
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {(tab === 'all' || tab === 'custom') && (
        <AddTask onAdd={(task) => setCustom([...custom, task])} />
      )}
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
      </div>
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
  const [tab, setTab] = useState('all')
  const [hideDone, setHideDone] = useState(() => localStorage.getItem('view-hideDone') === 'true')
  useEffect(() => {
    localStorage.setItem('view-hideDone', hideDone)
  }, [hideDone])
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
      type: 'regular',
      image: task.icon && import.meta.env.BASE_URL + task.icon,
      bg: task.bg && import.meta.env.BASE_URL + task.bg,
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
        <h1 className="site-title">
          <img src={import.meta.env.BASE_URL + 'amphoreus.png'} alt="" />
          Amphoreus Terminal
          </h1>
        <p className="muted">Трекер событий и ресурсов</p>
        <SyncButtons />
      </header>

      <h2>События</h2>
      <nav className="tabs">
        {[['all', 'Все'], ['events', 'События'], ['regular', 'Регулярные'], ['custom', 'Свои']].map(
          ([id, label]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ),
        )}
        <button
        type="button"
        className="hide-done"
        aria-pressed={hideDone}
        aria-label="Скрыть выполненные"
        title={hideDone ? 'Показать выполненные' : 'Скрыть выполненные'}
        onClick={() => setHideDone(!hideDone)}
        >
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
    {hideDone && <path d="M3 3l18 18" />}
  </svg>
</button>
      </nav>
      <section className="events">
        {games.map((game) => <EventList key={game.id} game={game} events={eventsFor(game)} tab={tab} hideDone={hideDone} />)}
      </section>

      <h2>Ресурсы</h2>
      <section className="resources">
        {games.map((game) => <ResourceCard key={game.id} game={game} />)}
      </section>
    </main>
  )
}

export default App
