# How the pond is drawn

A map of `plugin/hooks/pond.ts`. It is kept here because the app takes a scene of at most 131,072 bytes, comments and all.

## Passes, in order

```
  hub     16 x 3, float. Row 0 is the layout, worked out from the message box. Row 1 is what the pond knows and what it
          asks for this frame. Row 2 is presses, crumbs and the hand's stroke. The columns are listed below.
  calm    one texel an art pixel. How deep the water lies there, and on which sides of it the words' calm water begins.
  guest   9 x 1, float. Who is visiting, one at a time: a school of fry, a frog, rain, and the rest.
  koi     26 x 8, float. Seven that live here at most and one guest, a row each.
  drops   14 x 2, float. Everything that touches the surface this frame, but for the hand.
  stir    one texel an art pixel, float. How far all of that, and the hand's stroke, press the water down.
  swell   the same, twice a frame: the surface itself, how high it stands and how fast it moves.
  pads    56 x 4, float. Every pad's home, drift, place on the grid and look.
  spine   35 x 8. The held pose with its swimming wave: x, y from the held place and the direction to the nose.
  parts   10 x 8. Fins, eyes, whiskers, bounds and drawing order.
  fish    576 x 72. Each koi drawn once, in a tile of its own: color number and whether it throws a shadow.
  ink     every color for this moment between night and day, one texel each.
  stage   one texel an art pixel: whatever lies on or in the water, painted back to front by one draw.
  lily    the same for the pads.
  art     one texel an art pixel: the finished pixel art, words' ground and all.
  view    the picture: the art with hard edges at any sharpness.
```

## What the hub's columns hold

Four numbers each, by row and column. The box is the message box, its sides as shares of the window.

```
Row 0: 0 W, H, box left, box right   1 box top, open left, open right, narrow   2 how thin each margin is, when the box last moved or -1, zones
       3 -, -, koi wanted, can call   4 and 5 the two margins   6 all the open water   7 the moon's place and size, laid out anew
       8 to 15 each koi: length, kind, margin. The fourth of each belongs to the layout: 8 art pixels in a point, 9 how much of
       the pond shows, 10 to 12 where the box was and how wide the screen a frame ago, 13 the chat's width then, 14 and 15 the
       chat and the screen as they last lay still
Row 1: 0 session list, where the chat ends, box left, box right   1 box top, told nothing yet (1) or 2 more than when it was laid out or went on moving, everything new, clouds blown
       2 day, hush, rise, last stirred   3 traveler, next act, last act, the one before
       4 order, who, who follows, was busy   5 caller, calm until, visitor, sated until
       6 circle: until, x, y, r   7 who circles, both, next circle, side   8 moon x, y, last hit, how wide a letter is
       9 pointer x, y, speed, heading   10 where it stopped, since, when it came   11 turning, when that last changed, last moved, whirled
       12 a press this frame: x, y, on what (1 water, 2 the moon, 3 a pad, 4 a visitor), pad   13 a fright: x, y, when, now
       14 next press, the panels moved, sent to look, the moon circled
       15 the chat and the box's letters as last told, what stood beside the chat when it last lay still, the list when it is open. In points
Row 2: 0 to 3 presses: x, y, when, and how they touch the water (see drops)   4 to 7 their crumbs: whose, eaten
       8 the hand's stroke this frame, from and to   9 how hard it presses, how churned the water is, how far panels moved, and how churned it was
       10 the low wave: since when, where its middle is, how long, how far its ends trail
       11 which edge, from how far, next one, and how far the last frames say that the computer is busy
       12 how it goes this frame: where its edge is, how far off, how hard it is pushed, and how much company there is room for
```

## Where the drawings are

Where each list starts in DATA: MARKS 0, PROFILE 33, RAFTS 44, LOTUS0 70, LOTUS1 85, LOTUS2 93, RABBIT 98, FROG 118, FROGLEAP 129, DRAGONFLY 144, DRAGONFLYDOWN 155, MOTH 166, MOTHB 168, TURTLE 170, TURTLEB 186, DUCK 202, LEAF 219, PETALA 222.

## Colors

Every color by night and by day: 0 to 4 water, then 5 shade, 6 sky, 7 skyDim, 8 ripple, 9 veil, 10 white, 11 whiteShade, 12 whiteLight, 13 red, 14 redShade, 15 redLight, 16 ink, 17 inkShade, 18 inkLight, 19 gold, 20 goldShade, 21 goldLight, 22 slate, 23 slateShade, 24 slateLight, 25 tea, 26 teaShade, 27 teaLight, 28 fin, 29 finTip, 30 padRim, 31 padDark, 32 petal, 33 petalShade, 34 petalDeep, 35 heart, 36 to 38 pads, from 39 the visitors' n g G l k b B h w W W w q s S k t T y Y o k r R e o m M a A.

## What a koi's columns hold

```
0 x, y, heading, speed   1 turn rate, beat, tail swing, depth   2 mode, since, goal x, y   3 bearing, next push change,
pushing, how it means to lie   4 its curve, its pad, its margin, what the trip is for   5 length, level, fin phase, kind
6 held x, y, beat, fins   7 held flare, held swing, lift, next nibble   8 the best place to go lately: x, y, lie, score
9 a pad to shelter under and how, a pad to graze at and how   10 how it last touched the water: x, y, when, kind
11 to 23 the joints: x, y, and the held pose from the head   24 the place being weighed   25 how long it stays, sips, a new pose this frame
```

## How it finds its place again

The app looks for the message box four times a second and tells the chat's width by another way, a little earlier or later. The pond
goes under calm water at the first change. As soon as both are new, the box is as wide as it should be in a chat of that width and
the session list ends where it did, the pond lies still two or three frames later and comes up. It waits longer (0.3 s) when only one
of them is there to go by or while an edge is being dragged, so that it does not flicker, and a second when the two contradict each
other.

The pond's clock is an average of the time between frames that never counts more than a twentieth of a second. At three frames a
second a wait of 0.3 s takes two real ones. `node checks/settle.mjs 30,10,3` plays the app by the real clock and says how long it all takes.
`node checks/chance.mjs 200 win` does the same for random changes.

How wide the app's letters are is only learned at the start and from a box that has lain still for a second. In the middle of a window's
change the box is still a share of the old window, and a width learned from that once stayed wrong for good.
The app says a window's new size only once the picture under the pond is ready, while the box is already a share of the new one. Until
then the box does not fit the chat, and that is how the pond knows to wait.
