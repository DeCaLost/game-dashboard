import { useCallback, useEffect, useRef, useState } from 'react'
import { hasToken, signIn, sync, trackChanges } from './drive.js'

const format = (time) => new Date(time).toLocaleString('ru-RU')

function SyncButtons() {
  const [status, setStatus] = useState('')
  const [connected, setConnected] = useState(hasToken)
  const [conflict, setConflict] = useState(null)
  const [open, setOpen] = useState(() => !hasToken()) // само, если не подключён
  const busy = useRef(false) // не запускаем две синхронизации сразу
  const paused = useRef(false) // ждём выбора пользователя

  const run = useCallback(async () => {
    if (busy.current || paused.current || !hasToken()) return
    busy.current = true
    try {
      const result = await sync()
      paused.current = Boolean(result)
      setConflict(result)
      setStatus(result ? 'Нужен выбор данных' : `Синхронизировано в ${new Date().toLocaleTimeString('ru-RU')}`)
    } catch (error) {
      setStatus(error.message)
    }
    busy.current = false
  }, [])

  useEffect(() => {
    let ticks = 0
    let lastTry = 0
    const check = () => {
      ticks += 1
      setConnected(hasToken())
      const changed = trackChanges()
      const { changedAt } = JSON.parse(localStorage.getItem('sync-meta'))
      // Ждём 2,5 секунды тишины после последнего изменения
      const ready = changed && Date.now() - changedAt > 2500 && Date.now() - lastTry > 5000
      if (ready || ticks % 60 === 0) {
        lastTry = Date.now()
        run()
      }
    }
    const onVisible = () => document.visibilityState === 'visible' && run()

    const first = setTimeout(run, 500)
    const id = setInterval(check, 500)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(first)
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [run])

  async function connect() {
    try {
      await signIn()
      setConnected(true)
      setOpen(false)
      await run()
    } catch (error) {
      setStatus(error.message)
    }
  }

  async function choose(action) {
    try {
      await action()
      paused.current = false
      setConflict(null)
      setStatus('Синхронизировано')
    } catch (error) {
      setStatus(error.message)
    }
  }

  return (
    <div className="sync">
      <button
        type="button"
        className={connected ? 'sync-toggle' : 'sync-toggle offline'}
        aria-expanded={open}
        aria-label="Синхронизация"
        title="Синхронизация"
        onClick={() => setOpen(!open)}
      >
        ☁
      </button>

      {open && !conflict && (
        <div className="overlay" onClick={() => setOpen(false)}>
          <div
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Синхронизация"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Синхронизация с Google Drive</h3>
            <p className="muted" role="status">
              {status || (connected ? 'Подключён' : 'Подключи, чтобы данные совпадали на всех устройствах')}
            </p>
            {!connected && (
              <button type="button" className="action" onClick={connect}>
                Подключить
              </button>
            )}
            <button type="button" className="action" onClick={() => setOpen(false)}>
              {connected ? 'Закрыть' : 'Позже'}
            </button>
          </div>
        </div>
      )}

      {conflict && (
        <div className="overlay">
          <div className="dialog" role="dialog" aria-modal="true" aria-label="Конфликт данных">
            <h3>Данные здесь и на Google Drive различаются</h3>
            <p>Google Drive{conflict.remoteTime > conflict.localTime ? ' (новее)' : ''}</p>
            <p className="muted">Изменено: {format(conflict.remoteTime)}</p>
            <button type="button" className="action" onClick={() => choose(conflict.useRemote)}>
              Взять с Drive
            </button>
            <p>Этот браузер{conflict.localTime > conflict.remoteTime ? ' (новее)' : ''}</p>
            <p className="muted">Изменено: {format(conflict.localTime)}</p>
            <button type="button" className="action" onClick={() => choose(conflict.useLocal)}>
              Оставить из браузера
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default SyncButtons
