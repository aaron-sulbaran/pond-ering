// What lies under the pond: calm water and nothing else, so whatever shows before the pond is up, or in its place, is never in
// the way of the words. The app shows it while a session opens, under Reduce Motion, and if it stops the pond.
//
// The app draws it at the window's true size, and the pond reads two things from it. Its middle says day or night. The strips
// along its top and foot, eight points tall and too faint to see, are always STRIP points long (see pond.ts), so how much of
// the width they take says how wide the window is. No viewBox, or they would stretch.
const WATER = 'light-dark(#c4d9e4, #161a39)'
const STRIP = 'width="800" height="8" fill="light-dark(#c4d9da, #161a43)"'

export const STILL = `<svg xmlns="http://www.w3.org/2000/svg"><title>Pond-ering</title><rect width="100%" height="100%" fill="${WATER}"/><rect ${STRIP}/><rect y="100%" transform="translate(0 -8)" ${STRIP}/></svg>`
