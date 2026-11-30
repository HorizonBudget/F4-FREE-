# F45 At-Home Workout Library

A single self-contained page (`index.html`) that lists David's F45 at-home workouts the way the app does. Every station shows an animated 3D stick figure.

Published artifact: https://claude.ai/artifact/PwtoD1XpGDLBHc7zjFSCFY
Animation review page: https://claude.ai/artifact/QtiVLqLyk5voZP1EjAbGmZ (built by `python3 tools/build-review.py OUT.html` from index.html + `tools/review-ui.js`; republish it when moves change). David marks each move good / needs work with a note; read them with `ArtifactData` `list` on collection `reviews` (doc id = move key: `{status, note, at}`), fix the app, then tell him.

Saved data: the app keeps custom workouts and edits in its database, doc `app/store` (field `json` = `{edits, custom}`), with a browser copy under `hw-custom`. Both artifacts declare `db` and `user`.

New exercises (move requests): in the workout editor David can search for an exercise that isn't in the library, tap "Add as a new exercise" and describe how it's done. The station is saved with move `"_new"` (stand-in figure, "New move needed" / "Animation queued"), and the request goes to the app database, collection `moves`, doc id = slug of the name: `{name, desc, status:"queued"|"built", move, at}`. A scheduled builder session (twice a day) builds queued requests that have a description: add the poses + move to `index.html`, run `npm run check` and look at a contact sheet, commit and push to `main`, republish the app (and the review page), then set the request to `{status:"built", move:"<key>"}` with a pinned `ArtifactData` update. Every station with that name then shows the new animation (`builtMove()`), on every device. David can also queue a movement on its own (**+ > Add movement**, name + description, no workout needed); requested movements appear in the exercise search ("Animation queued" until built). Workouts David builds with **+ > Add workout** are saved in `app/store` `custom[]` (tag "Custom"; a name that already exists gets the next version letter).

## Where the project lives
GitHub repo `HorizonBudget/F4-FREE-` (https://github.com/HorizonBudget/F4-FREE-) is the home copy, and David works from Claude Code cloud sessions. After each change, republish `index.html` to the artifact above so the viewable page stays current. David is a beginner with git and GitHub, so give him very basic step-by-step instructions.

The artifact also carries a full copy of the files, as a backup. The page is `index.html`. Every other file below is published alongside it at the same path (`CLAUDE.md`, `package.json`, `tools/*`, `reference/**`).
- To work on it, read the artifact. Pull the files you need with `Artifact` `action:"read"` + `path`/`paths`; they land in the scratchpad. Edit them there.
- To save, republish to the same URL with `files` for anything that changed. A publish that leaves files out keeps them.
- Node isn't installed. Run checks in the built-in browser: serve the folder with `python -m http.server`, then use `javascript_tool` against the page globals (`P`, `M`, `PREP`, `sample`, `fk3`, `lowest`).

## Browser version (GitHub Pages)
The repo is public with Pages on: https://horizonbudget.github.io/F4-FREE-/ serves `index.html` from `main` (updates a minute after each push). Keep the `<!doctype>`/viewport head at the top of index.html, or phones render it at desktop width. Outside Claude there's no app database, so data stays in that browser's localStorage.
- Device settings must survive updates: never rename the localStorage keys (`hw-gear`, `hw-outfit`, `hw-logo`, `hw-filter`, `hw-cat`, `hw-sort`, `hw-mine`, `hw-timer`, `hw-custom`), the `store` fields, workout `id`s or `GEAR` ids. Only add new keys/fields, with defaults for old saves.
- Home-screen icon: `setIcon()` points `apple-touch-icon` at a PNG of the chosen logo (static `apple-touch-icon.png`, Sunrise, is the fallback; `manifest.webmanifest` uses `icon-192/512.png`). Full-screen sheets (picker, paste, describe) call `lockSheet(pk)`/`unlockSheet()` so iOS doesn't scroll the page when the keyboard opens.

## Layout
- `index.html` is the source of truth. It contains the data, the poses, the engine and the UI.
- `tools/check.js` is the anatomy checker. It flags elbows or knees that bend backward (flex below -8 or above 160). Run `npm run check`; empty output means it passed.
- `tools/shot.js` checks that every move and pose key exists, then takes screenshots of the list and a few detail views (they land in the current directory). Run `npm run shots`.
- `reference/frames/` holds frames extracted from the original screen recording.
- `reference/engine3d.original.js` is the engine before it was spliced into index.html. It is for reference only; edit the engine in index.html.

## Data model (inside index.html)
- `W` is the list of workouts: `{id, name, ver, type, cat, dur, ex:[[displayName, moveKey]|null...]}`. `type` is the equipment (Weighted/Bodyweight) and `cat` the workout type (Resistance/Cardio/Hybrid/Recovery). New versions of a workout get the next letter. Workouts with `ex:null` were not opened in a recording yet. A move missing from `M` shows a stand-in.
- `BADGE` sets each workout's colored initials badge.
- `P` is the pose dictionary. Poses are built with `S(torsoAngle, arms, legs, extra)` and `mk(basePose, overrides)`. `F` (`v:1`) is the base front-view pose.
  - Angles: 0 means pointing down. 90 means forward in the sagittal plane, or outward in the frontal plane.
  - Each limb is `[upper, lower]`. `pa1`, `pa2`, `pl1` and `pl2` blend each limb's plane (0 = sagittal, 1 = frontal).
  - `r` is torso twist.
  - Machine poses use `fixed:[x,y]` to set the hip in world coordinates.
- `M` is the movement dictionary: `moveKey -> {f:[poseNames], d:secondsPerTransition, scene?}`.
- The camera is a fixed three-quarter view (yaw -35°, pitch 17°). Figures are drawn back to front by depth.

## Conventions
- Claude acts as the manager and asks David questions when needed. Use subagents only when a task really needs them (big or parallel work), and keep usage low; do small tasks directly.
- David likes very brief replies.
- After any pose change, run `npm run check`. Then look at the screenshots to confirm it reads right.
- Feet keep a fixed right angle to the shin, so they don't flip. The one exception is the ankle bend `ank()`: it flattens the foot by up to 30° when the shin leans forward (squats), and it is continuous.
- Grounding happens every frame (`lowest()`, which counts the toes). Hands bend flat at the wrist (`handTip()`). When both keyframes have the hands down, the hands stay planted.
- Contacts are planned per move (`plantPlan()`): a hand or foot on the floor stays where it landed and its limb bends to reach it (`reach()`, 2-link IK). A foot that lands somewhere new steps in an arc. Moves with `travel`, slider moves (`slide*`) and keyframes with different authored offsets glide instead. `npm run check` also flags contacts that lift or slide.
- Pose helpers: `ik(x,h,s)` places an ankle, `pf` points the toes down, `lr1`/`lr2` swing a leg out at the same height, `mx` moves forward in any view. Motion between keyframes is a monotone cubic spline through the neighbouring keyframes (`spl`, `blend4`), so it keeps moving through in-between keyframes and only slows where a joint turns around; to hold still, repeat a keyframe. (`smooth`/`flow` flags are now ignored.) Joint bend side is per keyframe (`side()`), so knees/elbows never flip at a keyframe.
- Limbs out of one plane: `arms(u1,f1,u2,f2,r)`, `armsTo(t,r,A1,A2,e1,e2)` (wrist targets + elbow hints) and `legs(...)` set `ya1/ya2/yl1/yl2` (yaw of the forearm / shin). Such limbs blend by direction and skip contact IK. `pf1`/`pf2` raise one heel.
- Outfits: `OUTFITS` (part colors + extras drawn in `outfitExtras`); `pick:1` shows one in the app's picker (logo button > Figure, saved as `hw-outfit`). Others are previews only.
- Workout log: `store.log` in `app/store` (`{id,wid,name,ver,type,cat,date,at,secs,o,st}` snapshot). Done page "Track workout?", detail "Log past workout" (date, ~30 min settings), `#history` calendar (dot color = cat via `CATC`, ring = Bodyweight), `#history/<id>` entry. List sort "Least recent". Recovery workouts are hidden.
- Start screen fits ~30 min (`fit30`). Run screen is tinted per logo theme (`RUNC` work/rest) with big Round/Station boxes (`whereHTML`).
- Props: `ph` moves a single weight from hand 1 (0) to hand 2 (1); `g1`/`g2` turn a dumbbell to a hammer grip.
- Camera per move: `view:<deg>` on a move turns the figure for that move (`view:-55` faces the camera, `view:55` true side view). Use it when an exercise reads better from another angle.
- Lookup proposals: `ALT[moveKey]={alt, why, src}` (blocks right after `const ALT={}`) puts the current and a proposed version side by side on the review page (Compare). David picks: status `good` = keep current, `alt` = use proposed (then point the stations at the alt move, or replace the move with it), `fix` = neither.
- My equipment (logo button > My equipment): `GEAR` is the equipment table (`id` = the key `propOf`/`sceneOf`/machine scenes use, `label`, `sub` = ordered substitute gear, plus `words`/`word` to rename a station, `strip` for gear that can just be dropped, `as` = stand-in station for machines/rope). Unticked ids live in localStorage `hw-gear` and `store.gear`; default = all owned. To add equipment, add a row (and teach `propOf`/`sceneOf` to spot it).
- Swaps: `gearW(w)` returns the workout with each station needing missing gear swapped (`gearSt` -> `gearStep`): same move renamed to a substitute gear the library already uses with that move (`GUSED`), else the gear dropped, else a pattern stand-in from `GSWAP[move]` (weighted ones first), else a close bodyweight library station, else bodyweight `GSWAP`, else Burpee. Only existing moves. `route()` and `stationsOf` use it (not the editor); swapped stations carry `.was` (shown as "Swapped for ...") and workouts with swaps get the "Adapted" tag.
- Move flags: `hold:[k..]` holds contacts only at those keyframes, `toe:1` plants feet by the toes (pikes), `pair:1` glides only between keyframes with different offsets.

## New recordings
When David attaches a screen recording (or says he uploaded one to the repo):
1. Extract frames with `ffmpeg` into `reference/frames/`.
2. Use subagents to read each workout's stations from the frames.
3. Map each station to an existing move. Build any new move right away.
4. Mark unreadable stations as `null` (shown as "Unknown"). Don't ask.
5. Run `npm run check` and the screenshots. Have a subagent compare them against the recording.
6. Commit and push to `main`, then republish the artifact (page and changed files).
7. Report in as few words as possible, for example: "Added Empire, Liberty. 3 new moves. Goat #4 unknown."

## Next up
- David will record more videos. Add the exercises for the workouts that still have `ex:null`.
