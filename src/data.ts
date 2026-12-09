// Content model for the Moments prototype.
// Copy and structure come from the Figma "Mid-Fidelity" page, (12/08) sections.
// The catalog is real music from Ruby's DES 481 Music folder, transcoded into
// public/audio and matched to each moment by measured tempo, energy and brightness.

export type Mode = 'minor' | 'major' | 'dorian'

export interface Track {
  id: string
  title: string
  artist: string
  dur: number // seconds
  // sonic profile (measured from the file; also drives the generative fallback)
  bpm: number
  root: number
  mode: Mode
  bright: number // 0..1 spectral brightness
  voice: number // 0..1 how much "words"
  beat: number // 0..1 drive/drums
  density: number
  // artwork palette
  art: [string, string, string]
  file?: string // real audio in public/
  gain?: number // loudness normalization
}

const t = (
  id: string, title: string, artist: string, dur: number,
  bpm: number, root: number, mode: Mode, bright: number, voice: number, beat: number, density: number,
  art: [string, string, string], file?: string, gain?: number,
): Track => ({ id, title, artist, dur, bpm, root, mode, bright, voice, beat, density, art, file, gain })

export const TRACKS: Record<string, Track> = Object.fromEntries(
  [
    t('motion', 'Motion Sickness', 'Phoebe Bridgers', 230, 106, 52, 'major', 0.17, 0.4, 0.6, 0.6, ['#2a1a10', '#d07a3c', '#ffe2c4']),
    t('apocalypse', 'Apocalypse', 'Cigarettes After Sex', 290, 94, 52, 'minor', 0.42, 0, 0.3, 0.45, ['#0d0d0d', '#5d5d5d', '#c9c9c9']),
    t('headache', 'Headache', 'Pale Hours', 178, 69, 52, 'minor', 0.06, 0, 0.25, 0.42, ['#0d0d0f', '#4a4a58', '#c9c9d4'], 'audio/joji-x-cigarettes-after-sex-type-beat-headache.mp3', 1.7),
    t('shadow', 'Shadow', 'Gauze', 128, 80, 52, 'minor', 0.28, 0, 0.4, 0.5, ['#101014', '#3f4a6b', '#aab7dd'], 'audio/mk-gee-type-beat-shadow.mp3', 0.93),
    t('comearound', 'Come Around', 'Gauze', 148, 106, 52, 'major', 0.3, 0, 0.5, 0.55, ['#141019', '#5b3f6b', '#cdaade'], 'audio/mk-gee-type-beat-come-around.mp3', 0.78),
    t('dreamofme', 'Dream Of Me', 'Camelia', 123, 85, 52, 'major', 0.23, 0, 0.3, 0.45, ['#1a1030', '#8c6be5', '#ead9ff'], 'audio/the-marias-x-indie-x-dream-pop-type-beat-dream-o.mp3', 1.57),
    t('emptycanvas', 'Empty Canvas', 'Camelia', 179, 60, 52, 'minor', 0.3, 0, 0.35, 0.47, ['#151515', '#8a8a8a', '#e8e4da'], 'audio/the-marias-x-indie-type-beat-empty-canvas.mp3', 1.0),
    t('sienna', 'Sienna', 'Camelia', 225, 73, 52, 'major', 0.19, 0, 0.45, 0.53, ['#2a150d', '#c26a3a', '#ffd9bd'], 'audio/the-marias-x-indie-type-beat-sienna.mp3', 0.75),
    t('vertigo', 'Vertigo', 'Camelia', 147, 80, 52, 'major', 0.19, 0, 0.5, 0.55, ['#1d0f24', '#a05cc2', '#f2d4ff'], 'audio/the-marias-x-indie-pop-type-beat-vertigo.mp3', 0.7),
    t('dimensions', 'Dimensions', 'Open Water', 170, 106, 52, 'minor', 0.06, 0, 0.15, 0.38, ['#050a12', '#1d3a5f', '#9fc7f0'], 'audio/frank-ocean-x-white-ferrari-blond-type-beat-dime.mp3', 1.2),
    t('moonlight', 'Moonlight', 'June Hollow', 149, 71, 52, 'minor', 0.08, 0, 0.1, 0.35, ['#11131c', '#49506e', '#d7dcf0'], 'audio/indie-folk-acoustic-guitar-lizzy-mcalpine-type-b.mp3', 0.83),
    t('trainstop', 'Train Stop', 'Daisy Court', 185, 115, 52, 'major', 0.33, 0, 0.45, 0.53, ['#1c2415', '#8aa25c', '#eef2d8'], 'audio/clairo-x-charm-type-beat-train-stop.mp3', 0.91),
    t('purity', 'Purity', 'Velvet Era', 266, 61, 52, 'major', 0.3, 0, 0.45, 0.53, ['#1f130a', '#a3763c', '#f1ddb8'], 'audio/sade-x-erykah-badu-x-neo-soul-type-beat-purity.mp3', 0.99),
    t('jazznoir', 'Romantic Poetry', 'Velvet Era', 135, 60, 52, 'minor', 0.31, 0, 0.3, 0.45, ['#120d14', '#6b3a52', '#e0b8cb'], 'audio/nina-simone-x-sade-80s-type-beat-romantic-poetry.mp3', 1.66),
    t('kissoflife', 'Kiss Of Life', 'Sade', 251, 64, 52, 'minor', 0.37, 0, 0.3, 0.45, ['#1a0d0d', '#8a3a3a', '#f0c4b0']),
    t('careisheavy', 'Care Is Heavy', 'Jeremy Korpas & Rick Barry', 236, 115, 52, 'minor', 0.38, 0.85, 0.2, 0.4, ['#14140f', '#5d5d45', '#d9d4b8'], 'audio/care-is-heavy-jeremy-korpas-rick-barry.mp3', 1.19),
    t('onceinawhile', 'Once In A While I Dream', 'Tama Shutts', 205, 71, 52, 'major', 0.53, 0.8, 0.2, 0.4, ['#0e1a1c', '#3f6e74', '#c6ecef'], 'audio/tama-shutts-once-in-a-while-i-dream.mp3', 1.22),
    t('nightfall', 'Nightfall', 'National Sweetheart', 250, 75, 52, 'major', 0.69, 0.8, 0.6, 0.6, ['#06121e', '#1d4f7a', '#9fd3ff'], 'audio/nightfall-national-sweetheart.mp3', 0.92),
    t('dreams', 'Dreams', 'Leon Albertson', 192, 88, 52, 'major', 0.38, 0.8, 0.6, 0.6, ['#171026', '#6a4fd0', '#d9d0ff'], 'audio/dreams-leon-albertson-feat-leandro-albertoni.mp3', 0.73),
    t('idontknowwhy', 'I Don’t Know Why', 'Alex Robinson', 205, 90, 52, 'major', 0.4, 0.85, 0.3, 0.45, ['#101418', '#4a5a66', '#cfdbe3'], 'audio/alex-robinson-i-don-t-know-why.mp3', 1.11),
    t('onlyme', 'Only Me', 'Patrick Patrikios', 169, 98, 52, 'major', 0.62, 0.3, 0.35, 0.47, ['#101c1a', '#3f7a6e', '#c9efe6'], 'audio/only-me-patrick-patrikios.mp3', 1.22),
    t('flutter', 'Flutter', 'The Grey Room & Clark Sims', 188, 94, 52, 'major', 0.56, 0.6, 0.45, 0.53, ['#1c1a0f', '#8f853f', '#f2ecc4'], 'audio/flutter-the-grey-room-clark-sims.mp3', 0.89),
    t('goahead', 'Go Ahead', 'The Soundlings', 168, 98, 52, 'dorian', 0.84, 0.8, 0.85, 0.72, ['#241006', '#e0632b', '#ffd9a8'], 'audio/go-ahead-the-soundlings.mp3', 0.63),
    t('somethinboutu', 'Somethin Bout U', 'The Soundlings', 181, 75, 52, 'dorian', 0.95, 0.8, 0.85, 0.72, ['#2b0e21', '#e03a8c', '#ffd0e8'], 'audio/somethin-bout-u-the-soundlings.mp3', 0.56),
    t('backtobasics', 'Back To Basics', 'half.cool feat. ZAB', 179, 88, 52, 'dorian', 0.6, 0.8, 0.85, 0.72, ['#0d1f24', '#2ba3b8', '#c9f3fa'], 'audio/back-to-basics-feat-zab-half-cool.mp3', 0.84),
    t('better', 'Better', 'half.cool', 187, 91, 52, 'major', 0.72, 0.8, 0.7, 0.65, ['#102014', '#3aa35c', '#c9f5d6'], 'audio/better-half-cool.mp3', 0.85),
    t('goingthrough', 'Going Through A Thing', 'half.cool feat. Corban Chapple', 187, 85, 52, 'major', 0.78, 0.8, 0.65, 0.62, ['#20160a', '#b8862b', '#ffe9bd'], 'audio/going-through-a-thing-feat-corban-chapple-half-c.mp3', 0.69),
    t('nothinglasts', 'Nothing Lasts Forever', 'half.cool feat. Girl Named GOLDEN', 256, 68, 52, 'major', 0.64, 0.85, 0.6, 0.6, ['#1d0d16', '#c24a7a', '#ffd4e6'], 'audio/nothing-lasts-forever-feat-girl-named-golden-hal.mp3', 0.65),
    t('runningnight', 'Running The Night', 'Patrick Patrikios', 124, 120, 52, 'minor', 0.72, 0.3, 0.8, 0.7, ['#120a24', '#5b2bd0', '#cdb8ff'], 'audio/running-the-night-patrick-jordan-patrikios.mp3', 0.63),
    t('seatac', 'SeaTac', 'TrackTribe', 234, 133, 52, 'dorian', 0.8, 0.1, 0.6, 0.6, ['#0e1620', '#36577a', '#bcd6ee'], 'audio/seatac-tracktribe.mp3', 0.7),
    t('sunmachine', 'Say It Like It Is', 'Sun Machine & Go By Ocean', 242, 75, 52, 'major', 0.52, 0.85, 0.6, 0.6, ['#241d08', '#d9a62b', '#fff1c4'], 'audio/sun-machine-go-by-ocean-say-it-like-it-is.mp3', 0.84),
    t('backtome', 'Back To Me', 'National Sweetheart', 213, 110, 52, 'major', 0.62, 0.8, 0.55, 0.57, ['#1f1410', '#b06a4a', '#ffddc9'], 'audio/back-to-me-national-sweetheart.mp3', 1.01),
    t('halfway', 'Halfway To Monterey', 'National Sweetheart', 250, 75, 52, 'major', 0.56, 0.8, 0.5, 0.55, ['#0f1a16', '#3f8a6e', '#cdeede'], 'audio/halfway-to-monterey-national-sweetheart.mp3', 0.79),
    t('wearenotalone', 'We Are Not Alone', 'National Sweetheart', 213, 66, 52, 'major', 0.56, 0.85, 0.3, 0.45, ['#141022', '#564a9e', '#d6d0f5'], 'audio/we-are-not-alone-national-sweetheart.mp3', 1.14),
    t('bewithyou', 'Be With You', 'Televisions', 181, 106, 52, 'major', 0.77, 0.8, 0.6, 0.6, ['#0d1f1f', '#2ba39e', '#c9f5f0'], 'audio/be-with-you-televisions.mp3', 1.08),
    t('lost', 'Lost', 'Televisions', 180, 79, 52, 'major', 0.54, 0.8, 0.55, 0.57, ['#161320', '#6e5fa8', '#ded6f5'], 'audio/lost-televisions.mp3', 1.05),
    t('thinkingofyou', 'Thinking of You', 'Televisions', 208, 79, 52, 'major', 0.7, 0.8, 0.6, 0.6, ['#20101a', '#b84a8a', '#ffd6ec'], 'audio/thinking-of-you-televisions.mp3', 0.88),
    t('icantmoveon', 'I Can\u2019t Move On', 'Glass Mile', 189, 88, 52, 'minor', 0.4, 0, 0.6, 0.57, ['#141019', '#5a4a7a', '#cdbbe8'], 'audio/alternative-indie-rock-type-beat-i-cant-move-on.mp3', 0.71),
    t('stained', 'Stained', 'Gauze', 175, 63, 52, 'minor', 0.45, 0, 0.55, 0.55, ['#0d1012', '#3e5560', '#aacbd8'], 'audio/nbhd-x-alternative-type-beat-stained.mp3', 0.97),
    t('fruit', 'Fruit', 'Velvet Era', 209, 102, 52, 'major', 0.3, 0, 0.5, 0.55, ['#1a1208', '#9a6a2a', '#f4d49a'], 'audio/rb-soul-type-beat-smooth-rb-instrumental-fruit.mp3', 1.48),
    t('istillcare', 'I Still Care', 'Camelia', 167, 75, 52, 'major', 0.33, 0, 0.45, 0.5, ['#10141a', '#4a6a9a', '#cfe0f4'], 'audio/indie-pop-alternative-type-beat-i-still-care.mp3', 0.83),
    t('interference', 'Interference', 'Low Season', 177, 63, 52, 'minor', 0.22, 0, 0.5, 0.53, ['#120d10', '#703a4a', '#e8b8c4'], 'audio/lana-x-nbhd-type-beat-interference.mp3', 0.62),
  ].map((x) => [x.id, x]),
)

export type TuneKey = 'last' | 'darker' | 'lighter' | 'fewer' | 'voice' | 'longer'

export interface QueueItem { id: string; why: string }

export const RAINY_QUEUES: Record<Exclude<TuneKey, 'longer'>, QueueItem[]> = {
  last: [
    { id: 'headache', why: 'slow burn · rain on the windshield' },
    { id: 'dreamofme', why: 'hazy dream pop · barely above a whisper' },
    { id: 'motion', why: 'the song you liked on a rainy drive' },
    { id: 'apocalypse', why: 'slow · city lights at night' },
    { id: 'dimensions', why: 'no words · deep water slow' },
    { id: 'emptycanvas', why: 'end-credits pace · 60 bpm' },
    { id: 'shadow', why: 'hazy guitar · like Motion Sickness' },
    { id: 'moonlight', why: 'soft acoustic · few words' },
    { id: 'jazznoir', why: 'jazz noir · streetlights in the rain' },
    { id: 'sienna', why: 'warm haze · slow build' },
    { id: 'nightfall', why: 'night-drive pulse' },
    { id: 'interference', why: 'cinematic noir · slow pull' },
    { id: 'kissoflife', why: 'smooth · low sax glow' },
  ],
  darker: [
    { id: 'careisheavy', why: 'heavy heart · slow strum' },
    { id: 'headache', why: 'the darkest thing in your library' },
    { id: 'dimensions', why: 'no words · deep and low' },
    { id: 'jazznoir', why: 'noir · minor keys' },
    { id: 'apocalypse', why: 'slow · city lights at night' },
    { id: 'moonlight', why: 'low acoustic · close' },
    { id: 'shadow', why: 'shadowy guitar' },
    { id: 'stained', why: 'cold alt haze · 63 bpm' },
    { id: 'icantmoveon', why: 'minor-key drive' },
    { id: 'idontknowwhy', why: 'quiet ache' },
    { id: 'onceinawhile', why: 'slow dream' },
    { id: 'kissoflife', why: 'low glow' },
    { id: 'comearound', why: 'late-night loop' },
    { id: 'motion', why: 'your reference, stripped back' },
  ],
  lighter: [
    { id: 'sienna', why: 'warm haze' },
    { id: 'trainstop', why: 'soft charm · a 115 bpm lift' },
    { id: 'vertigo', why: 'indie-pop warmth' },
    { id: 'istillcare', why: 'soft indie warmth' },
    { id: 'onlyme', why: 'calm · bright keys' },
    { id: 'halfway', why: 'open road · 75 bpm' },
    { id: 'thinkingofyou', why: 'a little hopeful' },
    { id: 'bewithyou', why: 'bright indie glow' },
    { id: 'dreams', why: 'a lifting chorus' },
    { id: 'backtome', why: 'golden hour' },
    { id: 'moonlight', why: 'soft landing' },
    { id: 'motion', why: 'your reference' },
  ],
  fewer: [
    { id: 'dimensions', why: 'no words · deep water' },
    { id: 'headache', why: 'instrumental · rain-paced' },
    { id: 'jazznoir', why: 'instrumental jazz noir' },
    { id: 'purity', why: 'neo-soul instrumental' },
    { id: 'fruit', why: 'smooth soul · no words' },
    { id: 'interference', why: 'instrumental · night noir' },
    { id: 'apocalypse', why: 'instrumental · slow reverb guitar' },
    { id: 'kissoflife', why: 'instrumental · sax' },
    { id: 'shadow', why: 'guitar only' },
    { id: 'comearound', why: 'guitar loop · no vocals' },
    { id: 'dreamofme', why: 'wordless haze' },
    { id: 'emptycanvas', why: 'instrumental · moody' },
    { id: 'sienna', why: 'instrumental · warm' },
    { id: 'vertigo', why: 'instrumental · soft pop' },
  ],
  voice: [
    { id: 'motion', why: 'your reference' },
    { id: 'shadow', why: 'the closest guitar tone' },
    { id: 'comearound', why: 'the same bedroom guitar' },
    { id: 'emptycanvas', why: 'the haze, slowed down' },
    { id: 'dreamofme', why: 'the dreamier side of it' },
    { id: 'apocalypse', why: 'the same slow-dance reverb' },
    { id: 'sienna', why: 'the warm side of it' },
    { id: 'vertigo', why: 'same era · indie pop' },
    { id: 'trainstop', why: 'jangly charm' },
    { id: 'moonlight', why: 'its acoustic cousin' },
    { id: 'nightfall', why: 'the driving pulse' },
    { id: 'dimensions', why: 'the comedown' },
  ],
}

export const LONGER_EXTRA: QueueItem[] = [
  { id: 'idontknowwhy', why: 'keeping it going · 20 min' },
  { id: 'onceinawhile', why: 'keeping it going · 20 min' },
  { id: 'careisheavy', why: 'keeping it going · 20 min' },
  { id: 'purity', why: 'keeping it going · 20 min' },
]

// ---------- free-form description → tracks from the library ----------
// "something calm, no words" → a queue of the catalog tracks that measure closest.
const DESC_RULES: { re: RegExp; t: Partial<Pick<Track, 'bright' | 'beat' | 'voice' | 'bpm'>>; why: string }[] = [
  { re: /moody|dark|sad|melanchol|night|noir|heavy|rain/, t: { bright: 0.15 }, why: 'moody' },
  { re: /calm|chill|soft|relax|mellow|sleep|slow|quiet|cozy|lo-?fi|study|focus/, t: { beat: 0.3, bpm: 72 }, why: 'calm' },
  { re: /hype|upbeat|party|energ|dance|fun|fast|workout|loud/, t: { beat: 0.85, bright: 0.8, bpm: 115 }, why: 'hype' },
  { re: /happy|sunny|warm|bright|hopeful|light/, t: { bright: 0.65 }, why: 'bright' },
  { re: /(no|few(er)?)\s+(words|lyrics|vocals)|instrumental|wordless/, t: { voice: 0.03 }, why: 'few words' },
  { re: /\b(vocals|singing|singer|voice)\b/, t: { voice: 0.8 }, why: 'a voice up front' },
  { re: /jazz|lounge|smooth/, t: { bright: 0.3, bpm: 62, voice: 0.08 }, why: 'jazzy' },
  { re: /dream|hazy|haze|airy|float|shoegaze/, t: { bright: 0.22, beat: 0.38 }, why: 'hazy' },
]

export function queueFromDescription(text: string, n = 8): { queue: QueueItem[]; matched: string[] } | null {
  const s = text.toLowerCase()
  const hits = DESC_RULES.filter((r) => r.re.test(s))
  if (!hits.length) return null
  const target: Partial<Record<'bright' | 'beat' | 'voice' | 'bpm', number>> = {}
  for (const h of hits)
    for (const [k, v] of Object.entries(h.t) as ['bright' | 'beat' | 'voice' | 'bpm', number][])
      target[k] = target[k] === undefined ? v : (target[k]! + v) / 2
  const dist = (t: Track) =>
    (target.bright !== undefined ? Math.abs(t.bright - target.bright) * 1.2 : 0) +
    (target.beat !== undefined ? Math.abs(t.beat - target.beat) : 0) +
    (target.voice !== undefined ? Math.abs(t.voice - target.voice) : 0) +
    (target.bpm !== undefined ? Math.abs(t.bpm - target.bpm) / 120 : 0)
  const matched = hits.map((h) => h.why)
  const queue = Object.values(TRACKS)
    .filter((t) => t.file)
    .sort((a, b) => dist(a) - dist(b))
    .slice(0, n)
    .map((t) => ({ id: t.id, why: matched.join(' · ') }))
  return { queue, matched }
}

// "Keep it going" confirms with the moment's own activity, not a generic label.
export const longerTitle = (m?: { title?: string; short?: string; sentence?: string }) => {
  const s = `${m?.short ?? ''} ${m?.sentence ?? ''} ${m?.title ?? ''}`.toLowerCase()
  if (/stud|library|lock in|focus/.test(s)) return 'Longer study'
  if (/clean/.test(s)) return 'Still cleaning'
  if (/cook/.test(s)) return 'Still cooking'
  if (/drink|hang out|party/.test(s)) return 'Keep the night going'
  if (/driv/.test(s)) return 'Longer drive'
  return 'Keep it going'
}

export const TUNE_LABEL: Record<TuneKey, { title: string; sub: string }> = {
  last: { title: 'Like last time', sub: 'soft, hazy, few words' },
  darker: { title: 'Darker tonight', sub: 'low, heavy, slower' },
  lighter: { title: 'Lighter tonight', sub: 'warm, a little hopeful' },
  fewer: { title: 'Fewer words', sub: 'more instrumental' },
  voice: { title: 'More like the voice', sub: 'the voice from Motion Sickness' },
  longer: { title: 'Longer drive', sub: 'keep it going 20 min' },
}

export interface Moment {
  id: string
  title: string
  sentence: string
  short: string
  photo?: string
  song?: string
  context: { time: string; weather: string; where: string; extra?: string[] }
  tune: TuneKey
  saved: boolean
  createdBy: 'phone' | 'voice' | 'seed'
  date: string
  queue: QueueItem[]
  understood: string[]
}

export const SEED_MOMENTS: Moment[] = [
  {
    id: 'lockin', title: 'Lock in Buddies', short: 'studying · soft & lo-fi', photo: 'img/notebook.jpg',
    sentence: 'Studying with friends at the library. Soft, lo-fi, nothing that pulls focus.',
    context: { time: '3:10 pm', weather: 'Cloudy', where: 'Library' }, tune: 'last', saved: true, createdBy: 'seed', date: 'Sep 20',
    queue: [
      { id: 'purity', why: 'smooth neo-soul · head down' },
      { id: 'jazznoir', why: 'you liked it here · Sep 20' },
      { id: 'dimensions', why: 'no words · deep focus' },
      { id: 'moonlight', why: 'quiet guitar' },
      { id: 'trainstop', why: 'a soft backdrop' },
      { id: 'istillcare', why: 'soft indie · steady' },
    ],
    understood: ['Studying', 'friends', 'Soft, lo-fi', 'nothing that pulls focus'],
  },
  {
    id: 'sunday', title: 'Sunday Reset', short: 'cleaning · chill & relaxed', photo: 'img/cat-window.jpg',
    sentence: 'Cleaning the apartment on a slow Sunday. Chill, relaxed, a little sunny.',
    context: { time: '10:24 am', weather: 'Sunny', where: 'Home' }, tune: 'last', saved: true, createdBy: 'seed', date: 'Sep 14',
    queue: [
      { id: 'sunmachine', why: 'you liked it here · Sep 14' },
      { id: 'backtome', why: 'golden hour' },
      { id: 'bewithyou', why: 'sunny indie' },
      { id: 'flutter', why: 'breezy' },
      { id: 'halfway', why: 'windows open' },
      { id: 'onlyme', why: 'a calm reset' },
      { id: 'istillcare', why: 'soft indie · light hands' },
    ],
    understood: ['Cleaning the apartment', 'slow Sunday', 'Chill, relaxed', 'a little sunny'],
  },
  {
    id: 'cooking', title: 'Cooking it Up', short: 'cooking · upbeat · fun', photo: 'img/cooking.jpg',
    sentence: 'Cooking for friends, everyone in the kitchen. Upbeat and fun, songs people can sing to.',
    context: { time: '7:05 pm', weather: 'Clear', where: 'Home' }, tune: 'last', saved: true, createdBy: 'seed', date: 'Oct 3',
    queue: [
      { id: 'goahead', why: 'a kitchen mover' },
      { id: 'backtobasics', why: 'the groove · feat. ZAB' },
      { id: 'somethinboutu', why: 'the loudest smile in your library' },
      { id: 'better', why: 'good-mood bounce' },
      { id: 'flutter', why: 'light · bouncy' },
      { id: 'nothinglasts', why: 'a singalong chorus' },
    ],
    understood: ['Cooking for friends', 'Upbeat and fun', 'songs people can sing to'],
  },
  {
    id: 'drinks', title: 'Fun mix like my drinks', short: 'hang out · chill & fuzzy', photo: 'img/drinks.jpg',
    sentence: 'Hanging out with drinks, cranberries and sparkle. Chill & fuzzy.',
    context: { time: '9:40 pm', weather: 'Clear', where: 'Echo’s place' }, tune: 'last', saved: true, createdBy: 'seed', date: 'Nov 2',
    queue: [
      { id: 'thinkingofyou', why: 'crush energy' },
      { id: 'goingthrough', why: 'a fuzzy groove' },
      { id: 'wearenotalone', why: 'Echo sent it · Nov 2' },
      { id: 'kissoflife', why: 'a smooth pour' },
      { id: 'fruit', why: 'smooth soul · refill' },
      { id: 'somethinboutu', why: 'round two' },
    ],
    understood: ['Hanging out', 'drinks', 'Chill & fuzzy'],
  },
]

export const RAINY_SENTENCE =
  'Driving home after a late shift. It’s raining. I want it moody, like the end credits of a film. Not too many words.'
export const VOICE_SENTENCE = 'Something moody for the drive home. Not too many words.'

// Phrases Spotify "understands" — underlined in the sentence. Ordered longest first.
export const UNDERSTOOD_PHRASES = [
  'keep it soft', 'I’m tired', 'Late night', 'end credits of a film', 'Not too many words', 'not too many words', 'Driving home', 'driving home', 'drive home',
  'late shift', 'raining', 'rainy', 'moody', 'calm', 'hype', 'chill', 'sad but not slow', 'Late drive home', 'late drive',
  'Rainy walk', 'rainy walk', 'Can’t sleep', 'can’t sleep', 'Cooking for friends', 'cooking', 'studying', 'focus',
  'upbeat', 'soft', 'lo-fi', 'dreamy', 'nostalgic', 'warm', 'roads are empty', 'Getting ready to go out', 'Deep focus', 'deadline',
  'dark', 'darker', 'happy', 'sad', 'energy', 'workout', 'party', 'night', 'morning',
]

// Signals Spotify reads from the phone, grouped so the list stays scannable.
export interface SignalGroup { id: 'now' | 'drive' | 'body' | 'listening'; icon: string; label: string; value: string; sources: string }
export const SIGNAL_GROUPS: SignalGroup[] = [
  { id: 'now', icon: 'rain', label: 'Tonight', value: '11:42 pm · raining · 54°F', sources: 'Clock · Weather' },
  { id: 'drive', icon: 'car', label: 'On the road', value: 'Driving · 38 min to Home', sources: 'Motion · CarPlay · Location' },
  { id: 'body', icon: 'heartFill', label: 'Running low', value: '9h shift · readiness 62', sources: 'Apple Health · Oura' },
  { id: 'listening', icon: 'sparkle', label: 'Your listening', value: 'rainy drives → moody, few words', sources: 'Spotify history' },
]

export function sentenceFromGroups(on: Set<string>) {
  let s = ''
  if (on.has('drive')) s += on.has('body') ? 'Driving home after a late shift.' : 'Driving home.'
  else if (on.has('body')) s += 'Heading home after a late shift.'
  else if (on.has('now')) s += 'Late night.'
  if (on.has('now')) s += ' It’s raining.'
  if (on.has('listening')) s += ' I want it moody, like the end credits of a film. Not too many words.'
  if (on.has('body')) s += ' I’m tired, so keep it soft.'
  return s.trim()
}
export function titleFromGroups(on: Set<string>) {
  const pre = on.has('now') ? 'Rainy' : 'Late'
  return `${pre} ${on.has('drive') ? 'night drive' : 'night in'}`
}

// Idea pills start an open sentence; the user finishes it with how it should feel.
export const IDEAS = [
  { label: 'Late drive home', text: 'Late drive home, the roads are empty. I want it ' },
  { label: 'Rainy walk', text: 'Rainy walk to the station. I want it ' },
  { label: 'Can’t sleep', text: 'Can’t sleep, it’s late and quiet. I want something ' },
  { label: 'Cooking for friends', text: 'Cooking for friends, everyone in the kitchen. I want it ' },
  { label: 'Getting ready to go out', text: 'Getting ready to go out. I want it ' },
  { label: 'Deep focus', text: 'Deep focus for a deadline. I want it ' },
]

export const FEELINGS = ['moody', 'calm', 'upbeat', 'dreamy', 'nostalgic', 'warm']

export type LikeSource = 'moment' | 'friend' | 'elsewhere'

export interface LikedEntry {
  trackId: string
  source: LikeSource
  label: string
  momentId?: string
  momentTitle?: string
  quote?: string
  time?: string
  weather?: string
  where?: string
  tags?: string[]
  photo?: string
  fresh?: boolean
  friend?: string
}

export const SEED_LIKED: LikedEntry[] = [
  { trackId: 'wearenotalone', source: 'friend', friend: 'Echo', label: 'Sent by Echo · Nov 2 · “this is so us”' },
  {
    trackId: 'motion', source: 'moment', momentTitle: 'a rainy drive', label: 'On a rainy drive · Oct 12 · used as a reference twice',
    quote: 'Something soft for the rain. The voice matters more than the beat.', time: '10:58 pm', weather: 'Raining', where: 'Driving', tags: ['soft', 'voice', 'rain'], photo: 'img/rain.jpg',
  },
  { trackId: 'lost', source: 'elsewhere', label: 'Saved from a TikTok · Sep 28' },
  {
    trackId: 'jazznoir', source: 'moment', momentId: 'lockin', momentTitle: 'Lock in Buddies', label: 'Lock in Buddies · Sep 20',
    quote: 'Soft, lo-fi, nothing that pulls focus.', time: '3:42 pm', weather: 'Cloudy', where: 'Library', tags: ['soft', 'focus'], photo: 'img/notebook.jpg',
  },
  {
    trackId: 'sunmachine', source: 'moment', momentId: 'sunday', momentTitle: 'Sunday reset', label: 'Sunday reset · Sep 14',
    quote: 'Chill, relaxed, a little sunny.', time: '10:51 am', weather: 'Sunny', where: 'Home', tags: ['chill', 'sunny'], photo: 'img/cat-window.jpg',
  },
]

export const LIKE_SUGGESTIONS = [
  { id: 'motion', context: 'liked on a rainy drive · Oct 12' },
  { id: 'apocalypse', context: 'saved from a friend · Sep 3' },
  { id: 'dimensions', context: 'from your moment Lock in Buddies' },
  { id: 'lost', context: 'saved from a TikTok · Sep 28' },
  { id: 'jazznoir', context: 'from your moment Lock in Buddies' },
  { id: 'sunmachine', context: 'from your moment Sunday Reset' },
  { id: 'wearenotalone', context: 'sent by Echo · Nov 2' },
]

export const MADE_FOR_YOU = [
  { id: 'dm1', title: 'Daily Mix 1', sub: 'half.cool, The Soundlings and more', art: ['#1a2b1a', '#1ed760', '#d6ffe4'] as [string, string, string], queue: ['backtobasics', 'better', 'goingthrough', 'somethinboutu', 'nothinglasts'] },
  { id: 'dw', title: 'Discover Weekly', sub: 'Your weekly mixtape of fresh music', art: ['#1b1036', '#8c6be5', '#ffd4f2'] as [string, string, string], queue: ['idontknowwhy', 'onceinawhile', 'careisheavy', 'wearenotalone', 'onlyme'] },
  { id: 'rr', title: 'Release Radar', sub: 'Catch all the latest music', art: ['#2b0e0e', '#ff6437', '#ffe0b8'] as [string, string, string], queue: ['runningnight', 'lost', 'thinkingofyou', 'bewithyou', 'dreams'] },
]

export const fmt = (s: number) => {
  s = Math.max(0, Math.floor(s))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
