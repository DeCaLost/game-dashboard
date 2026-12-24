// Сохранение данных в скрытую папку приложения на Google Drive
const CLIENT_ID = '426990495348-98n7vmn1ghvocl3hvsmbi252a18foob8.apps.googleusercontent.com'
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata'
const FILE_NAME = 'dashboard.json'
const PREFIXES = ['resource-', 'daily-', 'marks-', 'custom-']

// Токен живёт около часа и переживает перезагрузку вкладки
let token = localStorage.getItem('drive-token')
let expiresAt = Number(localStorage.getItem('drive-expires'))

export const hasToken = () => Boolean(token) && Date.now() < expiresAt

// Открывает окно входа Google, если нет действующего токена
function getToken() {
  if (hasToken()) return Promise.resolve(token)
  if (!window.google) return Promise.reject(new Error('Вход Google ещё не загрузился, повтори через пару секунд'))

  return new Promise((resolve, reject) => {
    window.google.accounts.oauth2
      .initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPE,
        prompt: '', // не спрашивать аккаунт и разрешение каждый раз
        callback: (response) => {
          if (response.error) return reject(new Error(response.error))
          if (!window.google.accounts.oauth2.hasGrantedAllScopes(response, SCOPE)) {
            return reject(new Error('Не выдан доступ к Google Drive'))
          }
          token = response.access_token
          expiresAt = Date.now() + (response.expires_in - 60) * 1000
          localStorage.setItem('drive-token', token)
          localStorage.setItem('drive-expires', expiresAt)
          resolve(token)
        },
        error_callback: () => reject(new Error('Окно входа закрыто или заблокировано')),
      })
      .requestAccessToken()
  })
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${await getToken()}` },
  })
  if (!response.ok) throw new Error(`Google Drive: ошибка ${response.status}`)
  return response
}

async function findFile() {
  const response = await request(
    `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=name='${FILE_NAME}'&orderBy=modifiedTime desc&fields=files(id,modifiedTime)`,
  )
  const { files } = await response.json()
  return files[0]
}

// Данные этого браузера в виде строки. Ключи отсортированы, чтобы сравнивать
function readLocal() {
  const keys = Object.keys(localStorage)
    .filter((key) => PREFIXES.some((prefix) => key.startsWith(prefix)))
    .sort()
  return JSON.stringify(Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])))
}

// base: что было при последней синхронизации. seen и changedAt: когда менялось здесь
function readMeta() {
  return JSON.parse(localStorage.getItem('sync-meta')) ?? {}
}

function writeMeta(changes) {
  localStorage.setItem('sync-meta', JSON.stringify({ ...readMeta(), ...changes }))
}

// Запоминает время изменения. Возвращает true, если есть что отправить
export function trackChanges() {
  const local = readLocal()
  const meta = readMeta()
  if (local !== meta.seen) writeMeta({ seen: local, changedAt: Date.now() })
  return local !== meta.base
}

async function upload(id) {
  const data = readLocal()
  if (!id) {
    const response = await request('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'] }),
    })
    id = (await response.json()).id
  }
  await request(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: data,
  })
  writeMeta({ base: data })
}

// Заменяет данные браузера на данные с Drive и перезагружает страницу
function apply(data) {
  for (const key of Object.keys(JSON.parse(readLocal()))) localStorage.removeItem(key)
  for (const [key, value] of Object.entries(JSON.parse(data))) localStorage.setItem(key, value)
  writeMeta({ base: data, seen: data })
  window.location.reload()
}

// Возвращает null, если всё синхронизировано, или описание конфликта
export async function sync() {
  trackChanges()
  const file = await findFile()
  if (!file) {
    await upload()
    return null
  }

  const response = await request(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`)
  const entries = Object.entries(await response.json()).sort(([a], [b]) => (a < b ? -1 : 1))
  const remote = JSON.stringify(Object.fromEntries(entries))
  const local = readLocal()
  const { base, changedAt } = readMeta()

  if (local === remote) writeMeta({ base: local })
  else if (local === base) apply(remote) // менялось только на Drive
  else if (remote === base) await upload(file.id) // менялось только здесь
  else {
    return {
      remoteTime: Date.parse(file.modifiedTime),
      localTime: changedAt,
      useRemote: () => apply(remote),
      useLocal: () => upload(file.id),
    }
  }
  return null
}

export async function signIn() {
  await getToken()
}
