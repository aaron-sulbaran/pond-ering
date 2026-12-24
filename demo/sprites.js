// The pond's visitors, drawn by hand on the same grid as the koi. A dot is empty. Every letter is a color below.
export const INK = {
  night: { g: '#8bb457', G: '#4f7d43', l: '#c3da82', k: '#12142b', b: '#d9482f', B: '#9c3048', h: '#ea6b4a', w: '#5f6ea8', W: '#a9b7e4', t: '#5f7a4e', T: '#3a5744', s: '#8fa56a', S: '#66804f',
    y: '#e9bd4a', Y: '#b98534', o: '#dc7038', p: '#eef0f8', q: '#aab2d8', r: '#d9482f', R: '#97303f', e: '#e2a24a', m: '#e7a9bb', M: '#c07d9a', f: '#8f4a3a', L: '#f0c069', i: '#fbe3a0', c: '#b98a5a', C: '#7d5a44', x: '#7f8dc4', n: '#f2f5fc', a: '#9fb0e0', A: '#5a69a6' },
  day: { g: '#a3c653', G: '#5f8f3e', l: '#d6e88a', k: '#1a2238', b: '#d1432d', B: '#9c3345', h: '#ee7457', w: '#b9d8ea', W: '#eaf5fb', t: '#6b8a52', T: '#43664a', s: '#9db472', S: '#728c55',
    y: '#f2c94f', Y: '#c69238', o: '#e27a3c', p: '#fbfdfe', q: '#bccee1', r: '#dd4b33', R: '#a23746', e: '#e6a548', m: '#f0b9c6', M: '#d58fa6', f: '#9a5140', L: '#f3cd80', i: '#fdeebc', c: '#c79a68', C: '#8c674e', x: '#2f5876', n: '#ffffff', a: '#3a6a8a', A: '#5c90b2' },
}
export const SPRITES = {
  frog: ['..gg...gg..', '.gkgg.ggkg.', '.ggglllggg.', '..gglllgg..', '.GggglggggG', 'gGggglgggGg', 'gg.ggggg.gg', 'gG.GgggG.Gg', '.gg.GGG.gg.', 'gg.......gg'],
  frogBlink: ['..gg...gg..', '.gGgg.ggGg.', '.ggglllggg.', '..gglllgg..', '.GggglggggG', 'gGggglgggGg', 'gg.ggggg.gg', 'gG.GgggG.Gg', '.gg.GGG.gg.', 'gg.......gg'],
  frogLeap: ['g..........g', '.g.gg..gg.g.', '..gkggggkg..', '..ggglllgg..', '...gglllg...', '...gggggg...', '...Gggggg...', '..gGgggGgg..', '.gg.GGG..gg.', '.g........g.', 'gg........gg', 'g..........g'],
  dragonfly: ['......h.h......', '......hbh......', '.WWWW..b..WWWW.', 'WwwwwwwbwwwwwwW', '.WWwwwwbwwwwWW.', '...WWwwbwwWW...', '..WwwwwbwwwwW..', '...WWW.b.WWW...', '.......b.......', '.......B.......', '.......b.......', '.......B.......', '.......b.......'],
  dragonflyDown: ['......h.h......', '......hbh......', '.......b.......', '.WWWWW.b.WWWWW.', 'WwwwwwwbwwwwwwW', '.WWWWWwbwWWWWW.', '..WWWwwbwwWWW..', '.WwwwwwbwwwwwW.', '..WWWW.b.WWWW..', '.......B.......', '.......b.......', '.......B.......', '.......b.......'],
  turtle: ['.......sss.......', '......sssss......', '......sksks......', '..ss...sss...ss..', '.ssss.TTTTT.ssss.', '.SssTTtttttTTssS.', '..STttttTttttTS..', '...TttTtttTttT...', '..TttttTtTttttT..', '..TtTtttTtttTtT..', '..TttTtTtTtTttT..', '..TttttTtTttttT..', '...TttTtttTttT...', '..STttttTttttTS..', '.ssTTtttttttTTss.', '.ss..TTTTTTT..ss.', '........S........'],
  turtleB: ['.......sss.......', '......sssss......', '......sksks......', '.......sss.......', '..ss..TTTTT..ss..', '.sssTTtttttTTsss.', '.SssTttttTtttTssS', '...TttTtttTttT...', '..TttttTtTttttT..', '..TtTtttTtttTtT..', '..TttTtTtTtTttT..', '..TttttTtTttttT..', '..STttTtttTttTS..', '.ssTttttTttttTss.', '.sSTTtttttttTTSs.', '.....TTTTTTT.....', '........S........'],
  duck: ['....yyyy......', '...yyyyyy.....', '..yykyyyy.....', 'oooyyyyyy.....', '.ooyyyyyY....y', '...yyyyY....yy', '..yyyyyyyyyyyy', '.yyyYYYYyyyyyy', '.yyYyyyyYyyyyY', '.yyyYyyyyYyyY.', '..YyyYYYYyyY..', '...YYYYYYYY...'],
  boat: ['.......p.......', '......ppq......', '......ppq......', '.....pppqq.....', 'p....pppqq....p', 'pp..ppppqqq..pq', '.pppppppqqqqqq.', '.qppppppqqqqqq.', '..qpppppqqqqq..', '...qqqqqqqqq...'],
  strider: ['x.......x', '.x.....x.', '..x.x.x..', '....x....', '...xxx...', '..x.x.x..', '.x.....x.', 'x.......x'],
  moth: ['W.....W', 'WWW.WWW', '.WWqWW.', '..WqW..', '...q...'], mothB: ['.......', 'WW...WW', 'WWWqWWW', '.WWqWW.', '...q...'],
  snail: ['..cc..', '.cCcc.', '.ccCcs', 'sssss.'],
  leaf: ['...r...', '.r.r.r.', '.rrrrr.', 'rrrRrrr', '.rrRrr.', '..rRr..', '...R...'],
  leafGold: ['...e...', '.e.e.e.', '.eeeee.', 'eeeoeee', '.eeoee.', '..eoe..', '...o...'],
  petalA: ['mm.', '.mM'], petalB: ['.m', 'mm', 'M.'], petalC: ['Mm.', '.mm'], petalD: ['m.', 'mm', '.M'],
}
// The rabbit that people across East Asia see in the full moon's dark patches, as marks on the disc.
export const RABBIT = [
  '......................', '......................', '.......dd..dd.........', '......dd..dd..........', '......dd.dd...........', '......ddddd...........', '.....dddddd...........', '.....dddddd.....d.....', '......ddddd....ddd....', '.....ddddddd..ddd.....',
  '....ddddddddddddd.....', '....dddddddddd.d......', '....dddddddddd.ddd....', '...dddddddddd.ddddd...', '...ddddddddd..ddddd...', '....dddddddd..ddddd...', '.....ddd.ddd...ddd....', '......................', '......................', '......................']
// Turned a quarter at a time, so a pixel stays a pixel.
export const turned = (rows, q) => { let r = rows; for (let i = 0; i < ((q % 4) + 4) % 4; i++) { const h = r.length, w = r[0].length; r = Array.from({ length: w }, (_, x) => Array.from({ length: h }, (_, y) => r[h - 1 - y][x]).join('')) } return r }
