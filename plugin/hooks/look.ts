// The app's own colors around the pond, and the shape of the person's messages.
import type { ThemeSetArgs, ThemeStyle } from 'claude-code'

import { COLORS } from './colors'

export const SCENE = 'pond-ering'
/** Calm water under another name, for the moment the pond steps aside. See bringBack in register.tsx. */
export const ASIDE = 'pond-ering-aside'

// No blur, or the art behind a panel would smear. Half opaque: behind the session list and other panes there is only calm
// water, and three tenths is where the faintest text reaches 4.5 to 1 on the darkest of it by day. The rest is margin, so
// that a panel's main text can still be read if a koi strays behind it.
export const lookOf = (scene: string): ThemeSetArgs => ({ colors: COLORS, backdrop: { scene, glass: { blur: 0, opacity: 0.5 } } })

// A message is a bubble with stepped corners, and one small pad is moored at its lower left, tucked under its edge. Four
// points are one art pixel. The drawing is cut in nine: both ornaments sit in corners, so they never stretch, and the two
// corners on a side come to 40 points, which one line of text already fills. The greens are the pond's, held to 3 to 1
// against the words in both modes.
export const STYLE: ThemeStyle = {
  UserMessage: {
    color: 'text-user-message',
    backgroundColor: 'bg-user-message',
    // As much room below the words as above them. Left alone, the app keeps them clear of the whole lower corner.
    paddingTop: 11,
    paddingBottom: 11,
    paddingLeft: 40,
    paddingRight: 18,
    fill: {
      vector: {
        viewBox: [48, 48],
        slice: [8, 8, 32, 32],
        paths: [
          // <pad>
          { color: '#3a8468', d: 'M20 20h8v4h-8zM20 24h8v4h-8zM20 28h8v4h-8zM8 32h20v4h-20zM0 36h28v4h-28zM8 40h16v4h-16z' },
          { color: '#489070', d: 'M12 16h12v4h-12zM4 20h4v4h-4zM12 20h4v4h-4zM0 24h4v4h-4zM0 28h4v4h-4zM0 32h4v4h-4z' },
          { color: '#2f7662', d: 'M28 24h4v4h-4zM28 28h4v4h-4zM28 32h4v4h-4zM28 36h4v4h-4zM4 40h4v4h-4zM24 40h4v4h-4zM8 44h16v4h-16z' },
          { color: '#3f8b6e', d: 'M16 20h4v4h-4zM4 24h4v4h-4zM16 24h4v4h-4zM4 28h8v4h-8zM4 32h4v4h-4z' },
          // </pad>
          { color: 'bg-user-message', d: 'M32 0H40V4H44V8H48V40H44V44H40V48H32V44H28V40H24V8H28V4H32Z' },
        ],
      },
    },
  },
}
