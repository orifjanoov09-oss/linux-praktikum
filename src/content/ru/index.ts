import type { Chapter, Course } from '../types'
import { BOOK } from '../kit'
import { SANDBOX } from './sandbox'
import { ch01 } from './ch01'
import { ch02 } from './ch02'
import { ch03 } from './ch03'
import { ch04 } from './ch04'
import { ch05 } from './ch05'
import { ch06 } from './ch06'
import { ch07 } from './ch07'
import { ch08 } from './ch08'
import { ch09 } from './ch09'
import { ch10 } from './ch10'
import { ch11 } from './ch11'
import { ch12 } from './ch12'
import { ch13 } from './ch13'
import { ch14 } from './ch14'
import { ch15 } from './ch15'
import { ch16 } from './ch16'
import { ch17 } from './ch17'
import { ch18 } from './ch18'
import { ch19 } from './ch19'
import { ch20 } from './ch20'
import { ch21 } from './ch21'
import { ch22 } from './ch22'
import { ch23 } from './ch23'
import { ch24 } from './ch24'
import { ch25 } from './ch25'
import { ch26 } from './ch26'
import { ch27 } from './ch27'
import { ch28 } from './ch28'
import { ch29 } from './ch29'
import { ch30 } from './ch30'
import { ch31 } from './ch31'
import { ch32 } from './ch32'
import { ch33 } from './ch33'
import { ch34 } from './ch34'
import { ch35 } from './ch35'
import { ch36 } from './ch36'
import { exam1to6 } from './exam1'
import { exam2 } from './exam2'
import { exam3 } from './exam3'
import { exam4 } from './exam4'

const TITLES: Record<number, string> = {
  1: 'Что такое оболочка', 2: 'Навигация', 3: 'Исследование системы', 4: 'Работа с файлами и каталогами', 5: 'Работа с командами', 6: 'Перенаправление',
  7: 'Как оболочка видит мир', 8: 'Продвинутая работа с клавиатурой', 9: 'Права доступа', 10: 'Процессы', 11: 'Окружение', 12: 'Введение в vi',
  13: 'Настройка приглашения', 14: 'Управление пакетами', 15: 'Носители информации', 16: 'Сеть', 17: 'Поиск файлов', 18: 'Архивирование и резервные копии',
  19: 'Регулярные выражения', 20: 'Обработка текста', 21: 'Форматирование вывода', 22: 'Печать', 23: 'Компиляция программ', 24: 'Первый скрипт',
  25: 'Начинаем проект', 26: 'Нисходящее проектирование', 27: 'Ветвление: if', 28: 'Чтение с клавиатуры', 29: 'Циклы while и until', 30: 'Поиск ошибок',
  31: 'Ветвление: case', 32: 'Позиционные параметры', 33: 'Цикл for', 34: 'Строки и числа', 35: 'Массивы', 36: 'Экзотика',
}

const READY: Chapter[] = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10, ch11, ch12, ch13, ch14, ch15, ch16, ch17, ch18, ch19, ch20, ch21, ch22, ch23, ch24, ch25, ch26, ch27, ch28, ch29, ch30, ch31, ch32, ch33, ch34, ch35, ch36]

const chapter = (id: number): Chapter =>
  READY.find(c => c.id === id) ?? { id, book: 'shotts', title: TITLES[id], summary: 'Глава готовится.', topics: [], soon: true, ref: { url: BOOK } }
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => chapter(a + i))

export const course: Course = {
  lang: 'ru',
  sandbox: SANDBOX,
  parts: [
    { id: 1, book: 'shotts', title: 'Основы оболочки', subtitle: 'Главы 1–10', chapters: range(1, 10), exam: exam1to6 },
    { id: 2, book: 'shotts', title: 'Настройка среды', subtitle: 'Главы 11–13', chapters: range(11, 13), exam: exam2 },
    { id: 3, book: 'shotts', title: 'Повседневные задачи', subtitle: 'Главы 14–23', chapters: range(14, 23), exam: exam3 },
    { id: 4, book: 'shotts', title: 'Скрипты', subtitle: 'Главы 24–36', chapters: range(24, 36), exam: exam4 },
  ],
}
