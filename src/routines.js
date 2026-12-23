// Регулярные дела. every: 'day' (каждый день), 'week' (по понедельникам), 'month' (1-го числа)
export const routines = {
  gi: [
    { name: 'Подземелья наказания', every: 'week' },
    { name: 'Магазин Паймон', every: 'month' },
  ],
  hsr: [
    { name: 'Космический раздор', every: 'week' },
    { name: 'Эхо войны', every: 'week' },
    { name: 'Неугасаемый пепел', every: 'month' },
  ],
  zzz: [
    { name: 'Бинго Риду', every: 'week' },
    { name: 'Беспощадная охота', every: 'week' },
    { name: 'Интернот-заказы', every: 'week' },
  ],
}

// Сброс на европейском сервере: 04:00 по UTC+1, то есть 06:00 по GMT+3
const RESET = 3 * 3600000

export function nextReset(every, now) {
  const date = new Date(now - RESET)
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const day = date.getUTCDate()

  if (every === 'month') return Date.UTC(year, month + 1, 1) + RESET
  const days = every === 'week' ? (8 - date.getUTCDay()) % 7 || 7 : 1
  return Date.UTC(year, month, day + days) + RESET
}
