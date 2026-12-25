# Pond-ering

![Pond-ering. A koi pond behind your chat in the Claude Code desktop app](media/opener-night.webp)

A pixel-art koi pond that lives behind your chat in the Claude Code desktop app, for while Claude is pondering. Your words stay on calm, flat water, and the pond moves in the space beside them.

![The app with koi and lily pads on both sides of the chat, half at night and half by day](media/daynight.png)

## Three things to try

1. **Feed them.** Click open water to drop a crumb, and the nearest koi comes for it. Rest your cursor on the water and one comes to look at you.
2. **Look away.** Let Claude work. When it is your turn again, a koi swims up to the message box and waits there.
3. **Leave it open.** One koi travels at a time and the others rest. Every few minutes something drops by.

There's one visitor that only comes if you work out how to call it.

## Install

```
claude plugin install pond-ering --marketplace aaron-sulbaran/pond-ering
```

Then start a new session in the desktop app. It shows in the Code tab. Your terminal stays as it is.

## Make it yours

Type `/pond` and change it while you watch. Or tell Claude, in your own words: "only two koi in this project", or "I want more visitors".

| | You can have | By itself |
| --- | --- | --- |
| **Koi** | 0 to 6, or as many as fit | as many as fit |
| **Visitors** | none, sometimes, often | sometimes |
| **Movement** | calm, normal, lively | normal |
| **Lily pads** | few, normal, many | normal |

A choice holds for the project you're in, or for every project if you say so. You get the koi you ask for as far as they fit beside the chat. If your computer gets busy, some still leave for a while.

## Good to know

- It has a day and a night, for the app's light and dark mode. At night the moon on the water has the shape of the real one.
- When you open a panel, the pond slips under calm water and comes back where there's space.
- The koi settle down while you type. When your computer is busy, a few of them leave and come back later.
- If you've asked your system for less motion, you get calm water and nothing moves. You get the same while a session opens, or if the app decides that the pond is too much for your computer.
- A session has one theme at a time. If another theme is set after this one, that one shows.
- One more option, "Folders to leave alone", keeps the app's own look in the folders you name, with commas between them. A name also covers folders that begin with it.

## What it can see

It runs on your computer and has no server of its own. All it keeps is what you chose. This is all it looks at:

![A drawing of the window that shows the five things the mod looks at](media/see-day.png)

- **That you typed something.** It doesn't read what you typed.
- **When a turn starts and ends**, and when Claude is waiting for you.
- **How wide the chat is**, so that the water stops where your words begin.
- **How long the session's title is**, so that the water can start beside it. It asks the app for the title with the app's own `get_session` tool, counts the letters and forgets the words.
- **The session's folder and the repository it's in**, so a project can have choices of its own, and whether the desktop app started it.
- **What you chose.** That is the only thing it keeps, on your computer, with the path of the project it's for.
- **What you tell Claude about the pond.** So that Claude can change it, the mod gives Claude a small tool. Its description and your pond choices are part of the conversation, like any other tool.

## If something looks wrong

Open an [issue](https://github.com/aaron-sulbaran/pond-ering/issues). Say how big your window is and which panels are open, and add a screenshot if there's nothing private in it. So far it has only run on a Mac.

## Credits

Made by [Aaron Sulbaran](https://github.com/aaron-sulbaran) with Claude. The koi are drawn after real varieties, among them kohaku, sanke, asagi and chagoi. The rabbit in the full moon is an old story across East Asia.

`hooks/make-colors.js` and its types come from Claude Code's own guide to making mods and are used as that guide says. The rest is under the [MIT license](LICENSE). If you like koi, Anthropic's `theme-examples` plugin has a Koi Pond as well, with sound.

This is an unofficial project. Anthropic didn't make it and doesn't endorse it. The app in the pictures is a copy with made-up sessions in it. Its icons are from [Lucide](https://lucide.dev), and its letters are Albert Sans and DotGothic16.
