# Seasonal themes for the hub

Holiday decorations for the Pulsebox hub page (box.pulseform.org), kept apart from the site's own code. Games are
never touched: every decoration hides while a game is open.

| File | What it is |
| --- | --- |
| `season.config.json` | The switch. `mode`: `"auto"` (each theme on in its own dates, by the visitor's local date), `"off"`, or a theme id such as `"christmas"` to force it on. `themes`: each theme's `from`/`to` dates as `MM-DD` (a window may wrap past New Year; add `"enabled": false` to skip one). |
| `season-boot.js` | Runs first, in the page head: picks today's theme, reads the visitor's choices, tags `<html>` (`pfs pfs-<id>`). |
| `season.js` | The engine: hands the theme's pictures to its CSS, puts decorations in place (and back after the hub redraws a row), runs the countdown and the Festive effects settings, and turns everything off while a game is open or the tab is hidden. |
| `christmas.css`, `christmas.js` | The Christmas theme (Dec 1 to Jan 5). Every rule is scoped to `html.pfs-christmas`; every picture is SVG drawn in code. |

`tools/deploy-live/hub-season.py public/index.html` inlines all of it into the hub page; `tools/deploy-live/build.sh`
runs it on every live build (live since Dec 22, 2026). Set `mode` to `"off"` and rebuild to take every theme down.

## Checking a theme any day

Add `?season=christmas` to the address to see it, or `?season=off` to see the page without it.

## What visitors control

The **Festive effects** button (in the Christmas banner and the footer scene) turns falling snow, twinkling lights,
decorations and a reduced-effects mode on or off. Choices are kept in this device's `localStorage` (`pf-season`).
With `prefers-reduced-motion`, snow starts off and the lights stay still. Computers with 4 or fewer cores and 4 GB or
less memory (most school Chromebooks) start in reduced effects.

## Adding a theme (Halloween, Thanksgiving, Valentine's Day, Easter, Summer, New Year's, Autumn...)

1. Add `<id>.css` (scope every rule to `html.pfs-<id>`) and `<id>.js`, which sets `window.PF_SEASON_THEMES.<id>` to
   `{ vars(S), decorate(S), greeting(now), countTo(now), countLabel, title, sub }` (see `christmas.js`).
2. Add the dates to `season.config.json`: `"halloween": { "from": "10-15", "to": "10-31" }`.

Themes whose files are missing are left out by the injector, so the config can list future themes ahead of time.
