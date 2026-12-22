import { games } from './data.js'

function formatHours(hours) {
  const days = Math.floor(hours / 24)
  const rest = hours % 24
  return days > 0 ? `${days} д ${rest} ч` : `${rest} ч`
}

function timeToFull({ current, max, minutes }) {
  const total = (max - current) * minutes
  if (total <= 0) return 'Полностью восстановлено'
  return `Полное через ${Math.floor(total / 60)} ч ${total % 60} мин`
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
  return (
    <article className="panel" style={{ '--game': game.color }}>
      <GameTitle game={game} />
      {game.events.length === 0 && <p className="muted">Сейчас событий нет</p>}
      <ul>
        {game.events.map((event) => (
          <li key={event.name}>
            <span>{event.name}</span>
            <span className={event.hoursLeft < 48 ? 'time urgent' : 'time'}>
              {formatHours(event.hoursLeft)}
            </span>
          </li>
        ))}
      </ul>
    </article>
  )
}

function ResourceCard({ game }) {
  const { resource } = game
  return (
    <article className="panel" style={{ '--game': game.color }}>
      <GameTitle game={game} />
      <p className="muted">{resource.name}</p>
      <p className="amount">
        {resource.current}
        <span className="muted"> / {resource.max}</span>
      </p>
      <progress value={resource.current} max={resource.max} aria-label={resource.name} />
      <p className="muted">{timeToFull(resource)}</p>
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
