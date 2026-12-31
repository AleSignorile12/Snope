/** Everything the game says. A friend on the chairlift: short, plain, dry. Never shouts, nags or counts idle time. */
const LINES = {
  fall: [
    'Snow in the goggles.', 'That was nearly something.', 'The snow is fine. Thanks for checking.', 'Very soft landing. Wrong end.',
    'You found the ground.', 'The mountain wins that one.', 'Ten out of ten for commitment.', 'Technically, you did stop.',
    'Some snow went down your neck.', 'We can call that a snow inspection.', 'The board says it was your idea.', 'Nobody saw. The marmot saw.',
    'Bold. Horizontal, but bold.', 'You left a very nice shape in the snow.', 'Gravity sends its regards.', 'The first bit was great.',
  ],
  trick: [
    'You meant that. Obviously.', 'Smooth. Suspiciously smooth.', 'Somewhere, a snowman nods.', 'Your knees would like a word.', 'Do that again, but act casual.',
    'The lift queue went quiet.', 'Landed. Even you look surprised.', 'Your grandmother would clap. Then worry.', 'That one goes in the postcard.',
    'Physics is taking notes.', 'Two feet, one landing. Lovely.', 'Tell people it was windy, too.',
  ],
  chain: ['Now you’re just showing off.', 'Keep going, nobody’s counting. We’re counting.', 'This is getting out of hand. Good.', 'Your legs are writing a complaint.'],
  gates: ['The flags are starting to trust you.', 'Neat. Like combed hair.', 'A slalom teacher just wiped away a tear.', 'You could thread a needle down here.', 'Left, right, left. You’ve read the manual.'],
  find: ['Told you there was something out here.', 'Not on the postcard. Better.', 'You could have just followed the run.', 'Worth the detour.', 'Someone will ask how you found it. Shrug.', 'The map feels a bit smug now.'],
  wide: ['The map gave up. You didn’t.', 'Nobody has skied here since Tuesday.', 'There’s no wall. We checked.', 'Left is also a direction.', 'More mountain. They keep making it.'],
  opened: ['It was here all along.', 'Somebody left the lift running for you.', 'Fresh snow, nobody’s tracks but yours.'],
  sit: ['Good spot.', 'The mountain isn’t going anywhere.', 'Best seat in the house.', 'If you had a sandwich, now would be the time.', 'Listen. Nothing. Perfect.'],
  hit: ['Right in the backpack.', 'Cold. Personal. Nice arm.', 'Snow down the collar. Classic.', 'They felt that one.', 'Direct hit. No remorse.'],
  miss: ['Close. To something.', 'The snow had it coming.', 'Blame the wind.', 'The mountain didn’t even blink.', 'Warm-up throw. Obviously.'],
  revenge: ['You started it.', 'Fair’s fair.', 'Two can play.', 'They’ve been practising.'],
  loop: ['The zero is impressed.', 'Round is also a direction.', 'Still no page in there.', 'You’re getting somewhere. The same place.'],
  dizzy: ['The zero wins.', 'Which way is up? Take your time.', 'The mountain is still spinning.', 'Lunch would like a word.'],
  bottom: ['Your legs say thank you.', 'New excuses available.', 'Hot chocolate can wait.', 'The mountain is still up there.', 'That was the long way down.'],
  cabin: ['Mind the doors. And your poles.', 'That was the easy way up.', 'Same view, other direction.'],
  cannon: ['Perfectly normal lift.', 'No queue at this one. Odd.', 'Arms in, please.', 'It worked on the snowman.'],
  lost: ['We don’t know either. Luckily, he saw your jacket.', 'The map gave up on you. Mountain rescue didn’t.', 'No signs, no lift, no village. But we sent somebody.', 'Nobody rides out here. He was having lunch.'],
  heli: ['He has a licence. We saw a photo.', 'Hold on to your hat.', 'He does this for biscuits.', 'Don’t look down. Or do, it’s nice.'],
  free: ['Like nothing happened.', 'Snow in every pocket.', 'You left the shape there. Nice.', 'Fresh as a snowman.'],
}
/** One each for the parts of the mountain. */
export const REGION_LINES: Record<string, string> = {
  'Above the trees': 'Nothing up here but wind and good ideas.',
  'The upper woods': 'The trees were here first.',
  'The jump park': 'What goes up is your problem.',
  'The deep forest': 'Aim for the gaps. That’s the whole trick.',
  'The long clearing': 'Fewer trees. Fewer excuses.',
  'The frozen lake': 'It’s solid. Probably.',
  'The lower woods': 'You can smell the fondue from here.',
  'The village': 'Slow down. People have soup.',
}

const left = new Map<readonly string[], string[]>()
/** The next one of a list, in a random order, none twice until all have been said. */
export function one(all: readonly string[]) {
  let rest = left.get(all)
  if (!rest?.length) left.set(all, (rest = [...all].sort(() => Math.random() - 0.5)))
  return rest.pop()!
}
/** The next line of a kind. */
export const line = (kind: keyof typeof LINES) => one(LINES[kind])
