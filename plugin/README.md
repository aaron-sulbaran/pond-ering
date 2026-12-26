# Pond-ering

![Pond-ering. A koi pond behind your chat in the Claude Code desktop app](media/opener-night.webp)

A pixel-art koi pond that lives behind your chat in the Claude Code desktop app, for while Claude is pondering. Your words stay on calm, flat water, and the pond moves in the space beside them.

![The app with koi and lily pads on both sides of the chat, half at night and half by day](media/daynight.webp)

## Three things to try

1. **Feed them.** Click open water to drop a crumb, and the nearest koi comes for it. Rest your cursor on the water and one comes to look at you.
2. **Look away.** Let Claude work. When it is your turn again, a koi swims up to the message box and waits there.
3. **Leave it open.** One koi travels at a time and the others rest. Every few minutes something drops by.

Who comes depends on whether it's day or night in the app, and on the time of year where you live. Cherry petals fall from March to May, maple leaves from September to November, and snow from December to February. In most places south of the equator it's the other way around, so the snow comes in June, and the moon is turned as well.

There's one visitor that only comes if you work out how to call it.

## Install

If you're reading this in Anthropic's directory, install it there. Otherwise run this once in a terminal:

```
claude plugin install pond-ering --marketplace aaron-sulbaran/pond-ering
```

Then start a new session in the desktop app and send a message. The pond comes with your first one. It shows in the Code tab, and your terminal stays as it is. So far it has only run on a Mac, so on Windows you'd be the first to try it.

To take it out again, remove it where you installed it, or run `claude plugin uninstall` with the name that `claude plugin list` shows.

## Make it yours

Type `/pond` and change it while you watch. Or tell Claude, in your own words: "only two koi in this project", or "I want more visitors".

| | You can have | If you don't choose |
| --- | --- | --- |
| **Koi** | 0 to 6, or as many as fit | as many as fit |
| **Visitors** | none, sometimes, often | sometimes |
| **Movement** | still, calm, normal, lively | normal |
| **Lily pads** | few, normal, many | normal |

A choice holds for the project you're in, or for every project if you say so. You get the koi you ask for as far as they fit beside the chat. If your computer gets busy, some still leave for a while.

Still is calm water with no koi. It's the choice for when you're on battery, because the app has nothing to redraw then.

## Good to know

- It has a day and a night, for the app's light and dark mode. At night the moon on the water has the shape of the real one.
- When you open a panel, the pond slips under calm water and comes back where there's space.
- The koi settle down while you type. When your computer is busy, a few of them leave and come back later.
- If you've asked your system for less motion, you get calm water and nothing moves. You get the same while a session opens, or if the app decides that the pond is too much for your computer.
- A session has one theme at a time. If another theme is set after this one, that one shows.
- One more option, "Folders to leave alone", keeps the app's own look in the folders you name, with commas between them. A name also covers folders that begin with it. To set it, run `/plugin configure pond-ering@pond-ering` in Claude Code in a terminal. If you got the pond from Anthropic's directory, use the name that `claude plugin list` shows.

## What it can see

It runs on your computer, makes no network calls and has no server of its own. All it keeps is what you chose. The picture shows the main things it looks at, and the list has all of them.

![A drawing of the window that shows the five things the mod looks at](media/see-day.png)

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

## What each part of the code does

It makes no network calls and sends nothing anywhere. It runs no commands and no other tools, reads no files and no environment variables, and doesn't change the app's settings. Everything that asks the app for something is in one file, `hooks/register.tsx`.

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
| `hooks/pond.ts` | The drawing. It runs on the graphics chip and can't reach anything else. |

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

## Credits

Made by [Aaron Sulbaran](https://github.com/aaron-sulbaran) with Claude. The koi are drawn after real varieties, among them kohaku, sanke, asagi and chagoi. The rabbit in the full moon is an old story across East Asia.

The app's colors were worked out with the color helper from Claude Code's own guide to making mods. The mod is under the [MIT license](LICENSE). If you like koi, Anthropic's `theme-examples` plugin has a Koi Pond as well, with sound.

This is an unofficial project. Anthropic didn't make it and doesn't endorse it. The app in the pictures is a copy with made-up sessions in it. Its icons are from [Lucide](https://lucide.dev), and its letters are Albert Sans and DotGothic16.
