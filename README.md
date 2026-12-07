# Fun with GK

A small gamification app for general knowledge: flags, capitals and more.

## Games

### 🏳️ Flag Test (v1.0.0)
- 197 flags: the 193 UN member states, plus Vatican City, Palestine, Kosovo and Taiwan.
- One flag at a time with an **8-second** countdown ring. When time runs out, the answer is revealed with its continent and capital.
- Pick a region (All, Africa, Asia, Europe, North America, South America, Oceania). The deck is shuffled with no repeats.
- Optional auto-next, pause (the game also pauses when you switch tabs), and keyboard shortcuts: `Space`/`Enter` shows the answer or goes to the next flag, `P` pauses, `Esc` quits.

## Run it

It's plain HTML, CSS and JavaScript with no build step.

- Open `index.html` in a browser, **or**
- serve the folder: `python3 -m http.server`, then open http://localhost:8000
- It also works as-is on GitHub Pages.

## Android app

The `android/` folder wraps the same game in a native Android app (Android 5.0+, package `com.funwithgk.app`).
The web files in the repository root are copied into the app at build time, so there is one codebase.

- **Android Studio (for Play Store releases):** open the `android/` folder and build as usual. Release builds need your own signing key.
- **Command line, no Android Studio:** `android/build-apk.sh` builds a debug-signed APK to sideload
  (needs `sudo apt install android-sdk-platform-23 aapt dalvik-exchange zipalign apksigner`).

In the app, the phone's Back button goes Play → Setup → Home, and the timer pauses when you leave the app.

## Project layout

```
index.html            screens: home, setup, play, done
css/style.css         theme
js/countries.js       country data (code, name, aliases, continent, capital)
js/app.js             app shell + Flag Test game logic
css/fonts.css         bundled fonts (offline)
assets/flags/*.svg    vector flags (4:3)
assets/fonts/         Fredoka + Nunito (SIL OFL)
android/              Android app (WebView wrapper)
```

## Roadmap
- [ ] Answer modes: type the answer (matched against names and `aliases`) or pick from multiple choice
- [ ] Scoring, streaks and best scores
- [ ] More games: Capitals, Map Hunt

## Credits
Fonts: Fredoka and Nunito (SIL Open Font Licence).
Flag artwork is from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence, see `assets/flags/LICENSE-flag-icons`).
