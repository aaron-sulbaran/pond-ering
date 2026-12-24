const pieces = (path: string): string[] => path.normalize().toLowerCase().split(/[\\/]/).map(piece => piece.trim()).filter(piece => piece !== '')

/** The folders a person named in the mod's settings. Of a whole path, the last folder is the one that is meant. */
const named = (leaveAlone: string): string[] => leaveAlone.split(',').flatMap(name => pieces(name).slice(-1))

/**
 * Only sessions the desktop app started, so scheduled jobs and scripts never notice any of this, and none in a folder that is to
 * be left alone. A name stands for every folder on the way that begins with it, so a project's worktrees go with it.
 */
export const isWanted = (folder: string, startedBy: string | undefined, leaveAlone = ''): boolean => {
  const names = named(leaveAlone)

  return startedBy === 'claude-desktop' && !pieces(folder).some(piece => names.some(name => piece.startsWith(name)))
}
