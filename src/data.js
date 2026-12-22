// Всё здесь — примеры. Позже заменим настоящими данными.
// hoursLeft: сколько часов осталось до конца события.
// minutes: за сколько минут восстанавливается 1 единица ресурса.
export const games = [
  { id: 'gi', icon: 'icons/gi.png', name: 'Genshin Impact', color: '#6fc3df',
    resource: { name: 'Первородная смола', current: 124, max: 200, minutes: 8 },
    events: [{ name: 'Пример: боевое событие', hoursLeft: 30 }, { name: 'Пример: баннер персонажа', hoursLeft: 290 }] },
  { id: 'hsr', icon: 'icons/hsr.png', name: 'Honkai: Star Rail', color: '#a79af0',
    resource: { name: 'Энергия освоения', current: 210, max: 300, minutes: 6 },
    events: [{ name: 'Пример: двойные награды', hoursLeft: 75 }] },
  { id: 'zzz', icon: 'icons/zzz.png', name: 'Zenless Zone Zero', color: '#f0b64c',
    resource: { name: 'Заряд батареи', current: 240, max: 240, minutes: 6 },
    events: [{ name: 'Пример: сюжетное событие', hoursLeft: 160 }] },
  { id: 'ake', icon: 'icons/ae.png', name: 'Arknights: Endfield', color: '#d6d95a',
    resource: { name: 'Рассудок', current: 80, max: 200, minutes: 7 },
    events: [{ name: 'Пример: ивент за вход', hoursLeft: 12 }] },
  { id: 'sp', icon: 'icons/sp.png', name: 'Silver Palace', color: '#c7ccd6',
    resource: { name: 'Энергия (название уточнить)', current: 50, max: 200, minutes: 6 },
    events: [] },
]
