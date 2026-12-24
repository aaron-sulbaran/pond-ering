# Pond-ering

A pixel-art koi pond that lives behind your chat in the Claude Code desktop app, for while Claude is pondering.

![Pixel-art koi swim among lily pads around the reflection of a full moon](plugin/media/pond.gif)

Your words stay on calm, flat water. The pond fits itself into the space beside them, and moves over when you open a panel.

![The pond on both sides of a chat, from the demo page](plugin/media/chat.png)

## Install

In a terminal, once:

```
claude plugin install pond-ering --marketplace aaron-sulbaran/pond-ering
```

Then start a new session in the desktop app.

You can also add it inside the app. Press + beside the message box, choose Plugins, then Add marketplace, and enter `aaron-sulbaran/pond-ering`. The names of those buttons can differ a little between versions.

It shows in the desktop app's Code tab. Your terminal stays as it is.

## Three things to try

1. **Feed them.** Click open water to drop a crumb. The nearest koi comes for it. Rest your cursor on the water and one comes to look at you.
2. **Look away while Claude works.** When it's your turn again, a koi swims up to the message box and waits there.
3. **Leave it open all day.** One koi travels at a time and the others rest, some of them under the pads. Now and then something visits. What visits depends on the hour and the time of year.

There's one visitor that only comes if you work out how to call it.

## Good to know

- It has a day and a night, for the app's light and dark mode.
- At night, the moon on the water has the shape of the real one.
- The pads lie somewhere new each day.
- The koi settle down while you type.
- When your computer is busy, a few koi leave. They come back later.
- If you've asked your system for less motion, you get calm water and nothing moves. You get the same while a session opens, or if the app decides that the pond is too much for your computer.
- A session has one theme at a time. If another theme is set after this one, that one shows.

## Leave some projects alone

The mod has one setting, "Folders to leave alone". Sessions in those folders keep the app's own look. Write folder names with commas between them. A name also covers folders that begin with it, so `shop` covers `shop-worktrees` too.

## What it can see

It runs on your computer, keeps nothing and sends nothing anywhere. This is all it looks at:

- That you typed something. It doesn't read what you typed.
- When a turn starts and ends, and when Claude is waiting for you.
- How wide the chat is, so that the water stops where your words begin.
- How long the session's title is, so that the water can start beside it. It asks the app for the title with the app's own `get_session` tool, counts the letters and forgets the words.
- The session's folder, for the setting above, and whether the desktop app started it.

## If something looks wrong

Open an [issue](https://github.com/aaron-sulbaran/pond-ering/issues). Say how big your window is and which panels are open, and add a screenshot if there's nothing private in it.

To take the pond out again:

```
claude plugin uninstall pond-ering@pond-ering
```

## Credits

Made by [Aaron Sulbaran](https://github.com/aaron-sulbaran) with Claude. The koi are drawn after real varieties, among them kohaku, sanke, asagi and chagoi. The rabbit in the full moon is an old story across East Asia.

`hooks/make-colors.js` and its types come from Claude Code's own guide to making mods and are used as that guide says. The rest is under the [MIT license](LICENSE).

If you like koi, Anthropic's `theme-examples` plugin has a Koi Pond as well, with sound.

This is an unofficial project. Anthropic didn't make it and doesn't endorse it.

## Working on it

The mod is in `plugin/`. `plugin/hooks/pond.ts` is the whole pond, written in the app's shader language. `demo/` is the page where you can try it, with the same pond drawn on a canvas. `media/draw.mjs` draws the icon and the moving picture.

`checks/` runs the pond without the app: a stand-in for the shader language plays it the way the app does. They need Node 24 and nothing else.

- `layout.mjs`: is the pond where the app is, and never seen anywhere else? Run it after any change to where things lie.
- `glide.mjs`, `crowd.mjs`, `crowdswim.mjs`: do panels, pads and koi come and go as they should?
- `act.mjs 1` to `act.mjs 10`: does it answer clicks, typing and waiting?
- `soak.mjs <seed> <seconds>`: rough handling, with every number checked.
- `flash.mjs dark stir`: does it flicker?
- `shot.mjs rail dark`: a picture of it.

```
claude plugin validate plugin
claude plugin test plugin
```
