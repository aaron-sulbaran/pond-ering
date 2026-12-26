<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/opener-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/opener-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/opener-night.webp">
  <img src="media/opener-day.webp" width="100%" alt="Pond-ering. A koi pond behind your chat in the Claude Code desktop app. The pond slips under calm water while the title reads Pondering, then comes back.">
</picture>
</p>

<p align="center">
<a href="#try-it"><picture><source media="(prefers-color-scheme: dark)" srcset="media/go-try-night.png"><img src="media/go-try-day.png" width="160" alt="Try it"></picture></a>
<a href="#install"><picture><source media="(prefers-color-scheme: dark)" srcset="media/go-install-night.png"><img src="media/go-install-day.png" width="160" alt="Install"></picture></a>
<a href="#how-it-behaves"><picture><source media="(prefers-color-scheme: dark)" srcset="media/go-how-night.png"><img src="media/go-how-day.png" width="160" alt="How it behaves"></picture></a>
<a href="#what-it-can-see"><picture><source media="(prefers-color-scheme: dark)" srcset="media/go-see-night.png"><img src="media/go-see-day.png" width="160" alt="What it can see"></picture></a>
</p>

A pixel-art koi pond that lives behind your chat, for while Claude is pondering. Your words stay on calm, flat water, and the pond moves in the space beside them.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/hero-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/hero-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/hero-night.webp">
  <img src="media/hero-day.webp" width="100%" alt="The Claude Code desktop app with koi and lily pads in the water on both sides of the chat.">
</picture>
</p>

## Try it

<table>
<tr>
<th width="33%">Feed them</th>
<th width="33%">Look away</th>
<th width="33%">Leave it open</th>
</tr>
<tr>
<td><picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/feed-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/feed-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/feed-night.webp">
  <img src="media/feed-day.webp" width="100%" alt="The cursor clicks the water. A ripple spreads and a red and white koi comes for the crumb.">
</picture></td>
<td><picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/wait-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/wait-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/wait-night.webp">
  <img src="media/wait-day.webp" width="100%" alt="Claude finishes, and a white koi with a red spot swims up beside the message box.">
</picture></td>
<td><picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/visit-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/visit-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/visit-night.webp">
  <img src="media/visit-day.webp" width="100%" alt="A rubber duck floats down between the lily pads beside the chat.">
</picture></td>
</tr>
<tr>
<td valign="top">Click open water to drop a crumb, and the nearest koi comes for it. Rest your cursor on the water and one comes to look at you.</td>
<td valign="top">Let Claude work. When it is your turn again, a koi swims up to the message box and waits there.</td>
<td valign="top">One koi travels at a time and the others rest. Every few minutes something drops by.</td>
</tr>
</table>

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/swim-right-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/swim-right-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/swim-right-night.webp">
  <img src="media/swim-right-day.webp" width="100%" alt="">
</picture>
</p>

## Install

Run this once in a terminal. Then start a new session in the desktop app and send a message. The pond comes with your first one.

```
claude plugin install pond-ering --marketplace aaron-sulbaran/pond-ering
```

You can also add it inside the app. Press **+** beside the message box, choose **Plugins**, then **Add marketplace**, and enter `aaron-sulbaran/pond-ering`. The names of those buttons can differ a little between versions.

It shows in the desktop app's Code tab. Your terminal stays as it is. So far it has only run on a Mac, so on Windows you'd be the first to try it.

<details>
<summary>Take it out again</summary>

```
claude plugin uninstall pond-ering@pond-ering
```

</details>

## Make it yours

Type `/pond` and change it while you watch. Or tell Claude, in your own words: "only two koi in this project", or "I want more visitors".

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/card-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/card-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/card-night.webp">
  <img src="media/card-day.webp" width="100%" alt="The card that /pond opens above the message box, with two koi chosen and two koi in the water beside the chat.">
</picture>
</p>

| | You can have | If you don't choose |
| --- | --- | --- |
| **Koi** | 0 to 6, or as many as fit | as many as fit |
| **Visitors** | none, sometimes, often | sometimes |
| **Movement** | still, calm, normal, lively | normal |
| **Lily pads** | few, normal, many | normal |

A choice holds for the project you're in, or for every project if you say so. You get the koi you ask for as far as they fit beside the chat. If your computer gets busy, some still leave for a while.

Still is calm water with no koi. It's the choice for when you're on battery, because the app has nothing to redraw then.

## How it behaves

### It makes room

Open the session list or a panel, and the pond slips under calm water, waits until everything lies still, and comes back up where there's space.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/panels-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/panels-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/panels-night.webp">
  <img src="media/panels-day.webp" width="100%" alt="The side panel opens, then the session list. Each time the pond fades, and comes back fitted to the space that is left.">
</picture>
</p>

### It has a day and a night

It follows the app's light and dark mode.

<p align="center">
<img src="media/daynight.png" width="100%" alt="The same window, its left half at night and its right half by day.">
</p>

At night the moon on the water has the shape of the real one.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/moons-night.png">
  <img src="media/moons-day.png" width="100%" alt="The moon in the water in eight shapes, from new to full to old. The full one has a rabbit on it.">
</picture>
</p>

### Somebody may drop by

Who comes depends on whether it's day or night in the app, and on the time of year where you live. Cherry petals fall from March to May, maple leaves from September to November, and snow from December to February. In most places south of the equator it's the other way around, so the snow comes in June, and the moon is turned as well.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/visitors-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/visitors-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/visitors-night.webp">
  <img src="media/visitors-day.webp" width="100%" alt="Twelve close-ups: a frog, a turtle, a dragonfly, a moth, a shooting star, rain, snow, cherry petals, maple leaves, a golden koi, a rubber duck, and one more if you can call it.">
</picture>
</p>

### It stays out of the way

The koi settle down while you type. When your computer is busy, a few of them leave and come back later. If you've asked your system for less motion, nothing moves at all.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/room-night.png">
  <img src="media/room-day.png" width="100%" alt="Three small windows: six koi when there is room to spare, three on a busy computer, and calm water with less motion or while loading.">
</picture>
</p>

### Some projects can stay as they are

One more option, "Folders to leave alone", keeps the app's own look in the folders you name, with commas between them. A name also covers folders that begin with it. To set it, run `/plugin configure pond-ering@pond-ering` in Claude Code in a terminal. If you got the pond from Anthropic's directory, use the name that `claude plugin list` shows.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/folders-night.png">
  <img src="media/folders-day.png" width="100%" alt="With shop in the setting, sessions in shop and shop-worktrees keep the look of the app, and recipes and notes have the pond.">
</picture>
</p>

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/swim-left-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/swim-left-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/swim-left-night.webp">
  <img src="media/swim-left-day.webp" width="100%" alt="">
</picture>
</p>

## What it can see

It runs on your computer, makes no network calls and has no server of its own. All it keeps is what you chose. These are the main things it looks at.

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/see-night.png">
  <img src="media/see-day.png" width="100%" alt="A drawing of the window with five notes: how long the title is, when a turn starts and ends, which folder, that you are typing but never what, and how wide the chat is.">
</picture>
</p>

<details>
<summary>Everything it looks at, in words</summary>

- **That you're typing, and that you sent a message.** The app hands every mod that asks the words as well. This one never looks at them.
- **How long the session's title is**, so that the water can start beside it. The title comes when a session starts and with each message you send. The mod counts its letters and forgets it.
- **Where your cursor is and when you click**, so that a koi can come.
- **When a turn starts and ends**, and when Claude is waiting for you.
- **How wide the chat is, where the message box stands and how big the window is**, so that the water stops where your words begin, and whether the app is light or dark.
- **How smoothly the app is drawing**, so that some koi can leave when your computer is busy.
- **The session's folder and the repository it's in**, so a project can have choices of its own, and whether the desktop app is showing the session.
- **The date and your time zone**, for the season and the moon.
- **What you chose.** That is the only thing it keeps, in its own storage on your computer. A choice for one project is kept with that project's path until you undo it with `/pond`.
- **What you tell Claude about the pond.** So that Claude can change it, the mod gives Claude a small tool. Its description and your pond choices are part of the conversation, like any other tool. The app doesn't ask you before Claude uses it, and it can only change the four choices above.

</details>

<details>
<summary>What each part of the code does</summary>

It makes no network calls and sends nothing anywhere. It runs no commands and no other tools, reads no files and no environment variables, and doesn't change the app's settings. Everything that asks the app for something is in one file, `plugin/hooks/register.tsx`.

| In the code | What it's for |
| --- | --- |
| `session.start`, `session.attach` | Sets the look and reads your choices, and adds `/pond` and the tool once the desktop app shows the session. A script's session gets the colors, which nothing there draws, but not the command or the tool. |
| `prompt.edit`, `classic.UserPromptSubmit`, `turn.start`, `turn.complete`, `session.state` | Tells the pond that you're typing, that Claude is working, or that it's your turn. Each of them passes on what it hears unchanged. At the start of a turn the mod also reads your choices again, in case another session changed them. |
| `classic.SessionStart`, `classic.UserPromptSubmit` | The length of the session's title. |
| `ui.render` | Draws the pond and the card that `/pond` opens. For the space beside the message box it draws nothing and only reads how wide the chat is. |
| `command.run` | Opens the card when you type `/pond`. |
| `tool.call` | Answers the mod's own tool, `mcp__pond-ering__settings`, and hears no other. |
| `$.store` | Keeps what you chose: how many koi, visitors, movement and lily pads. |
| `$.session.repo` | Finds the project's folder, so that its worktrees share its choices. |
| `plugin/hooks/pond.ts` | The drawing. It runs on the graphics chip and can't reach anything else. |

</details>

## If something looks wrong

**There's no pond.** Start a new session, because a session picks up a mod when it starts. The pond shows in the desktop app's Code tab and not in a terminal. If another theme is set after this one, that one shows.

**The page for a new session has the colors and no pond.** The app draws that page itself. The pond comes once you send your first message.

**An older chat has the colors and no pond until you type.** The pond runs inside the chat, so it needs the app to have started that chat. The app does that when you click on it, unless many others are running already. Then it waits until you type. Chats with Remote Control on keep running, so turn that off where you don't need it.

**The pond is gone from every chat, and only the colors are left.** That happens when the app's graphics crash, for instance while a 3D program needs most of the memory. The app then leaves out the scene that was up, even after a restart, until it gets another one. Type `/pond` and press **Pond gone? Bring it back**, or tell Claude to bring the pond back. If the crash was less than five minutes ago, wait a little first. If it keeps happening with nothing else running, the pond is too much for that computer, and Still is the better choice.

**The water is flat and there are no koi.** You get that while a session opens, when your system asks for less motion, and when Movement is set to still. The app can also stop the pond if it's too much for your computer. A new session brings it back.

**The pond is over your words or in the wrong place.** Open or close the session list once, and the pond finds its place again. If it doesn't, type `/pond`, choose Still and then Normal. The pond then starts over.

**It uses too much battery.** Any moving background makes the app redraw all the time while you look at it. Type `/pond` and choose Still.

**You have an older version.** If you installed it with the command above, run this in a terminal and start a new session. If you got it from Anthropic's directory, updates come from there. Version 1.3.0 keeps choices for every project in a new place, so please make those once more.

```
claude plugin update pond-ering@pond-ering
```

**It's something else.** Open an [issue](https://github.com/aaron-sulbaran/pond-ering/issues). Say how big your window is and which panels are open, and add a screenshot if there's nothing private in it.

## How it's made

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="media/layers-night.png">
  <img src="media/layers-day.png" width="100%" alt="Five pictures of one corner of the pond: the water, the pads, the koi, the calm water for words, and all of it together.">
</picture>
</p>

The whole pond is one file, `plugin/hooks/pond.ts`, in the app's shader language.

<details>
<summary>Working on it</summary>

- `plugin/` is the mod. `demo/` is a page where you can try the pond, drawn on a canvas.
- `media/stage/` is the film set for the pictures here, and `media/film.mjs` films it. `media/readme.py` writes this page.
- `colors/` works out the app's colors: change a few in `build.mjs` and run it.
- `checks/` runs the pond without the app: a stand-in for the shader language plays it the way the app does. They need Node 24 and nothing else.

| Check | What it asks |
| --- | --- |
| `layout.mjs` | Is the pond where the app is, and never seen anywhere else? Run it after any change to where things lie. |
| `glide.mjs`, `crowd.mjs`, `crowdswim.mjs` | Do panels, pads and koi come and go as they should? |
| `act.mjs 1` to `act.mjs 10` | Does it answer clicks, typing and waiting? |
| `settle.mjs <frames a second>` | How long until the pond lies still after a panel or the window changes, by the clock on the wall? |
| `chance.mjs <how many> <one, two, win or many>` | The same for random changes, one or several in a row. Does it always end up in the right place? |
| `soak.mjs <seed> <seconds>` | Does it survive rough handling, with every number checked? |
| `flash.mjs dark stir` | Does it flicker? |
| `shot.mjs rail dark` | A picture of it. |

```
claude plugin validate plugin
node checks/mod.mjs
```

</details>

## Credits

Made by [Aaron Sulbaran](https://github.com/aaron-sulbaran) with Claude. The koi are drawn after real varieties, among them kohaku, sanke, asagi and chagoi. The rabbit in the full moon is an old story across East Asia.

The app's colors were worked out with the color helper from Claude Code's own guide to making mods. That helper, `colors/make-colors.js` with its types, is used as the guide says. The rest is under the [MIT license](LICENSE). If you like koi, Anthropic's `theme-examples` plugin has a Koi Pond as well, with sound.

This is an unofficial project. Anthropic didn't make it and doesn't endorse it. The app in the pictures is a copy with made-up sessions in it. Its icons are from [Lucide](https://lucide.dev), and its letters are Albert Sans and DotGothic16.

<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="media/closing-night-still.png">
  <source media="(prefers-reduced-motion: reduce)" srcset="media/closing-day-still.png">
  <source media="(prefers-color-scheme: dark)" srcset="media/closing-night.webp">
  <img src="media/closing-day.webp" width="100%" alt="Happy pondering. Koi swim on both sides of the words.">
</picture>
</p>
