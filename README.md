# Fun with GK

A small gamification app for general knowledge: flags, capitals and more.

## Games

### 🏳️ Flag Test (v0.1.0)
- 197 flags: the 193 UN member states, plus Vatican City, Palestine, Kosovo and Taiwan.
- One flag at a time with an **8-second** countdown ring. When time runs out, the answer is revealed with its continent and capital.
- Pick a region (All, Africa, Asia, Europe, North America, South America, Oceania). The deck is shuffled with no repeats.
- Optional auto-next, pause (the game also pauses when you switch tabs), and keyboard shortcuts: `Space`/`Enter` shows the answer or goes to the next flag, `P` pauses, `Esc` quits.

## Run it

It's plain HTML, CSS and JavaScript with no build step.

- Open `index.html` in a browser, **or**
- serve the folder: `python3 -m http.server`, then open http://localhost:8000
- It also works as-is on GitHub Pages.

## Project layout

```
index.html            screens: home, setup, play, done
css/style.css         theme
js/countries.js       country data (code, name, aliases, continent, capital)
js/app.js             app shell + Flag Test game logic
assets/flags/*.svg    vector flags (4:3)
```

## Roadmap
- [ ] Answer modes: type the answer (matched against names and `aliases`) or pick from multiple choice
- [ ] Scoring, streaks and best scores
- [ ] More games: Capitals, Map Hunt

## Credits
Flag artwork is from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence, see `assets/flags/LICENSE-flag-icons`).
