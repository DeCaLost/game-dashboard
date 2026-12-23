// Всё здесь — примеры. Позже заменим настоящими данными.
// endsAt: когда заканчивается событие (+03:00 — зима в Центральной Европе).
// minutes: за сколько минут восстанавливается 1 единица ресурса.
export const games = [
  { id: 'gi', icon: 'icons/GI.png', name: 'Genshin Impact', color: '#6fc3df',
    resource: { name: 'Первородная смола', current: 124, max: 200, minutes: 8 },
    events: [{ name: 'Пример: боевое событие', endsAt: '2026-12-24T04:00:00+03:00' }, { name: 'Пример: баннер персонажа', endsAt: '2027-01-05T04:00:00+03:00' }] },
  { id: 'hsr', icon: 'icons/HSR.png', name: 'Honkai: Star Rail', color: '#a79af0',
    resource: { name: 'Энергия освоения', current: 210, max: 300, minutes: 6 },
    events: [{ name: 'Пример: двойные награды', endsAt: '2026-12-27T04:00:00+03:00' }] },
  { id: 'zzz', icon: 'icons/ZZZ.png', name: 'Zenless Zone Zero', color: '#f0b64c',
    resource: { name: 'Заряд батареи', current: 240, max: 240, minutes: 6 },
    events: [{ name: 'Пример: сюжетное событие', endsAt: '2026-12-30T04:00:00+03:00' }] },
  { id: 'ake', icon: 'icons/AE.png', name: 'Arknights: Endfield', color: '#d6d95a',
    resource: { name: 'Рассудок', current: 80, max: 200, minutes: 7 },
    events: [{ name: 'Пример: ивент за вход', endsAt: '2026-12-23T23:00:00+03:00' }] },
  { id: 'sp', icon: 'icons/SP.png', name: 'Silver Palace', color: '#c7ccd6',
    resource: { name: 'Энергия (название уточнить)', current: 50, max: 200, minutes: 6 },
    events: [] },
]
