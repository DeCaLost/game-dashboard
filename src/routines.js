// Регулярные дела. every: 'day' (каждый день), 'week' (по понедельникам), 'month' (1-го числа)
export const routines = {
  gi: [
  { name: 'Подземелья наказания', every: 'week', icon: 'icons/trounce-icon.png', bg: 'icons/boss-bg.jpg' },
  { name: 'Магазин Паймон', every: 'month', icon: 'icons/paimon.png', bg: 'icons/paimon-bg.jpg' },
   ],
  hsr: [
    { name: 'Космический раздор', every: 'week' },
    { name: 'Эхо войны', every: 'week' },
    { name: 'Неугасаемый пепел', every: 'month' },
  ],
  zzz: [
    { name: 'Беспощадная охота', every: 'week' },
    { name: 'Интернот-заказы', every: 'week' },
    { name: 'Периодическая зачистка', every: 'week' },
  ],
  ake: [
    { name: 'Сезон: Эхо войны', every: 'wednesday' },
    { name: 'Расписание недели', every: 'week' },
  ],
  sp: [
    { name: 'Разбор дел', every: 'week' },
    { name: 'Отель Гильберта', every: 'week' },
  ],
}

// Сброс на европейском сервере: 04:00 по UTC+1, то есть 06:00 по GMT+3
const RESET = 3 * 3600000

export function nextReset(every, now) {
   // Endfield: четверг, 12:00 по GMT+3
  if (every === 'wednesday') {
    const shift = RESET + 6 * 3600000
    const d = new Date(now - shift)
    const days = (3 - d.getUTCDay() + 7) % 7 || 7
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + days) + shift
  }
  const date = new Date(now - RESET)
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const day = date.getUTCDate()

  if (every === 'month') return Date.UTC(year, month + 1, 1) + RESET
  const days = every === 'week' ? (8 - date.getUTCDay()) % 7 || 7 : 1
  return Date.UTC(year, month, day + days) + RESET
}
// Свои картинки для событий из API. Ключ: название точно как на сайте
export const art = {
  'Театр «Воображариум»': { icon: 'icons/theater.png', bg: 'icons/theater-bg.jpg' },
  'Мрачный натиск': { icon: 'icons/stygian.png', bg: 'icons/stygian-bg.jpg' },
  'Витая Бездна': { icon: 'icons/abyss.png', bg: 'icons/abyss-bg.jpg' },
  'Космический раздор': { icon: 'icons/cosmic.png', bg: 'icons/cosmic-bg.jpg' },
  'Эхо войны': { icon: 'icons/echo.png', bg: 'icons/echo-bg.jpg' },
  'Неугасаемый пепел': { icon: 'icons/embers.png', bg: 'icons/embers-bg.jpg' },
  'Иллюзия конца': { icon: 'icons/as.png', bg: 'icons/as-bg.jpg' },
  'Зал забвения': { icon: 'icons/fh.png', bg: 'icons/fh-bg.jpg' },
  'Арбитраж аномалий': { icon: 'icons/anomaly.png', bg: 'icons/anomaly-bg.jpg' },
  'Оборона шиюй': { icon: 'icons/shiyu.png', bg: 'icons/shiyu-bg.jpg' },
  'Беспощадная охота': { icon: 'icons/hunt.png', bg: 'icons/hunt-bg.jpg' },
  'Интернот-заказы': { icon: 'icons/outpost-commissions.png', bg: 'icons/outpost-commissions-bg.jpg' },
  'Опасный штурм': { icon: 'icons/assault.png', bg: 'icons/assault-bg.jpg' },
  'Периодическая зачистка': { icon: 'icons/weekly.png', bg: 'icons/weekly-bg.jpg' },
  'Сезон: Эхо войны': { icon: 'icons/echo_of_war.png', bg: 'icons/echo_of_war-bg.jpg' },
  'Расписание недели': { icon: 'icons/weekly_routine.png', bg: 'icons/weekly_routine-bg.jpg' },
  'Разбор дел': { icon: 'icons/case-review.png', bg: 'icons/case-review-bg.jpg' },
  'Отель Гильберта': { icon: 'icons/hotel.png', bg: 'icons/hotel-bg.jpg' },
}