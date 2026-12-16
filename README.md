# mathphys

A game-style app for really understanding math and physics, from high school to university level (prototype).

- **To write content**, read [CONTENT_GUIDE.md](CONTENT_GUIDE.md) (Korean). You only edit YAML files.
- **To change the engine**, read the rest of this file.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server. Recompiles content and reloads when you save a YAML file |
| `npm run content` | Content check only |
| `npm test` | Unit tests (judging, session, content) |
| `npm run build` | Content check + type check + build to `dist/` |

## How the pieces fit

```
content/*.yaml ──(scripts/build-content.ts: validate + compile TeX)──▶ src/generated/content.json
                                                                              │
src/main.ts ─▶ screens/ (home · lesson · result) ─▶ cards/ (one module per card type)
                     │                                  │
                     ├─ core/session.ts (rules)         ├─ cards/blocks.ts (drag & drop)
                     ├─ core/progress.ts (saved data)   └─ viz/ (one module per figure)
                     └─ ui/ (frame · sheet · bridges · sliders)
```

| Folder | Role | Uses the DOM? |
|---|---|---|
| `src/content/` | `schema.ts` defines the content format (single source of truth), `judge.ts` does answer checking, `index.ts` gives access to the content | No (tested) |
| `src/core/` | `session.ts` holds the rules of a lesson run, `progress.ts` the long-term record, `storage.ts` the storage adapter | Mostly no (tested) |
| `src/cards/` | Screen and interaction for each card type. The registry is in `index.ts` | Yes |
| `src/viz/` | Canvas figures. The registry is in `index.ts` | Yes |
| `src/ui/` | Screen frame, fit-to-screen, bridge layer, sliders | Yes |
| `src/screens/` | Screen flow | Yes |
| `src/fx/` | Sound, vibration (adapter), effects | Yes |
| `legacy/` | The single-file v7 prototype (reference only) | |

## Extending

**New card type:** add a type to `CardSchema` in `schema.ts`, add its cross-checks to `build-content.ts`, write `src/cards/<type>.ts` that returns a `CardView`, and register it in `cards/index.ts`. The lesson screen needs no changes.

**New figure:** add a type to `VizSchema`, write a `VizFactory` (see `viz/spring.ts`), register it in `viz/index.ts`, and add its slider names to `VIZ_PARAMS` in `build-content.ts`.

**Native app (later):** call `storage.use(...)` and `haptics.use(...)` with Capacitor's Preferences and Haptics. Nothing else changes.

## Look

All colours and fonts are in `src/styles/tokens.css` (the current skin is "LP shop": cobalt sleeve, yellow sticker, vermilion accent, Black Han Sans + IBM Plex Sans KR). Canvas figures and effects read the same tokens through `src/ui/theme.ts`, so changing the look means editing that one file. Album and record pictures are in `src/ui/art.ts`. A unit can set its own sleeve colour with `color:` in the course file. Older looks are kept in `archive/`.

## Rules

- **No scrolling.** Every screen fits inside 375×580. When it overflows, `fit()` steps down to the denser `t1` and `t2` layouts. A canvas uses `height`/`minHeight` to shrink first.
- **Content never contains code.** Answer checking is declarative (`answers`, `rules`, `otherwise`). If you need a new behaviour, add it to the engine and expose it as a content option.
- **Mascot not decided.** For now it is the ASCII face placeholder (`FACES` in `ui/shell.ts`).
