import { CUB_MOVES, CUB_STAND, OTTER_MOVES, OTTER_STAND, SEAL_MOVES, SEAL_STAND } from './coldActs'
import { cub, CUB_DYES, CUB_FRAME, otter, OTTER_DYES, OTTER_FRAME, seal, SEAL_DYES, SEAL_FRAME } from './coldBodies'
import { HEN_MOVES, HEN_STAND, RABBIT_MOVES, RABBIT_STAND, TORTOISE_MOVES, TORTOISE_STAND } from './farActs'
import { hen, HEN_DYES, HEN_FRAME, rabbit, RABBIT_DYES, RABBIT_FRAME, tortoise, TORTOISE_DYES, TORTOISE_FRAME } from './farBodies'
import type { Pet } from './pets'
import { DINO_MOVES, DINO_STAND, GECKO_MOVES, GECKO_STAND } from './scalyActs'
import { dino, DINO_DYES, DINO_FRAME, gecko, GECKO_DYES, GECKO_FRAME } from './scalyBodies'

/** Eight more, for the app only. All of them can ride; none of them comes by itself (hides): four cost coins, the other four want something done first, see game/feats.ts. */
export const NEWCOMERS = {
  vongola: {
    name: 'Vongola', build: otter, dyes: OTTER_DYES, stands: OTTER_STAND, moves: OTTER_MOVES, frame: OTTER_FRAME, size: 1, hides: true, coins: 400,
    about: ['An otter with one clam.', 'Offers you the clam. Takes it back.', 'On its back, feet first, looking at the sky.'],
    join: ['The clam comes too. That was never a question.', 'It’ll tell you if anything falls from the sky.', 'You may hold the clam. No, you may not.'],
    home: ['It leaves. It counts the clam. One.', 'Back to the water, clam first.', 'It almost left you the clam.'],
  },
  budino: {
    name: 'Budino', build: seal, dyes: SEAL_DYES, stands: SEAL_STAND, moves: SEAL_MOVES, frame: SEAL_FRAME, size: 1, hides: true, coins: 600,
    about: ['A seal pup in its winter coat. The hat is so nobody steps on it.', 'Looks at you until you share whatever you have.', 'On its belly. It wobbles for a while after it stops.'],
    join: ['No board. It is the board.', 'Watch your step. Watch the hat.', 'It heard you have a sandwich.'],
    home: ['It wobbles home.', 'If you see a hat in the snow, go around.', 'It took the sandwich.'],
  },
  granita: {
    name: 'Granita', build: cub, dyes: CUB_DYES, stands: CUB_STAND, moves: CUB_MOVES, frame: CUB_FRAME, size: 1, hides: true, coins: 900,
    about: ['A small polar bear who thinks it’s a big one.', 'Roars. It comes out as a sneeze.', 'Sits on the board like a sledge, both arms up. Never spills.'],
    join: ['A dangerous animal joins you. It asks for a straw.', 'Bless you.', 'Both arms up. That’s the whole technique.'],
    home: ['It goes. Still nothing spilled.', 'Off to scare somebody else. Bless them.', 'Home, for more ice.'],
  },
  espresso: {
    name: 'Espresso', build: tortoise, dyes: TORTOISE_DYES, stands: TORTOISE_STAND, moves: TORTOISE_MOVES, frame: TORTOISE_FRAME, size: 1, hides: true, wants: { feat: 'races', many: 25 },
    about: ['A tortoise in a knitted shell cover.', 'Has waited sixty years to go fast.', 'Neck out, eyes wide. You fall, it spins on its back, delighted.'],
    join: ['Finally.', 'It said yes in 1964. You only just asked.', 'Faster, please. It has waited long enough.'],
    home: ['It’s going home. Give it a week.', 'Slowly, now. All downhill things end.', 'It wants to go again. It’ll be back by spring.'],
  },
  cannoli: {
    name: 'Cannoli', build: rabbit, dyes: RABBIT_DYES, stands: RABBIT_STAND, moves: RABBIT_MOVES, frame: RABBIT_FRAME, size: 1, hides: true, wants: { feat: 'flips', many: 100 },
    about: ['A rabbit. Mostly ears.', 'Shy on the ground.', 'The ears go up on every jump. So does the rabbit, with a twist nobody asked for.'],
    join: ['It said yes. Very quietly.', 'Don’t look at it. It’s easier that way.', 'It heard you coming. It hears everything.'],
    home: ['It’s gone. It was hardly here.', 'It can still hear you.', 'It left while you weren’t looking. On purpose.'],
  },
  contessa: {
    name: 'Contessa', build: hen, dyes: HEN_DYES, stands: HEN_STAND, moves: HEN_MOVES, frame: HEN_FRAME, size: 1, hides: true, coins: 1_500,
    about: ['A hen. The pearls are real.', 'Came for the terrace. Nobody said there was a mountain.', 'The body goes everywhere. The head stays exactly where it was.'],
    join: ['She’ll come. She isn’t carrying anything but the bag.', 'If anybody asks, you’re her driver.', 'One run. Then the terrace.'],
    home: ['She has a table at one.', 'She leaves. You may keep the feather.', 'It was fine. She has seen better mountains.'],
  },
  pesto: {
    name: 'Pesto', build: gecko, dyes: GECKO_DYES, stands: GECKO_STAND, moves: GECKO_MOVES, frame: GECKO_FRAME, size: 1, hides: true, wants: { feat: 'combos', many: 100 },
    about: ['A gecko in a jumper. Somebody told it there would be sun.', 'Licks the snow off its own eyes. Saves on goggles.', 'Flat on the board, stuck with all twenty toes. Cannot fall off. Cannot get off either.'],
    join: ['It’s stuck to the idea now.', 'It heard “south side” and got on.', 'All twenty toes say yes.'],
    home: ['It takes a while to peel off.', 'Off to look for the sun.', 'It’s going. Eighteen toes. Nineteen.'],
  },
  nonno: {
    name: 'Nonno', build: dino, dyes: DINO_DYES, stands: DINO_STAND, moves: DINO_MOVES, frame: DINO_FRAME, size: 1, hides: true, wants: { feat: 'coins', many: 66_000 },
    about: ['A small dino. The oldest one here by sixty-six million years.', 'Remembers when all this was ice.', 'Leans on the tail. If you wear the dino suit, it thinks you’re family.'],
    join: ['It has seen this mountain before it was one.', 'It’ll tell you about it on the lift.', 'It has its glasses. Now it can go.'],
    home: ['Time for a nap. A long one.', 'Back in a few million years.', 'It’s going home. It says dress warmly.'],
  },
} satisfies Record<string, Pet>
