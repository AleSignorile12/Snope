/** Letters for the back of a team jacket, five pixels high. One row after the other. */
const FONT: Record<string, string> = {
  A: '.##./#..#/####/#..#/#..#', B: '###./#..#/###./#..#/###.', C: '.###/#.../#.../#.../.###', D: '###./#..#/#..#/#..#/###.', E: '####/#.../###./#.../####', F: '####/#.../###./#.../#...', G: '.###/#.../#.##/#..#/.###',
  H: '#..#/#..#/####/#..#/#..#', I: '###/.#./.#./.#./###', J: '..##/...#/...#/#..#/.##.', K: '#..#/#.#./##../#.#./#..#', L: '#.../#.../#.../#.../####', M: '#...#/##.##/#.#.#/#...#/#...#', N: '#..#/##.#/#.##/#..#/#..#',
  O: '.##./#..#/#..#/#..#/.##.', P: '###./#..#/###./#.../#...', R: '###./#..#/###./#.#./#..#', S: '.###/#.../.##./...#/###.', T: '###/.#./.#./.#./.#.', U: '#..#/#..#/#..#/#..#/.##.', V: '#..#/#..#/#..#/.##./.##.',
  X: '#..#/#..#/.##./#..#/#..#', W: '#...#/#...#/#.#.#/##.##/#...#', Y: '#.#/#.#/.#./.#./.#.', Z: '####/..#./.#../#.../####',
}
/** Room for three wide ones, with an empty edge all round. */
export const [WORD_W, WORD_H] = [17, 7]

/** Three letters as colours, four numbers a pixel: white, or nothing. */
export function word(text: string) {
  const out = new Uint8Array(WORD_W * WORD_H * 4)
  const art = [...text].map((c) => FONT[c].split('/'))
  let x = Math.floor((WORD_W - art.reduce((n, a) => n + a[0].length + 1, -1)) / 2)
  for (const a of art) {
    a.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') out.fill(255, ((j + 1) * WORD_W + x + i) * 4, ((j + 1) * WORD_W + x + i) * 4 + 4) }))
    x += a[0].length + 1
  }
  return out
}
/** Letters without a drawing, for checking. */
export const unwritten = (text: string) => [...text].filter((c) => !FONT[c])
