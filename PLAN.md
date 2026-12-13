# Photo room plan

**Goal:** the first scene (where you choose the glasses) looks like the reference photo. Every object is 3D, holds its own page, and clicking it flies the camera there and opens it.

**Method:** the camera is recovered from the photo's perspective, and the photo is projected onto 3D surfaces. Objects are then rebuilt as real models one at a time. A single photo does not show the backs of objects, so those sides are designed, not copied.

## Chunks

| # | Chunk | Done when | Status |
|---|---|---|---|
| 1 | Room space: camera, walls, floor, ceiling, desk; upright objects as separate flat layers | First view matches the photo; moving the mouse shows depth | Done |
| 2 | Travel: hover highlight, click near or far item, camera glides there, page opens, Esc / Back returns | Every item in the table below is reachable | Done |
| 3 | Glasses: 3D tortoiseshell model matching the photo, pick up, put on, existing classroom | Full loop desk → classroom → desk works in the new room | |
| 4 | Desk models: moon lamp, mug, keyboard, mouse, phone, notebook, astronaut, pen cup | Each still looks right from the close-up camera | |
| 5 | Room models: telescope, posters, star chart, window, shelves and books, bed | Same, for far items | |
| 6 | Polish: lighting, phone layout, loading size; remove the old desk scene | New room is the default | |

## What each object holds (proposal, change any row)

| Object | Page | Content source |
|---|---|---|
| Glasses | Put on → classroom | Existing |
| Notebook | Lesson notes | `BOARD_SLIDES` |
| Telescope | Roadmap | `ROADMAP_STEPS` |
| Window and moon | Change environment | `ENVIRONMENT_OPTIONS` |
| Phone | Contact | `FOUNDER_PROFILE` links |
| Mug | About the founder | `FOUNDER_PROFILE` |
| Astronaut (Aaditya Acharya) | Developer overview, waves | `FOUNDER_PROFILE`, `DEVELOPER_EXTRAS` |
| Rocket poster | Vision | `VISION_LABS_BRAND` |
| Star chart | Site map of all objects | New |
| Bookshelf | Lernex | Needs your text |
| Keyboard | How it is built | `ARCHITECTURE_NOTES` |
| Mouse | Controls help | New |
| Pen cup | Your choice | Needs your text |
| Moon lamp | Light / dark | Existing theme toggle |

Clickable objects and developer details are in `src/data/roomObjects.ts` so it can be edited without touching the 3D code.

## Try it

`npm run dev`, then open `/?room=photo`. The current site is unchanged at `/`.

## Known limits

- The astronaut is now a simple 3D model that waves; finer detail comes in chunk 4.
- The lamp, mug, pen cup and telescope are flat layers. Keyboard, glasses, notebook, phone, mouse and bed are still painted onto the surfaces.
- Moving the mouse to the edges can show slight smudging behind the lamp.
