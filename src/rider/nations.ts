import type { Pick3 } from './wardrobe'

/** How the three colours lie on the jacket. The first group is only on the body, the second runs over the sleeves too. kits.ts draws them. */
export const DESIGNS = ['plain', 'yoke', 'band', 'fade', 'folk', 'chevron', 'sides', 'front', 'thirds', 'letters', 'ribs', 'streaks', 'sash', 'shoulders',
  'zebra', 'maze', 'map', 'jungle', 'spots', 'collage', 'marble', 'specks', 'stars', 'checks', 'stripes', 'ribbon'] as const
export type Design = (typeof DESIGNS)[number]
/** shell: smooth, with a zip. down: padded. long: padded, over the hips. wool: a coat with toggles. knit: wool with ribbed ends. track: thin and slim.
    robe: crosses over in front, with a sash. cape: very wide. */
export type Cloth = 'shell' | 'down' | 'long' | 'wool' | 'knit' | 'track' | 'robe' | 'cape'

/** parts: the colour of the collar, zip, upper sleeve, lower sleeve, cuff and hem: a, b or c, w for white or k for dark.
    bits: h a hood, H a hood in the second colour, u a fur collar, b a belt. guess: no photo found, so it is our own idea in the colours of the flag. */
export interface Nation { /** Three letters, as on a scoreboard. */ short: string; name: string; cut: Cloth; design: Design; a: string; b: string; c: string; parts: string; bits: string; guess: boolean }

const [RED, BLACK, WHITE, NAVY, GREEN, YELLOW, BLUE, SKY] = ['#d8343a', '#2c2b36', '#f4f3ee', '#28335f', '#2a8a4e', '#f7c62f', '#2c5fb8', '#86bfe6']

/** Three letters, name, cut, design, three colours, parts, bits. After the jackets the teams wore in Milan and Cortina in February 2026: cut and colours, without anybody's badges.
    A ? in the bits marks a guess. Flags are in flags.ts, under the same two letters. */
const LIST: Record<string, [short: string, name: string, cut: Cloth, design: Design, a: string, b: string, c: string, parts: string, bits?: string]> = {
  al: ['ALB', 'Albania', 'down', 'plain', RED, BLACK, BLACK, 'abaabb', 'h'],
  dz: ['ALG', 'Algeria', 'track', 'sides', WHITE, GREEN, RED, 'bcbbbb', '?'],
  as: ['ASA', 'American Samoa', 'shell', 'chevron', NAVY, RED, WHITE, 'cbaabb', '?'],
  ad: ['AND', 'Andorra', 'shell', 'zebra', WHITE, BLACK, RED, 'bcaabb'],
  ar: ['ARG', 'Argentina', 'long', 'folk', SKY, WHITE, YELLOW, 'aabaaa', 'h'],
  am: ['ARM', 'Armenia', 'wool', 'plain', BLACK, RED, '#f0913a', 'abaacc'],
  au: ['AUS', 'Australia', 'shell', 'front', '#1f6b5c', '#fbc62c', WHITE, 'bbaaba'],
  at: ['AUT', 'Austria', 'down', 'yoke', '#33333d', '#454652', RED, 'aaaaca', 'h'],
  az: ['AZE', 'Azerbaijan', 'long', 'plain', '#26305a', '#1da0cf', RED, 'abaaaa', 'h'],
  by: ['BLR', 'Belarus', 'long', 'folk', WHITE, RED, GREEN, 'bcaabc', '?'],
  be: ['BEL', 'Belgium', 'shell', 'chevron', '#f8cf2e', BLACK, RED, 'baaaba'],
  bj: ['BEN', 'Benin', 'down', 'sides', '#cf2f38', BLACK, YELLOW, 'aaaabb', 'h'],
  bm: ['BER', 'Bermuda', 'track', 'plain', NAVY, RED, WHITE, 'bcaabb', '?'],
  bo: ['BOL', 'Bolivia', 'long', 'plain', '#99a437', '#737d2b', RED, 'abaabb', 'h'],
  ba: ['BIH', 'Bosnia and Herzegovina', 'shell', 'thirds', '#f8cd3a', '#f8cd3a', '#2a4fae', 'cccaca'],
  br: ['BRA', 'Brazil', 'down', 'plain', '#22303d', '#2fae5c', YELLOW, 'bbaaba', 'h'],
  vg: ['IVB', 'British Virgin Islands', 'shell', 'sides', NAVY, GREEN, YELLOW, 'bcaabb', '?'],
  bg: ['BUL', 'Bulgaria', 'shell', 'sides', '#dc3238', WHITE, BLACK, 'aababc'],
  cm: ['CMR', 'Cameroon', 'shell', 'chevron', GREEN, RED, YELLOW, 'bcaabb', '?'],
  ca: ['CAN', 'Canada', 'down', 'map', '#c9242f', '#9c1a2a', BLACK, 'aakkkc', 'h'],
  ky: ['CAY', 'Cayman Islands', 'track', 'yoke', RED, NAVY, WHITE, 'bcbabb', '?'],
  cl: ['CHI', 'Chile', 'wool', 'front', '#27294a', WHITE, RED, 'acaaca'],
  cn: ['CHN', 'China', 'down', 'letters', '#a5cfe9', RED, WHITE, 'ccaacc', 'h'],
  co: ['COL', 'Colombia', 'long', 'spots', '#eec23a', BLACK, RED, 'cbaacb'],
  cr: ['CRC', 'Costa Rica', 'shell', 'band', NAVY, WHITE, RED, 'cbaaca', '?'],
  hr: ['CRO', 'Croatia', 'shell', 'shoulders', '#dc2f36', WHITE, NAVY, 'aaaaba', 'h'],
  cy: ['CYP', 'Cyprus', 'shell', 'sides', '#2d2d37', WHITE, '#e08a3a', 'bbabaa', 'h'],
  cz: ['CZE', 'Czechia', 'down', 'collage', WHITE, BLACK, '#d5303a', 'cbaabb'],
  dk: ['DEN', 'Denmark', 'down', 'plain', '#a49374', '#8a7a5e', RED, 'aaaacb', 'h'],
  dm: ['DMA', 'Dominica', 'shell', 'sash', GREEN, YELLOW, RED, 'bcaabb', '?'],
  ec: ['ECU', 'Ecuador', 'long', 'plain', '#30313c', YELLOW, '#2e4ea5', 'aaaaaa', 'h'],
  eg: ['EGY', 'Egypt', 'track', 'thirds', RED, WHITE, BLACK, 'caaccc', '?'],
  er: ['ERI', 'Eritrea', 'shell', 'front', '#33a24b', RED, YELLOW, 'baaaka', 'h'],
  ee: ['EST', 'Estonia', 'shell', 'yoke', '#4aa6e0', '#3585c4', BLACK, 'aaaaka', 'h'],
  sz: ['SWZ', 'Eswatini', 'track', 'folk', BLUE, RED, YELLOW, 'ccaabb', '?'],
  et: ['ETH', 'Ethiopia', 'track', 'thirds', GREEN, YELLOW, RED, 'bcaabc', '?'],
  fj: ['FIJ', 'Fiji', 'shell', 'jungle', '#7fc3e4', WHITE, NAVY, 'ccaacc', '?'],
  fi: ['FIN', 'Finland', 'long', 'fade', '#eef3f7', '#223a78', '#7fb4e2', 'aaabbb'],
  fr: ['FRA', 'France', 'shell', 'streaks', '#f1f0ee', '#8f9be0', '#eaa3b8', 'aaaaba', 'hb'],
  ge: ['GEO', 'Georgia', 'shell', 'plain', '#4a3aa6', '#352a80', WHITE, 'aaaacb', 'h'],
  de: ['GER', 'Germany', 'cape', 'maze', '#2b2a33', '#d8343a', '#dca53a', 'abaabb', 'H'],
  gh: ['GHA', 'Ghana', 'track', 'checks', YELLOW, GREEN, RED, 'cbaacc', '?'],
  gb: ['GBR', 'Great Britain', 'wool', 'letters', '#262d52', WHITE, RED, 'aaaaba'],
  gr: ['GRE', 'Greece', 'long', 'plain', WHITE, '#2f7fd0', '#2f7fd0', 'abaaba', 'h'],
  gu: ['GUM', 'Guam', 'shell', 'marble', '#2f8fc0', NAVY, RED, 'ccaacc', '?'],
  gt: ['GUA', 'Guatemala', 'knit', 'folk', '#5fb0dc', WHITE, GREEN, 'bbaabb', '?'],
  gw: ['GBS', 'Guinea-Bissau', 'long', 'band', WHITE, GREEN, RED, 'aaaaaa', 'h'],
  ht: ['HAI', 'Haiti', 'shell', 'jungle', '#2f8a4a', '#1d5c38', '#57b4e2', 'ccacbb', 'h'],
  hn: ['HON', 'Honduras', 'shell', 'thirds', '#3f9ad6', WHITE, '#3f9ad6', 'abacab', '?'],
  hk: ['HKG', 'Hong Kong', 'long', 'sides', WHITE, BLACK, RED, 'abaabb'],
  hu: ['HUN', 'Hungary', 'long', 'letters', WHITE, '#2a3250', RED, 'aabaaa', 'H'],
  is: ['ISL', 'Iceland', 'shell', 'plain', '#f7f7f5', '#d8dfe6', RED, 'acaaba', 'h'],
  in: ['IND', 'India', 'wool', 'plain', '#283070', '#f08c3a', WHITE, 'aaaaba'],
  ir: ['IRI', 'Iran', 'track', 'chevron', '#3fae4e', WHITE, RED, 'bcbaca'],
  ie: ['IRL', 'Ireland', 'shell', 'yoke', '#37a860', '#2c8a4e', '#f08c3a', 'aaaaca', 'h'],
  il: ['ISR', 'Israel', 'shell', 'yoke', '#2f62d0', '#2450ae', WHITE, 'aaaaka'],
  // The snowboard team's: bright blue, the three colours slanting round the arm. The lower sleeve is b, so the ribbon stays above the elbow.
  it: ['ITA', 'Italy', 'shell', 'ribbon', '#2b86e2', '#2b86e2', '#d8343a', 'aaabaa', 'h'],
  jm: ['JAM', 'Jamaica', 'down', 'sides', '#2c2b33', GREEN, YELLOW, 'aaaaca', 'h'],
  jp: ['JPN', 'Japan', 'down', 'streaks', '#e8483c', '#c43038', '#f39a86', 'aaaaaa', 'h'],
  kz: ['KAZ', 'Kazakhstan', 'long', 'fade', WHITE, '#1f3f78', '#3aa9cf', 'aaabbb'],
  ke: ['KEN', 'Kenya', 'down', 'band', '#2c2b33', RED, GREEN, 'aaaaaa'],
  kp: ['PRK', 'North Korea', 'wool', 'plain', RED, WHITE, NAVY, 'bcaabb', '?'],
  kr: ['KOR', 'South Korea', 'down', 'streaks', '#f3ead9', '#d8433f', '#2f55b0', 'aaaaaa', 'h'],
  xk: ['KOS', 'Kosovo', 'shell', 'plain', '#343a58', '#4b7fd0', YELLOW, 'aaaaac'],
  kg: ['KGZ', 'Kyrgyzstan', 'down', 'folk', '#f1ece0', RED, YELLOW, 'aaaaba', 'h'],
  lv: ['LAT', 'Latvia', 'long', 'band', '#f2ebda', '#8f2438', '#f2ebda', 'aaaaba', 'h'],
  lb: ['LBN', 'Lebanon', 'shell', 'letters', '#4d6a68', WHITE, '#e8503c', 'ccaakc', 'h'],
  li: ['LIE', 'Liechtenstein', 'shell', 'yoke', '#e23a34', '#c42c30', NAVY, 'aaaaka', 'h'],
  lt: ['LTU', 'Lithuania', 'long', 'front', '#2c2b33', '#2f9a50', YELLOW, 'bbaaca'],
  lu: ['LUX', 'Luxembourg', 'shell', 'yoke', '#6db4e6', '#4f97cf', RED, 'aaaaka', 'h'],
  mg: ['MAD', 'Madagascar', 'shell', 'thirds', WHITE, '#d8343f', '#2b9150', 'aaacba'],
  my: ['MAS', 'Malaysia', 'long', 'sash', '#f2ecdc', NAVY, YELLOW, 'aaaaba', 'h'],
  mt: ['MLT', 'Malta', 'shell', 'sides', '#28335f', RED, WHITE, 'bbaaba'],
  mx: ['MEX', 'Mexico', 'shell', 'folk', WHITE, '#d9478f', '#3dbcc0', 'acccaa', 'h'],
  md: ['MDA', 'Moldova', 'shell', 'thirds', '#59a3e0', '#59a3e0', NAVY, 'bcaaca', 'h'],
  mc: ['MON', 'Monaco', 'down', 'plain', '#c9ccd4', '#a4a9b5', RED, 'aaaaca', 'h'],
  mn: ['MGL', 'Mongolia', 'robe', 'plain', '#27306a', '#d9584a', '#e9d9b4', 'bbaabb'],
  me: ['MNE', 'Montenegro', 'track', 'plain', '#3a3b45', RED, YELLOW, 'acaaaa'],
  ma: ['MAR', 'Morocco', 'shell', 'yoke', '#d42f36', BLACK, WHITE, 'bcbabb'],
  np: ['NEP', 'Nepal', 'down', 'chevron', '#c7283f', '#2c4aa5', WHITE, 'bcaabb', '?'],
  nl: ['NED', 'Netherlands', 'shell', 'plain', '#f47c2c', '#28335f', WHITE, 'abaabb', 'h'],
  nz: ['NZL', 'New Zealand', 'down', 'plain', '#26262d', '#3b3c46', '#d5d9de', 'acaaaa', 'h'],
  ng: ['NGR', 'Nigeria', 'knit', 'stripes', WHITE, '#23864c', '#23864c', 'bbaabb'],
  mk: ['MKD', 'North Macedonia', 'long', 'plain', '#2b3358', RED, YELLOW, 'acaaba', 'h'],
  no: ['NOR', 'Norway', 'wool', 'front', '#efe8d8', RED, NAVY, 'caaaca'],
  pk: ['PAK', 'Pakistan', 'track', 'letters', '#175a42', WHITE, WHITE, 'abbaba'],
  py: ['PAR', 'Paraguay', 'track', 'stripes', WHITE, RED, BLUE, 'ccaacc', '?'],
  pe: ['PER', 'Peru', 'knit', 'folk', RED, WHITE, YELLOW, 'bbaabb', '?'],
  ph: ['PHI', 'Philippines', 'shell', 'yoke', '#2a52be', '#1f3f98', YELLOW, 'aaaaca', 'h'],
  pl: ['POL', 'Poland', 'long', 'letters', WHITE, '#d8343f', '#d8343f', 'aaaaba', 'h'],
  pt: ['POR', 'Portugal', 'shell', 'plain', '#f3f3ef', GREEN, RED, 'acaaba'],
  pr: ['PUR', 'Puerto Rico', 'long', 'stars', WHITE, '#d9e4f4', BLUE, 'cbaacb', 'h'],
  ro: ['ROU', 'Romania', 'shell', 'streaks', WHITE, '#5b58b8', '#8f9ae0', 'aaacba', 'h'],
  ru: ['RUS', 'Russia', 'down', 'thirds', WHITE, BLUE, RED, 'baaccc', '?'],
  sm: ['SMR', 'San Marino', 'long', 'plain', '#2a3a68', '#7cb8e6', WHITE, 'abaaba'],
  sa: ['KSA', 'Saudi Arabia', 'robe', 'plain', '#d9d0b8', '#c79a48', '#6a5540', 'bbaabb'],
  sn: ['SEN', 'Senegal', 'track', 'sash', GREEN, YELLOW, RED, 'bcaabc', '?'],
  rs: ['SRB', 'Serbia', 'down', 'front', '#2a3056', RED, WHITE, 'aawaca', 'u'],
  sg: ['SGP', 'Singapore', 'long', 'plain', '#8f938a', '#777b73', RED, 'aaaaca', 'h'],
  sk: ['SVK', 'Slovakia', 'down', 'marble', '#3f86dc', '#2a64b8', WHITE, 'aaaaba', 'h'],
  si: ['SLO', 'Slovenia', 'long', 'shoulders', WHITE, '#27396e', '#a4d23a', 'bbbaaa'],
  za: ['RSA', 'South Africa', 'shell', 'sides', WHITE, '#1d5a44', YELLOW, 'bbaabb'],
  es: ['ESP', 'Spain', 'shell', 'sides', '#d42f34', '#b5262e', YELLOW, 'acaaka', 'h'],
  se: ['SWE', 'Sweden', 'shell', 'yoke', '#28376b', '#1f2b56', '#f9cf35', 'acaaca', 'h'],
  ch: ['SUI', 'Switzerland', 'shell', 'fade', '#dc2f33', WHITE, '#f1a39a', 'aaacba', 'h'],
  tw: ['TPE', 'Taiwan', 'long', 'plain', WHITE, BLACK, '#d8dee4', 'abaaba', 'h'],
  tj: ['TJK', 'Tajikistan', 'track', 'thirds', RED, WHITE, GREEN, 'caaccc', '?'],
  th: ['THA', 'Thailand', 'shell', 'band', '#2b48b0', WHITE, RED, 'aaaaba'],
  tl: ['TLS', 'Timor-Leste', 'shell', 'sash', RED, YELLOW, BLACK, 'ccaabb', '?'],
  tg: ['TOG', 'Togo', 'track', 'stripes', YELLOW, GREEN, RED, 'cbaacc', '?'],
  to: ['TGA', 'Tonga', 'shell', 'yoke', RED, WHITE, RED, 'bbbabb', '?'],
  tt: ['TTO', 'Trinidad and Tobago', 'down', 'sash', '#2b2a32', RED, WHITE, 'aaaaba'],
  tr: ['TUR', 'Türkiye', 'long', 'letters', '#dc2f3a', WHITE, '#b8242f', 'aaaaaa', 'h'],
  ua: ['UKR', 'Ukraine', 'shell', 'plain', '#f8cd2f', '#2f72cc', '#2f72cc', 'abaabb', 'h'],
  ae: ['UAE', 'United Arab Emirates', 'wool', 'front', '#2b2932', '#3c3a44', '#c9a04e', 'ccaaca'],
  us: ['USA', 'United States', 'wool', 'plain', '#f0e8d6', '#26315f', RED, 'baaaba', 'h'],
  uy: ['URU', 'Uruguay', 'long', 'plain', '#eeece6', '#6fb2e2', YELLOW, 'aaaaba', 'h'],
  vi: ['ISV', 'US Virgin Islands', 'track', 'chevron', WHITE, BLUE, YELLOW, 'bbaabb', '?'],
  uz: ['UZB', 'Uzbekistan', 'down', 'letters', '#a9b8ea', '#2f7fd0', '#46b05c', 'aaaaca', 'h'],
  ve: ['VEN', 'Venezuela', 'shell', 'thirds', YELLOW, BLUE, RED, 'baaccc', '?'],
  zw: ['ZIM', 'Zimbabwe', 'track', 'ribs', BLACK, GREEN, YELLOW, 'cbaaca', '?'],
}
/** In the order of their names. */
export const NATIONS: Record<string, Nation> = Object.fromEntries(Object.entries(LIST)
  .sort(([, [, x]], [, [, y]]) => x.localeCompare(y, 'en'))
  .map(([code, [short, name, cut, design, a, b, c, parts, bits = '']]) => [code, { short, name, cut, design, a, b, c, parts, bits, guess: bits.includes('?') }]))
/** The hosts of those games, until somebody chooses. */
export const HOME = 'it'

/** The team jacket keeps its country where other jackets keep their pattern. */
export const nationOf = (pick: Pick3): string | null => (pick[0] !== 'team' ? null : Object.hasOwn(NATIONS, pick[3] ?? '') ? pick[3]! : HOME)
/** What to cut: every country has a jacket of its own. */
export const cutName = (pick: Pick3) => (pick[0] === 'team' ? `team:${nationOf(pick)}` : pick[0])
