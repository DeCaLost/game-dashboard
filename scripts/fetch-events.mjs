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

  // Баннеры (data.banners) не берём
  result[id] = [...(data.events ?? []), ...(data.challenges ?? [])]
    .filter((item) => !hidden.some((part) => item.name.includes(part)))
    .filter((item) => item.end_time > 0) // 0 — срок неизвестен
    .map((item) => ({
      name: item.type_name === 'ActTypeTower' ? 'Витая Бездна' : item.name,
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
  const response = await fetch('https://ef-cal.mogujun.icu/api/v1/events?category=limited')
  if (!response.ok) throw new Error(`ошибка ${response.status}`)
  const { data } = await response.json()

  result.ake = data.events
    .filter((item) => item.end)
    .map((item) => ({
      name: titles[item.id] ?? item.title,
      image: item.image,
      startsAt: item.start ? Date.parse(item.start) : 0,
      endsAt: endfieldEnd(Date.parse(item.end)),
    }))
    .filter((item) => item.endsAt > Date.now())
  console.log(`ake: ${result.ake.length} событий`)
} catch (error) {
  console.warn(`Endfield не загрузился: ${error.message}`)
}

await writeFile('public/events.json', JSON.stringify(result, null, 2))
