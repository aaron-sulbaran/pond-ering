// Works out the app's colors from the few below and writes plugin/hooks/colors.ts: node colors/build.mjs. make-colors.js is a copy of
// the helper in Claude Code's own guide to making mods. The mod ships only the finished values.
import { writeFileSync } from 'node:fs'

import { makeColors } from './make-colors.js'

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

const colors = {
  ...theme,
  inputs: {
    light: { ...theme.inputs.light, 'bg-user-message': '#a7c6d9', 'text-user-message': '#0f1e32' },
    dark: { ...theme.inputs.dark, 'bg-user-message': '#2a3164', 'text-user-message': '#e4e7f2' },
  },
}

const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
if (unpainted !== undefined) throw new Error(unpainted)

const rows = mode => Object.entries(mode).map(([name, value]) => `      '${name}': ${JSON.stringify(value).replaceAll('"', "'")},`).join('\n')
writeFileSync(
  new URL('../plugin/hooks/colors.ts', import.meta.url),
  `// The app's own colors in the tones of the pond, by the names the app gives them. Written by colors/build.mjs, not by hand.
import type { ThemeColors } from 'claude-code'

export const COLORS: ThemeColors = {
  v: ${colors.v},
  id: '${colors.id}',
  label: '${colors.label}',
  inputs: {
    light: {
${rows(colors.inputs.light)}
    },
    dark: {
${rows(colors.inputs.dark)}
    },
  },
}
`,
)
