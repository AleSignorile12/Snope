/** Every flag, drawn here in 24 by 16 pixels. Small signs are simplified: at this size a coat of arms is three dots.
    How to read one, step by step, each on top of the last:
    h / v: bands from top to bottom, or left to right. A number behind a colour makes a band that much wider.
    r x y w h C: a block. d x y r C: a disc. m x y r way C: a moon, open to that side. g C x y x y x y: a shape with corners.
    n x C D: a northern cross, with a second one inside. j: the crosses of the United Kingdom, in the corner or everywhere.
    p x y rows: a drawing, one letter per pixel. s x y C: a small star. */
export const [FLAG_W, FLAG_H] = [24, 16]

const INKS: Record<string, string> = {
  K: '#1b1b20', W: '#ffffff', R: '#d9262e', D: '#9c1b30', G: '#1f8f45', E: '#0b6b4b', B: '#1f55ad', N: '#14275e', S: '#62b1e6', C: '#12a5c4', Y: '#ffd02b', O: '#f5842a', M: '#a8752b', V: '#6b3f98', A: '#9aa3ad',
}

const EAGLE = '..KK..KK../.K.KKKK.K./K..KKKK..K/KK.KKKK.KK/.KKKKKKKK./KK.KKKK.KK/.K.KKKK.K./..K.KK.K../....KK....'
const LEAF = '....R..../...RRR.../.R.RRR.R./RRRRRRRRR/.RRRRRRR./..RRRRR../.RRRRRRR./....R..../....R....'
const BIRD = '.M.M./MMMMM/.MMM./..M..'
export const FLAGS: Record<string, string> = {
  al: `h R;p 7 3 ${EAGLE}`, dz: 'v GW;m 12 8 4.5 R R;s 13 7 R', as: 'h N;g R 0 8 24 -1 24 17;g W 4 8 24 1 24 15;p 14 5 ..MMM./MMMMMM/.MMMM./..M.M.', ad: 'v BYR;p 10 5 RRYR/RRYR/YYRR/YYRR/.RY.',
  ar: 'h SWS;d 12 8 2 Y', am: 'h RBO', au: 'h N;j;s 5 11 W;s 17 2 W;s 14 6 W;s 20 5 W;s 17 11 W', at: 'h RWR', az: 'h CRG;m 11 8 2.6 R W;s 13 7 W',
  by: 'h R2G1;r 0 0 4 16 W;p 1 0 .R/R./.R/R./.R/R./.R/R./.R/R./.R/R./.R/R./.R/R.', be: 'v KYR', bj: 'h YR;r 0 0 10 16 G', bm: 'h R;j;p 15 5 WWWWW/WRRRW/WRRRW/WGGGW/.WWW.', bo: 'h RYG;p 11 6 RG/YB/YB/GR',
  ba: 'h B;g Y 7 0 21 0 21 14;p 3 0 W../.../.W/.../..W/.../...W/.../....W/.../.....W/.../......W/.../.......W/', br: 'h G;g Y 12 1 23 8 12 15 1 8;d 12 8 3.6 B;p 9 7 WW..../..WWW./.....W', vg: 'h N;j;p 15 4 GGWGG/GWWWG/GGWGG/GGWGG/.GGG./YYYYY', bg: 'h WGR',
  cm: 'v GRY;s 11 7 Y', ca: `v R1W2R1;p 8 3 ${LEAF}`, ky: 'h N;j;p 15 4 RRRRR/YRRRY/WWWWW/SSSSS/WWWWW/.SSS.', cl: 'h WR;r 0 0 8 8 B;s 3 3 W', cn: 'h R;p 2 2 ..Y../YYYYY/.YYY./.Y.Y.;p 8 1 Y./.Y/../.Y/Y.', tw: 'h R;r 0 0 12 8 B;d 6 4 2.6 W',
  co: 'h Y2B1R1', cr: 'h B1W1R2W1B1', hr: 'h RWB;p 9 3 BSBSBS/RWRWRW/WRWRWR/RWRWRW/WRWRWR/RWRWRW/.RWRW.', cy: 'h W;p 7 4 ........OO/..OOOOOO../OOOOOOO.../.OOOO...../........../.G......G./..GG..GG..', cz: 'h WR;g B 0 0 12 8 0 16', dk: 'h R;n 8 W',
  dm: 'h G;p 0 6 YYYYYYYYYYYYYYYYYYYYYYYY/KKKKKKKKKKKKKKKKKKKKKKKK/WWWWWWWWWWWWWWWWWWWWWWWW;p 11 0 YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW/YKW;d 12.5 7.5 4 R;p 11 5 .G./GVG/GVG/.G./.G.', ec: 'h Y2B1R1;p 9 4 M....M/.MMMM./..SS../..GG../..YY..', eg: 'h RWK;p 10 6 M..M/MMMM/.MM./MMMM',
  er: 'h GS;g R 0 0 24 8 0 16;p 3 5 Y...Y/Y.Y.Y/Y.Y.Y/Y.Y.Y/.YYY./..Y..', ee: 'h BKW', et: 'h GYR;d 12 8 4.4 B;p 10 6 ..Y../YYYYY/.Y.Y./Y...Y', fj: 'h S;j;p 15 5 RRYRR/WWRWW/WWRWW/RRRRR/WWRWW/.WRW.', fi: 'h W;n 8 B', fr: 'v BWR',
  ge: 'h W;r 10 0 3 16 R;r 0 7 24 3 R;p 4 2 .R./RRR/.R.;p 16 2 .R./RRR/.R.;p 4 11 .R./RRR/.R.;p 16 11 .R./RRR/.R.', de: 'h KRY', gh: 'h RYG;p 10 6 ..K../KKKKK/.KKK./K...K', gb: 'h B;j', gr: 'h B2W2B2W2B2W2B2W1B1;r 0 0 10 10 B;r 4 0 2 10 W;r 0 4 10 2 W',
  gu: 'h R;r 1 1 22 14 N;g S 12 2 16 8 12 14 8 8;p 11 5 GG/.G/.M/YY', gt: 'v SWS;p 10 5 G..G/GWWG/GMMG/.GG.', gw: 'h YG;r 0 0 8 16 R;p 2 6 ..K../KKKKK/.KKK./K...K', ht: 'h BR;r 8 5 8 6 W;p 10 5 G.G./.GG./.MM./BMMR/GGGG', hn: 'h BWB;p 9 6 S...S/..S../S...S',
  hk: 'h R;p 8 4 ...WW.../...WW.W./WW.W.WWW/WWW.WWW./..WWW.../.WW.WW../.WW..WW./..W..W..', hu: 'h RWG', is: 'h B;n 8 W R', in: 'h OWG;p 10 6 .BB./B..B/B..B/.BB.', ir: 'h GWR;p 0 5 .W.W.W.W.W.W.W.W.W.W.W.W;p 0 10 .W.W.W.W.W.W.W.W.W.W.W.W;p 10 6 R.RR.R/R.RR.R/.RRRR./..RR..', ie: 'v GWO',
  il: 'h W;r 0 2 24 2 B;r 0 12 24 2 B;p 9 5 ..B../BBBBB/.B.B./BBBBB/..B..', it: 'v GWR', jm: 'h G;g K 0 0 11 8 0 16;g K 24 0 13 8 24 16;l 0 0 24 16 3 Y;l 0 16 24 0 3 Y', jp: 'h W;d 12 8 4.6 R', kz: 'h C;d 12 6 2.8 Y;p 6 8 Y..........Y/.YYY....YYY./...YYYYYY...;p 1 0 Y/./Y/Y/./Y/Y/./Y/Y/./Y/Y/./Y/Y',
  ke: 'h K4W1R6W1G4;p 10 3 .RR./RRRR/RWWR/KRRK/KRRK/KRRK/RWWR/RRRR/.RR.', kp: 'h B3W1R8W1B3;d 8 8 3.6 W;p 6 6 ..R../RRRRR/.RRR./R...R', kr: 'h W;d 12 8 4 B;p 8 4 ..RRRR../.RRRRRR./RRRRRRRR/RRR..RRR/R.....RR;p 2 2 ..K/.K./K..;p 19 2 K../.K./..K;p 2 11 K../.K./..K;p 19 11 ..K/.K./K..',
  xk: 'h B;p 8 5 ...YY.../.YYYYY../YYYYYYYY/.YYYYYY./..YYYY../...YY...;p 5 2 ..W.W..W.W./W...........W', kg: 'h R;d 12 8 4.4 Y;d 12 8 2 R;p 11 7 YY/YY', lv: 'h D2W1D2', lb: 'h R1W2R1;p 9 4 ...G.../..GGG../.GGGGG./..GGG../GGGGGGG/.GGGGG./...M...', li: 'h BR;p 3 3 .Y.Y.Y./YYYYYYY/.YYYYY.', lt: 'h YGR', lu: 'h RWS',
  mg: 'h RG;r 0 0 8 16 W', my: 'h R1W1R1W1R1W1R1W1R1W1R1W1R1W1R1W1;r 0 0 13 9 N;m 5 4.5 3.2 R Y;p 8 2 ..Y../Y.Y.Y/.YYY./Y.Y.Y/..Y..', mt: 'v WR;p 2 1 .A./AAA/.A.', mx: `v GWR;p 9 6 ${BIRD}`, md: 'v BYR;p 10 4 .MM./MMMM/MRRM/MBBM/.MM./.MM.', mc: 'h RW', mn: 'v RBR;p 2 3 ..Y../.YYY./...../Y.Y.Y/YYYYY/Y.Y.Y/YYYYY/Y...Y/YYYYY',
  me: 'h Y;r 1 1 22 14 R;p 7 3 Y.YY..YY.Y/YYYYYYYYYY/YYYYYYYYYY/.YYYBBYYY./YYYYGGYYYY/Y..YYYY..Y/....YY..../...Y..Y...', ma: 'h R;p 8 4 ...GG.../...GG.../GGGGGGGG/.G.GG.G./..GGGG../..G..G../.GG..GG.', np: 'g B 3 0 18 8 3 8;g B 3 5 18 16 3 16;g R 4 2 15 7 4 7;g R 4 7.5 16 15 4 15;p 6 4 W..W/.WW.;p 6 10 .WW./WWWW/.WW.', nl: 'h RWB',
  nz: 'h N;j;p 17 1 .W./WRW/.W.;p 14 5 .W./WRW/.W.;p 20 4 .W./WRW/.W.;p 17 11 .W./WRW/.W.', ng: 'v GWG', mk: 'h R;g Y 0 0 4 0 24 16 20 16;g Y 20 0 24 0 4 16 0 16;g Y 10 0 14 0 12 8;g Y 10 16 14 16 12 8;g Y 0 6 0 10 12 8;g Y 24 6 24 10 12 8;d 12 8 4 R;d 12 8 3 Y', no: 'h R;n 8 W N', pk: 'h E;r 0 0 6 16 W;m 14 8 4 R W;s 17 4 W',
  py: 'h RWB;p 10 6 .GG./GYYG/G..G/.GG.', pe: 'v RWR', ph: 'h BR;g W 0 -1 14 8 0 17;d 4 8 2 Y;p 1 2 Y;p 1 13 Y;p 10 7 Y', pl: 'h WR', pt: 'v G2R3;d 9.5 8 3.6 Y;p 8 6 RWR/RBR/RBR/.R.', pr: 'h RWRWR;g B 0 0 13 8 0 16;p 2 6 ..W../WWWWW/.WWW./W...W', ro: 'v BYR', ru: 'h WBR',
  sm: 'h WS;p 9 4 ..YY../.G..G./G.SS.G/G.GG.G/.GGGG./..YY..', sa: 'h E;p 5 4 W.W.WW.W.WW.W./WWW.W.WW.W.WWW/.W.WWW.WW.WW.W;p 6 10 WWWWWWWWWWWW/..........W.', sn: 'v GYR;p 10 6 ..G../GGGGG/.GGG./G...G', rs: 'h RBW;p 6 3 .Y.Y./RRRRR/RWWWR/RWRWR/RWWWR/.RWR./..R..', sg: 'h RW;m 5 4 3 R W;p 7 2 .W./W.W/.../W.W',
  sk: 'h WBR;p 4 3 WWWWWWW/WRRWRRW/WRWWWRW/WRRWRRW/WWWWWWW/WRRWRRW/WBBBBBW/.WBBBW./..WWW..', si: 'h WBR;p 5 2 RRRRR/BYBYB/BBWBB/BWWWB/WWWWW/.BBB./..R..', za: 'h RB;g W 0 -3 5 -3 13 5 24 5 24 11 13 11 5 19 0 19;g G 0 -1 3 -1 12 6 24 6 24 10 12 10 3 17 0 17;g Y 0 1 9 8 0 15;g K 0 3 7 8 0 13', es: 'h R1Y2R1;p 5 5 .MRM./WRYRW/WYRYW/WRYRW/..R..',
  sz: 'h B3Y1D8Y1B3;p 4 6 ..KKKKKWWWWWWW../.KWKWKKWWKWKWWW./.KWKWKKWWKWKWWW./..KKKKKWWWWWWW..', se: 'h B;n 8 Y', ch: 'h R;r 11 4 3 9 W;r 8 7 9 3 W', tj: 'h R2W3G2;p 9 6 Y.Y.Y/...../.Y.Y./YYYYY', th: 'h R1W1N2W1R1', tl: 'h R;g Y 0 0 13 8 0 16;g K 0 0 9 8 0 16;p 1 6 .W../WWW./.WW./W..W', tg: 'h GYGYG;r 0 0 10 10 R;p 2 3 ..W../WWWWW/.WWW./.W.W./W...W',
  to: 'h R;r 0 0 11 8 W;r 5 1 2 6 R;r 3 3 6 2 R', tt: 'h R;g W 1 -1 11 -1 23 17 13 17;g K 3 -1 9 -1 21 17 15 17', tr: 'h R;m 9 8 4.4 R W;p 13 6 .W../WWWW/.WW./W..W', ua: 'h BY', ae: 'h GWK;r 0 0 7 16 R', us: 'h R2W1R1W1R1W1R1W1R1W1R1W1R1W1R1;r 0 0 11 9 N;p 1 1 W.W.W.W.W/........./.W.W.W.W./........./W.W.W.W.W/........./.W.W.W.W.', uy: 'h W2B2W2B2W2B2W2B1W1;r 0 0 9 9 W;d 4.5 4.5 2.4 Y;p 4 0 Y;p 0 4 Y;p 8 4 Y;p 4 8 Y',
  uz: 'h C5R1W5R1G5;m 4 2.6 2.3 R W;p 8 1 ..W.W/...../W.W.W', ve: 'h YBR;p 7 6 ...WWWW.../.WW....WW./W........W', vi: 'h W;p 7 3 Y..RRRR..Y/YY.BBBB.YY/YYYRWWRYYY/.YYRWWRYY./..YYRRYY../...YYYY.../..GG..AA../.G......A.;p 2 6 B.B/B.B/B.B/.B.;p 19 6 BBB/.B./.B./BBB', zw: 'h G2Y2R2K4R2Y2G2;g K 0 -1 13 8 0 17;g W 0 0 11 8 0 16;p 1 6 ..R../RRYRR/.RYR./R.Y.R',
}

const inside = (x: number, y: number, at: number[]) => {
  let hit = false
  for (let i = 0, j = at.length - 2; i < at.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [at[i], at[i + 1], at[j], at[j + 1]]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}
/** The crosses of the United Kingdom, small enough for a corner. By hand: at 12 by 8 no rule gets the diagonals right. */
const CORNER = 'RWBBWRRWBBWR/BRWBWRRWBWRB/WWWWWRRWWWWW/RRRRRRRRRRRR/RRRRRRRRRRRR/WWWWWRRWWWWW/BRWBWRRWBWRB/RWBBWRRWBBWR'
/** And as a whole flag. */
function union(put: (x: number, y: number, c: string) => void) {
  const [w, h] = [FLAG_W, FLAG_H]
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [dx, dy] = [Math.abs(x + 0.5 - w / 2), Math.abs(y + 0.5 - h / 2)]
    const slant = Math.abs(dx * (h / w) - dy)
    put(x, y, dx < 1.5 || dy < 1.5 ? 'R' : dx < 3 || dy < 3 ? 'W' : slant < 0.6 ? 'R' : slant < 1.9 ? 'W' : 'B')
  }
}

/** One flag as letters, row by row. Empty where nothing is: only Nepal needs that. */
function draw(code: string): string[] {
  const grid = Array<string>(FLAG_W * FLAG_H).fill('')
  const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < FLAG_W && y < FLAG_H) grid[y * FLAG_W + x] = c }
  const where = (c: string, is: (x: number, y: number) => boolean) => { for (let y = 0; y < FLAG_H; y++) for (let x = 0; x < FLAG_W; x++) if (is(x + 0.5, y + 0.5)) put(x, y, c) }
  const rows = (x: number, y: number, art: string) => art.split('/').forEach((row, j) => [...row].forEach((c, i) => c !== '.' && put(x + i, y + j, c)))
  for (const step of FLAGS[code].split(';')) {
    const [kind, ...rest] = step.split(' ')
    const n = rest.map(Number)
    if (kind === 'h' || kind === 'v') {
      const bands = [...rest[0].matchAll(/([A-Z])(\d*)/g)].map(([, c, k]) => [c, Number(k || 1)] as const)
      const all = bands.reduce((sum, [, k]) => sum + k, 0)
      where('', (x, y) => {
        let at = ((kind === 'h' ? y / FLAG_H : x / FLAG_W) * all)
        const c = bands.find(([, k]) => (at -= k) < 0)![0]
        put(Math.floor(x), Math.floor(y), c)
        return false
      })
    }
    if (kind === 'r') where(rest[4], (x, y) => x > n[0] && x < n[0] + n[2] && y > n[1] && y < n[1] + n[3])
    if (kind === 'd') where(rest[3], (x, y) => Math.hypot(x - n[0], y - n[1]) < n[2])
    if (kind === 'm') where(rest[4], (x, y) => Math.hypot(x - n[0], y - n[1]) < n[2] && Math.hypot(x - n[0] - n[2] * 0.42, y - n[1]) > n[2] * 0.8)
    if (kind === 'g') where(rest[0], (x, y) => inside(x, y, n.slice(1)))
    if (kind === 'l') where(rest[5], (x, y) => { const [dx, dy] = [n[2] - n[0], n[3] - n[1]]; return Math.abs((x - n[0]) * dy - (y - n[1]) * dx) / Math.hypot(dx, dy) < n[4] / 2 })
    if (kind === 'n') {
      where(rest[1], (x, y) => Math.abs(x - n[0]) < 2 || Math.abs(y - 8) < 2)
      if (rest[2]) where(rest[2], (x, y) => Math.abs(x - n[0]) < 1 || Math.abs(y - 8) < 1)
    }
    if (kind === 'j') code === 'gb' ? union(put) : rows(0, 0, CORNER)
    if (kind === 's') rows(n[0], n[1], `.${rest[2]}./${rest[2].repeat(3)}/.${rest[2]}.`)
    if (kind === 'p') rows(n[0], n[1], rest[2])
  }
  return grid
}

const drawn = new Map<string, Uint8Array>()
/** The flag as colours, four numbers a pixel, from the top left. */
export function pixels(code: string) {
  let out = drawn.get(code)
  if (!out) {
    out = new Uint8Array(FLAG_W * FLAG_H * 4)
    draw(code).forEach((c, i) => {
      if (!c) return
      const n = parseInt(INKS[c].slice(1), 16)
      out!.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4)
    })
    drawn.set(code, out)
  }
  return out
}

const pictures = new Map<string, string>()
/** The same as a picture for the page. */
export function picture(code: string) {
  let url = pictures.get(code)
  if (!url) {
    const c = document.createElement('canvas')
    ;[c.width, c.height] = [FLAG_W, FLAG_H]
    c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels(code)), FLAG_W, FLAG_H), 0, 0)
    pictures.set(code, (url = c.toDataURL()))
  }
  return url
}
