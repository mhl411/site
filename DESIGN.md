---
name: "FC Zone — fc-zone.com"
description: "Матовый тёмный стадион: графит, зелень поля, матовое золото"
colors:
  bg-0: "#0D0F12"
  bg-1: "#14171B"
  bg-2: "#1A1E23"
  bg-3: "#22272D"
  fg-1: "#F1F5F9"
  fg-2: "#A8AFBA"
  fg-3: "#888F9A"
  brand: "#4FB477"
  brand-soft: "#70C892"
  brand-deep: "#348C5A"
  gold: "#D2A441"
  gold-light: "#E2BD64"
  gold-deep: "#A8802C"
  emerald: "#60B88C"
  danger: "#D9605F"
  info: "#6C93B5"
typography:
  display-xl:
    fontFamily: "Barlow Condensed, Impact, sans-serif"
    fontSize: "clamp(3.5rem, 7vw, 6.5rem)"
    fontWeight: 900
    lineHeight: 0.88
  display-l:
    fontFamily: "Barlow Condensed, Impact, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 800
    lineHeight: 1
  display-m:
    fontFamily: "Barlow Condensed, Impact, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.05
  title:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.5
  caption:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
  label:
    fontFamily: "Inter Variable, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  field: "4px"
  card: "6px"
  panel: "8px"
  pill: "999px"
---

# Design System: FC Zone — fc-zone.com

## Overview
Плоские тёмные поверхности, линии поля как единственный рисунок, футбольная графика вместо абстракции. Источник значений: `src/index.css` и `tailwind.config.js`.

## Colors
Зелёный `brand` — главное действие и активная вкладка. Золото — монеты, VIP и награды. `emerald` — очки. Красный — только ошибка и опасное действие.

## Typography
Семейства и размеры заданы выше. Новых шрифтов не добавлять.

## Layout
Контейнер 1280px, между секциями 6rem, на телефоне 4rem. На телефоне нижняя панель 56px плюс safe-area. Кнопки от 44px.

## Elevation & Depth
Без теней и свечения: глубину дают четыре уровня фона и рамка 1px (`surface-1`, `surface-2`).

## Shapes
Скругления: `field` 4px, `card` 6px, `panel` 8px, `pill` 999px. Других радиусов не вводить.

## Components
Общие части лежат в `src/ui` и `src/components`. Один вид фокуса: зелёное кольцо 2px. Нажатие — `scale(.97)` за 120 мс.

## Do's and Don'ts
- **Do:** Брать кривые и длительности из `src/motion.js`.
- **Do:** Проверять каждый экран на `ar` и `de`.
- **Do:** Баланс и цены — класс `num`.
- **Don't:** Не возвращать градиентный текст, неоновые рамки и блики: они намеренно отключены.
- **Don't:** Не использовать `neon-*` и `ink-*` в новом коде.
- **Don't:** Не показывать больше одного рекламного блока до основного содержимого.
- **Don't:** Размеры 9–10px и дробные (12.5, 13.5px) ещё встречаются в старых экранах: при правке заменять на ближайшую ступень шкалы.
