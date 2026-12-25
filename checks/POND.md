# How the pond is drawn

A map of `plugin/hooks/pond.ts`. It is kept here because the app takes a scene of at most 131,072 bytes, comments and all.

## Passes, in order

```
  hub     16 x 3, float. Row 0 is the layout, worked out from the message box. Row 1 is what the pond knows and what it
          asks for this frame. Row 2 is presses, crumbs and the hand's stroke. The columns are listed above the pass.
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

## Where the drawings are

Where each list starts in DATA: MARKS 0, PROFILE 33, RAFTS 44, LOTUS0 70, LOTUS1 85, LOTUS2 93, RABBIT 98, FROG 118, FROGLEAP 129, DRAGONFLY 144, DRAGONFLYDOWN 155, MOTH 166, MOTHB 168, TURTLE 170, TURTLEB 186, DUCK 202, LEAF 219, PETALA 222.

## Colors

Every color by night and by day: 0 to 4 water, then 5 shade, 6 sky, 7 skyDim, 8 ripple, 9 veil, 10 white, 11 whiteShade, 12 whiteLight, 13 red, 14 redShade, 15 redLight, 16 ink, 17 inkShade, 18 inkLight, 19 gold, 20 goldShade, 21 goldLight, 22 slate, 23 slateShade, 24 slateLight, 25 tea, 26 teaShade, 27 teaLight, 28 fin, 29 finTip, 30 padRim, 31 padDark, 32 petal, 33 petalShade, 34 petalDeep, 35 heart, 36 to 38 pads, from 39 the visitors' n g G l k b B h w W W w q s S k t T y Y o k r R e o m M a A.
