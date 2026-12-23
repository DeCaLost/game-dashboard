import { useCallback, useEffect, useRef, useState } from 'react'
import { hasToken, signIn, sync, trackChanges } from './drive.js'

const format = (time) => new Date(time).toLocaleString('ru-RU')

function SyncButtons() {
  const [status, setStatus] = useState('')
  const [connected, setConnected] = useState(hasToken)
  const [conflict, setConflict] = useState(null)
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
    const check = () => {
      ticks += 1
      setConnected(hasToken())
      // Свои изменения отправляем быстро, чужие проверяем раз в минуту
      if (trackChanges() || ticks % 12 === 0) run()
    }
    const onVisible = () => document.visibilityState === 'visible' && run()

    const first = setTimeout(run, 500)
    const id = setInterval(check, 5000)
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
      <span className="muted" role="status">{status}</span>
      {!connected && (
        <button type="button" className="action" onClick={connect}>
          Подключить Google Drive
        </button>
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
