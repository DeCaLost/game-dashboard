// Скачивает события и сохраняет их в public/events.json
import { writeFile } from 'node:fs/promises'

// Ключ совпадает с id игры в src/data.js
const sources = {
  gi: 'https://api.ennead.cc/mihoyo/genshin/calendar?lang=ru-ru',
  hsr: 'https://api.ennead.cc/mihoyo/starrail/calendar?lang=ru-ru',
  zzz: 'https://api.ennead.cc/mihoyo/zenless/calendar?lang=ru-ru',
}

// События чайника и похожие, которые не нужны (часть названия)
const hidden = ['В пламени горна', "The Forge Realm's Temper"]

// Названия эндгейма Star Rail по типу режима, а не по боссу
const modes = {
  ChallengeTypeBoss: 'Иллюзия конца',
  ChallengeTypeStory: 'Чистый вымысел',
  ChallengeTypeChasm: 'Зал забвения',
  ChallengeTypePeak: 'Арбитраж аномалий',
}

const result = {}

// Источники дают время азиатского сервера. На европейском те же «местные»
// часы наступают позже: у игр Hoyo на 7 часов, у Endfield на 13.
const HOUR = 3600000
const asiaHour = (ms) => new Date(ms + 8 * HOUR).getUTCHours()
// 06:00 по Пекину — техобслуживание, оно одновременно для всех
const hoyoEnd = (ms) => (asiaHour(ms) === 6 ? ms : ms + 7 * HOUR)
// У Endfield сдвигаем только окончания ровно по игровому сбросу (04:00)
const endfieldEnd = (ms) => (asiaHour(ms) === 6 ? ms : ms + 13 * HOUR)

for (const [id, url] of Object.entries(sources)) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${id}: ошибка ${response.status}`)
  const data = await response.json()
  data.challenges?.forEach((c) => console.log(id, c.type_name, c.name))

  // Баннеры (data.banners) не берём
  result[id] = [...(data.events ?? []), ...(data.challenges ?? [])]
    .filter((item) => !hidden.some((part) => item.name.includes(part)))
    .filter((item) => item.end_time > 0) // 0 — срок неизвестен
    .map((item) => ({
            name: modes[item.type_name]
        ?? (item.type_name === 'ActTypeTower' ? 'Витая Бездна' : item.name),
      // Картинка события, а если её нет — значок главной награды
      image: item.image_url || item.special_reward?.icon || null,
      startsAt: item.start_time * 1000,
      endsAt: hoyoEnd(item.end_time * 1000),
    }))
    .sort((a, b) => a.endsAt - b.endsAt)

  console.log(`${id}: ${result[id].length} событий`)
}

// Endfield: другой источник с названиями на китайском.
// Переводы неофициальные, новые события можно дописывать сюда по их id.
const titles = {
  'mushroom-gift-sorting': 'Веб-событие «Сортируй, администратор!»',
  'mushroom-sanity-second': '«Пополнение рассудка», этап 2',
  'mushroom-next-version-warmup': 'Отметки перед следующей версией',
  'mushroom-monument-atrocity': 'Монументальное откровение: Тирания',
  'mushroom-ceobe-signin': 'Награды за вход «Странствия»',
  'mushroom-ceobe-trial': 'Боевые учения Сеобе',
  'mushroom-array-construction': 'Строительство массива: залечить старые раны',
  'mushroom-marcher-gift': 'Приветствие путника',
  'mushroom-lucky-turnip': 'Забавы «Счастливой редьки»',
  'mushroom-fungi-intro': 'Грибы! Грибочки! Грибки!',
  'mushroom-competition': 'Соревнования начинаются!',
}

try {
  // limited — временные события, без баннеров и постоянного контента
  const response = await fetch('https://ef-cal.mogujun.icu/api/v1/events')
  if (!response.ok) throw new Error(`ошибка ${response.status}`)
  const { data } = await response.json()

  result.ake = data.events
    .filter((item) => item.end && item.category === 'limited')
    .map((item) => ({
      name: item.title.includes('战争回响') ? 'Эхо войны' : titles[item.id] ?? item.title,
      image: item.image,
      startsAt: item.start ? Date.parse(item.start) : 0,
      endsAt: endfieldEnd(Date.parse(item.end)),
    }))
    .filter((item) => item.endsAt > Date.now())
  console.log(`ake: ${result.ake.length} событий`)
} catch (error) {
  console.warn(`Endfield не загрузился: ${error.message}`)
}

// Silver Palace: официальные новости. Срок достаём из текста новости.
// Считаем, что европейский сервер живёт по UTC+1 (ещё не проверено)
const SP_SERVER = '+01:00'
const SP_API = 'https://silverpalace.elementagames.com/server/index.php/home'
const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

// Последняя дата вида «4 января 2027 года 11:59» — это конец события
function spEnd(html) {
  const text = html.replace(/<[^>]*>|&nbsp;/g, ' ')
  const pattern = new RegExp(`(\\d{1,2})\\s+(${months.join('|')})\\s+(\\d{4})[^\\d]{0,12}(\\d{1,2}):(\\d{2})`, 'g')
  const last = [...text.matchAll(pattern)].at(-1)
  if (!last) return 0

  const [, day, month, year, hour, minute] = last
  const two = (value) => String(value).padStart(2, '0')
  return Date.parse(`${year}-${two(months.indexOf(month) + 1)}-${two(day)}T${two(hour)}:${minute}:00${SP_SERVER}`)
}

try {
  const getJson = async (url) => {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`ошибка ${response.status}`)
    return (await response.json()).data
  }
  const { list } = await getJson(`${SP_API}/news_list?lang=ru-ru&type=events&page=1&size=30`)
  result.sp = []

  for (const news of list) {
    // Баннеры и наборы из магазина пропускаем
    if (/баннер|набор/i.test(`${news.title} ${news.desc}`)) continue

    const { content } = await getJson(`${SP_API}/news_detail?id=${news.id}`)
    const endsAt = spEnd(content)
    if (!endsAt) console.log(`sp: не нашёл срок в «${news.title}»`)
    if (endsAt <= Date.now()) continue

    result.sp.push({
      name: news.title.replace(/^Описание события /, ''),
      image: news.cover,
      endsAt,
    })
  }
  console.log(`sp: ${result.sp.length} событий`)
} catch (error) {
  console.warn(`Silver Palace не загрузился: ${error.message}`)
}

await writeFile('public/events.json', JSON.stringify(result, null, 2))
