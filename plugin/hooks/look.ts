// The app's own colors around the pond, and the shape of the person's messages.
import type { ThemeColors, ThemeSetArgs, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

export const SCENE = 'pond-ering'

// The page is the pond's own deep water, so the words' ground and the panels are one color. Every surface sits a step from
// it: by night #161a39 up to #242a54, by day #c4d9e4 up to #deeaf0. The main text is 11 to 1 or better on all of them.
const { theme, problems } = makeColors({
  label: 'Pond-ering',
  // Water, a koi's red, a lily pad, a golden koi, and dusk.
  roles: { accent: '#3f7fae', danger: '#d9482f', success: '#3f8b6e', warning: '#c98a2b', pro: '#7a74c4' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#c4d9e4',
        'surface-1': '#d3e3eb',
        'surface-2': '#deeaf0',
        'text-primary': '#0f1e32',
        'text-secondary': '#22354c',
        'text-muted': '#33485f',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#161a39',
        'surface-1': '#1d2247',
        'surface-2': '#20264d',
        'surface-3': '#242a54',
        'text-primary': '#e4e7f2',
        'text-secondary': '#c6cce4',
        'text-muted': '#a6aed0',
      },
    },
  },
})
export const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

const colors: ThemeColors = {
  ...theme,
  inputs: {
    light: { ...theme.inputs.light, 'bg-user-message': '#a7c6d9', 'text-user-message': '#0f1e32' },
    dark: { ...theme.inputs.dark, 'bg-user-message': '#2a3164', 'text-user-message': '#e4e7f2' },
  },
}

// No blur, or the art behind a panel would smear. Half opaque: behind the session list and other panes there is only calm
// water, and three tenths is where the faintest text reaches 4.5 to 1 on the darkest of it by day. The rest is margin, so
// that a panel's main text can still be read if a koi strays behind it.
export const LOOK: ThemeSetArgs = { colors, backdrop: { scene: SCENE, glass: { blur: 0, opacity: 0.5 } } }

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
