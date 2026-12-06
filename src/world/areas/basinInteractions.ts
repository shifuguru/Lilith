import type { Condition } from '../../identity/conditions';
import type { DialogueGraph, TextVariant } from '../../interaction/dialogue';
import { examinedFlag, type Interactable } from '../../interaction/interactable';

/**
 * Authored environmental interactions for the Withered Basin. Affinity effects are quiet:
 * the player only ever reads prose. Adding a discovery = adding an entry here.
 */
const seen = (id: string): Condition => ({ flags: [examinedFlag(id)] });

const strong = (a: keyof NonNullable<Condition['all']>): Condition => ({ all: { [a]: 'strong' } });

/** Quiet text for a revisit, coloured by whichever archetype has taken hold. */
function reflection(lines: { firstWoman: string; exile: string; survivor: string; unfallen: string; plain: string }): TextVariant[] {
  return [
    { text: lines.firstWoman, when: strong('firstWoman') },
    { text: lines.exile, when: strong('exile') },
    { text: lines.survivor, when: strong('survivor') },
    { text: lines.unfallen, when: strong('unfallen') },
    { text: lines.plain },
  ];
}

const obelisk: DialogueGraph = {
  id: 'sanctum_obelisk',
  entry: [{ node: 'revisit', when: seen('sanctum_obelisk') }, { node: 'first' }],
  nodes: {
    first: {
      text: [
        {
          text: 'The red glyphs are not strange to you. They are the shape of a word you were spoken into being with, and your mouth moves around it before you can stop it.',
          when: strong('unfallen'),
        },
        {
          text: 'Red script climbs the black stone, cut by no tool you know. It is warm, as though it has only just stopped speaking.',
        },
      ],
      choices: [
        { text: 'Lay your palm against the glyphs.', effects: { unfallen: 10 }, next: 'palm' },
        { text: 'Scratch the script away with a shard of stone.', effects: { exile: 10 }, next: 'scratch' },
        { text: 'Study how the walls have weathered, and where they still offer shelter.', effects: { survivor: 10 }, next: 'study' },
        { text: 'Speak to it gently, as you would to something alive.', effects: { firstWoman: 10 }, next: 'speak' },
      ],
    },
    palm: {
      text: [{ text: 'Heat runs up your arm and a memory not your own opens: a garden, a voice, the light before there was a sun. Then the stone is only stone, and cooling.' }],
    },
    scratch: {
      text: [{ text: 'The shard skates and breaks. The glyph beneath is whole, and unbothered. Somewhere below the sand, you feel something notice you, and not forbid you.' }],
    },
    study: {
      text: [{ text: 'The south wall still holds its shade at noon, and the flagstones drain toward the pool. You file the knowledge away like a tool.' }],
    },
    speak: {
      text: [{ text: 'The obelisk does not answer. But the dust at its foot settles, the way a creature settles when it has decided you are not a threat.' }],
    },
    revisit: {
      text: reflection({
        firstWoman: 'The glyphs are warm again. You think they might be lonely, and you rest your hand there a moment longer than you need to.',
        exile: 'The stone watches you with borrowed authority. You hold its gaze until it is the stone that seems to look away.',
        survivor: 'You mark it as a landmark and nothing more: red stone, the old court, shade to the south. Useful to know where you are.',
        unfallen: 'The script reads clearly now. It is a boundary, a name, and a warning that was meant for someone else.',
        plain: 'The glyphs pulse, slow as a sleeper’s breath. You have learned what you can from them for now.',
      }),
    },
  },
};

const pool: DialogueGraph = {
  id: 'weeping_pool',
  entry: [{ node: 'revisit', when: seen('weeping_pool') }, { node: 'first' }],
  nodes: {
    first: {
      text: [
        {
          text: 'The weeping trees lean over the water as if listening to it. At your approach their long leaves stir, though the air is still.',
          when: strong('firstWoman'),
        },
        { text: 'Dark water, startlingly still, ringed with moss. The trees above it drip steadily, though it has not rained here in an age.' },
      ],
      choices: [
        { text: 'Kneel, touch the water, and listen for the roots.', effects: { firstWoman: 10 }, next: 'listen' },
        { text: 'Cup the water and drink deeply while you can.', effects: { survivor: 10 }, next: 'drink' },
        { text: 'Leave it untouched. Nothing in this place is given freely.', effects: { exile: 6, survivor: 4 }, next: 'refuse' },
        {
          text: 'Hum the tune that comes to you, and let the trees hear it.',
          when: strong('firstWoman'),
          effects: { firstWoman: 8, unfallen: 3 },
          next: 'sing',
        },
      ],
    },
    listen: {
      text: [{ text: 'Beneath the cold you feel a slow pulse, wide as the basin. Something here is alive and has been alone for a very long time. It is glad of a hand.' }],
    },
    drink: {
      text: [{ text: 'Sweet, mineral, and cold enough to ache. You drink until you can feel the heat of the day leave your bones.' }],
    },
    refuse: {
      text: [{ text: 'You step back, thirst and all. The water ripples once behind you, as if disappointed, or amused.' }],
    },
    sing: {
      text: [{ text: 'The leaves sway into the rhythm of it. For the length of a verse, the whole pool is breathing with you.' }],
    },
    revisit: {
      text: reflection({
        firstWoman: 'The trees lean toward you now. The pool is the only place in the basin that feels like it has been waiting for you specifically.',
        exile: 'The water offers you nothing you have not already decided to take, or refuse, on your own.',
        survivor: 'Water, shade, and cover. Any creature that lives here will know of this place. You keep your back to the trees.',
        unfallen: 'This is a fragment of the first gardens, left to run wild and never reclaimed. It remembers its design.',
        plain: 'The pool is as you left it, still and patient. A single leaf turns on the surface.',
      }),
    },
  },
};

const skull: DialogueGraph = {
  id: 'rejected_skull',
  entry: [{ node: 'revisit', when: seen('rejected_skull') }, { node: 'first' }],
  nodes: {
    first: {
      text: [
        { text: 'It lies here because it was refused. You know the shape of that. The skull is too long, too many-chambered, a beginning He abandoned halfway.', when: strong('exile') },
        { text: 'A skull larger than a house, its jaw wrong, its eyes too many. Whatever it was meant to be, it was never finished.' },
      ],
      choices: [
        { text: 'Close what remains of its eyes with your hands.', effects: { firstWoman: 10 }, next: 'grieve' },
        { text: 'Pry loose a fragment of bone. It is hard, light, and useful.', effects: { survivor: 10 }, next: 'take' },
        { text: 'Say aloud: “He cast you out as He cast me.”', effects: { exile: 12 }, next: 'defy' },
        { text: 'Try to recall what it was meant to become.', effects: { unfallen: 8 }, next: 'recall' },
      ],
    },
    grieve: {
      text: [{ text: 'The bone is cold and surprisingly smooth. You stay until the shadows lengthen, for no reason but that no one ever did this for it.' }],
    },
    take: {
      text: [{ text: 'The fragment rings like struck glass. Cut, it would make an edge that does not dull. You do not feel guilty, and you notice that you don’t.' }],
    },
    defy: {
      text: [{ text: 'The wind drops, then rises, and the ribs sing a low note across the sand. Perhaps it is only the wind. You choose to believe it agrees.' }],
    },
    recall: {
      text: [{ text: 'A sketch in light rises behind your eyes: something vast and gentle, meant to tend the first rivers. And then the sketch is struck through, and the light goes out.' }],
    },
    revisit: {
      text: reflection({
        firstWoman: 'You find yourself speaking to it softly. It does not mind that it cannot answer.',
        exile: 'The skull is a monument now. Your monument, in a way, to everything that was told it did not belong.',
        survivor: 'Bone this size will outlast any shelter you build. You note the dry riverbed that runs east from its jaw.',
        unfallen: 'You can nearly read the maker’s hesitation in the curve of the brow. The design was sound. The mercy was missing.',
        plain: 'The skull watches the sky with its many eyes, patient as a quarry.',
      }),
    },
  },
};

const gate: DialogueGraph = {
  id: 'broken_gate',
  entry: [{ node: 'revisit', when: seen('broken_gate') }, { node: 'first' }],
  nodes: {
    first: {
      text: [
        { text: 'Two cracked pylons stand a stone’s throw apart, joined by nothing but a fading hum in the air. You are the first thing in a long time to pass between them.' },
      ],
      choices: [
        { text: 'Step through where the ward has failed.', effects: { exile: 8 }, next: 'through' },
        { text: 'Speak the old words and still the ward before you pass.', effects: { unfallen: 10 }, next: 'words' },
        { text: 'Search the pylon bases for the builders’ marks.', effects: { survivor: 8 }, next: 'marks' },
      ],
    },
    through: {
      text: [{ text: 'The air snags at you like a thorn bush, then lets go. Nothing follows you through, and nothing welcomes you either.' }],
    },
    words: {
      text: [{ text: 'The syllables come to you the way a dream you had long ago comes back. The hum fades, politely, as for a guest of the house.' }],
    },
    marks: {
      text: [{ text: 'Tally marks, a workman’s sign, a crude drawing of a bird. Even the builders were afraid of what they built. You keep that thought for later.' }],
    },
    revisit: {
      text: reflection({
        firstWoman: 'You wonder who laid these stones, and whether they had children, and whether they were afraid.',
        exile: 'The gate was meant to keep something in, or out. You have decided it no longer applies to you.',
        survivor: 'A chokepoint. Good to know it is here, good to know both sides of it.',
        unfallen: 'The ward still recognises you. It dims, once, as a sentry might lower his spear.',
        plain: 'The hum between the pylons is fainter than before.',
      }),
    },
  },
};

const grove: DialogueGraph = {
  id: 'stone_tree',
  entry: [{ node: 'revisit', when: seen('stone_tree') }, { node: 'first' }],
  nodes: {
    first: {
      text: [
        { text: 'A tree turned entirely to stone in the act of reaching. Every branch ends in a hand-shaped fork, as though it had been trying to catch something.' },
      ],
      choices: [
        { text: 'Press your ear to the bark and listen for sap.', effects: { firstWoman: 8, unfallen: 4 }, next: 'ear' },
        { text: 'Snap a branch. It would make a fine spear.', effects: { survivor: 8 }, next: 'branch' },
        { text: 'Scratch your own mark into it, deep.', effects: { exile: 8 }, next: 'mark' },
        { text: 'Recall the day this tree was named.', when: strong('unfallen'), effects: { unfallen: 8 }, next: 'name' },
      ],
    },
    ear: {
      text: [{ text: 'Silence, then a single slow tick, like water finding its way through rock. You are not certain the tree is dead. You are certain it is waiting.' }],
    },
    branch: {
      text: [{ text: 'It breaks cleanly with a sound like a bell. The stump does not bleed. The weight of the branch in your hand is comforting.' }],
    },
    mark: {
      text: [{ text: 'Stone dust flakes from the groove. The mark is crude, but it is yours, and it will outlast you. That seems a fair trade.' }],
    },
    name: {
      text: [{ text: 'It had a name, once, sung rather than spoken. You say it quietly, and a single grain of stone falls loose from the tallest branch, like a leaf in autumn.' }],
    },
    revisit: {
      text: reflection({
        firstWoman: 'You rest your forehead against the bark. Even in stone, a thing can still be loved.',
        exile: 'Your mark has not weathered at all. Of everything here, only you have left a lasting trace.',
        survivor: 'No leaves, no fruit, no use. You note which way the branches lean: the prevailing wind, and the direction of water.',
        unfallen: 'This was a witness tree, planted to remember. It remembers still.',
        plain: 'The petrified branches reach on into the haze, stopped mid-gesture.',
      }),
    },
  },
};

export const BASIN_INTERACTABLES: Interactable[] = [
  { id: 'sanctum_obelisk', x: 30.5, y: 16.5, radius: 3, prompt: 'Read the glyphs', markerZ: 70, dialogue: obelisk },
  { id: 'weeping_pool', x: 15.5, y: 17.5, radius: 3, prompt: 'Kneel at the water', markerZ: 30, dialogue: pool },
  { id: 'rejected_skull', x: 11.5, y: 36.5, radius: 3, prompt: 'Examine the skull', markerZ: 40, dialogue: skull },
  { id: 'broken_gate', x: 20.5, y: 20, radius: 2.4, prompt: 'Cross the threshold', markerZ: 70, dialogue: gate },
  { id: 'stone_tree', x: 34, y: 33, radius: 3, prompt: 'Touch the stone tree', markerZ: 60, dialogue: grove },
];
