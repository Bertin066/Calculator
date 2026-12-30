# Calculator

A clean, modern calculator built with plain HTML, CSS, and JavaScript — no dependencies.

## Features

- **Modern design** — dark theme by default with a soft orange glow (carried over from the original orange design), plus a light theme toggled with the sun/moon button in the header. Your choice is remembered.
- **Readable display** — shows the expression you're building (e.g. `12,500 × 0.5 +`), a history line with the last calculation (`12 + 5 =`), thousands separators, and a font that shrinks instead of overflowing on long results.
- **Full keyboard support** — digits, `+` `−` `*` `/`, `.`, `%`, `Enter`/`=` to calculate, `Backspace` to delete, and `Esc` to clear. Keys flash as you type.
- **Thoughtful input handling** — pressing a second operator replaces the first (`5 + ×` → `5 ×`), a lone leading zero is replaced, duplicate decimal points are ignored, and `AC`, `⌫`, `%`, and `+/−` all behave as expected.
- **Safe evaluation** — expressions are evaluated by a small built-in parser (correct operator precedence, e.g. `2 + 3 × 4 = 14`) instead of `eval()`. Division by zero shows a friendly `Error`.
- **Accessible & responsive** — labelled buttons, visible focus rings, `prefers-reduced-motion` support, and a layout that adapts to small screens.

## Run it

Open `index.html` in a browser, or serve the folder locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Files

| File         | Purpose                                  |
| ------------ | ---------------------------------------- |
| `index.html` | Markup: display, keypad, theme toggle    |
| `styles.css` | Theme variables, layout, button styles   |
| `index.js`   | Input handling, formatting, safe parser  |
