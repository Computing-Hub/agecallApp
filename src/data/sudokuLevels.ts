import { SudokuShape, Technique, makeShape } from '../utils/sudoku';

/**
 * The levels are a teaching order, not just a difficulty ladder. Each one adds exactly one
 * new way of reasoning, and only ever generates puzzles finishable with the techniques
 * introduced up to that point — so a player is never stuck needing an idea nobody has
 * shown them yet.
 *
 * The first two levels are deliberately smaller than a real Sudoku. A 4x4 grid teaches the
 * one rule of the game in about a minute, which a full 9x9 does not.
 */
export interface SudokuLevel {
  id: string;
  number: number;
  name: string;
  /** One line, shown on the level button. */
  tagline: string;
  shape: SudokuShape;
  /** How many numbers to leave on the board. Fewer clues, more work. */
  clues: number;
  techniques: Technique[];
  /** Techniques the puzzle must genuinely need, so the level's new idea actually comes up. */
  requires?: Technique[];
  /** The new idea this level teaches, in the words used on the lesson card. */
  lesson: {
    title: string;
    points: string[];
  };
}

export const SUDOKU_LEVELS: SudokuLevel[] = [
  {
    id: 'first-steps',
    number: 1,
    name: 'First Steps',
    tagline: 'A tiny 4 by 4 grid. Learn the one rule.',
    shape: makeShape(2, 2),
    clues: 8,
    techniques: ['last-free-cell', 'hidden-single-box', 'hidden-single-line', 'naked-single'],
    lesson: {
      title: 'The only rule there is',
      points: [
        'Fill every empty square with a number from 1 to 4.',
        'A number may appear only once in each row.',
        'A number may appear only once in each column.',
        'A number may appear only once in each outlined box.',
        'Start where a row, a column or a box has just one square left empty.',
      ],
    },
  },
  {
    id: 'warm-up',
    number: 2,
    name: 'Warm Up',
    tagline: 'Six by six. Hunt for the last empty square.',
    shape: makeShape(2, 3),
    clues: 16,
    techniques: ['last-free-cell', 'hidden-single-box', 'hidden-single-line', 'naked-single'],
    lesson: {
      title: 'Find the square with no choice',
      points: [
        'Each box is 2 squares tall and 3 wide, and holds the numbers 1 to 6.',
        'Look for a row, column or box with only one gap — the missing number goes there.',
        'Then look at one empty square and cross off everything it can already see.',
      ],
    },
  },
  {
    id: 'gentle-nine',
    number: 3,
    name: 'Gentle Nine',
    tagline: 'A real 9 by 9 puzzle, with plenty of help on the board.',
    shape: makeShape(3, 3),
    clues: 42,
    techniques: ['last-free-cell', 'hidden-single-box', 'hidden-single-line', 'naked-single'],
    lesson: {
      title: 'Where can this number go?',
      points: [
        'Pick a number, say 7, and one box that has not got one yet.',
        'Cross out every row and column in that box that already contains a 7.',
        'If just one square survives, the 7 goes there. This is the move that solves most puzzles.',
      ],
    },
  },
  {
    id: 'steady',
    number: 4,
    name: 'Steady',
    tagline: 'Fewer numbers to start with. Same thinking.',
    shape: makeShape(3, 3),
    clues: 34,
    techniques: ['last-free-cell', 'hidden-single-box', 'hidden-single-line', 'naked-single'],
    lesson: {
      title: 'Two ways of looking',
      points: [
        'From the number: where in this box can a 7 still go?',
        'From the square: which numbers can this square still take?',
        'When either question has exactly one answer, you have found a move.',
        'Turn on Pencil marks to see the remaining choices written into every square.',
      ],
    },
  },
  {
    id: 'thinker',
    number: 5,
    name: 'Thinker',
    tagline: 'Introduces locked pairs.',
    shape: makeShape(3, 3),
    clues: 30,
    techniques: [
      'last-free-cell',
      'hidden-single-box',
      'hidden-single-line',
      'naked-single',
      'naked-pair',
    ],
    requires: ['naked-pair'],
    lesson: {
      title: 'Locked pairs',
      points: [
        'Sometimes two squares in the same row, column or box can each hold only the same two numbers.',
        'You do not know which way round they go — but between them they use up both numbers.',
        'So no other square in that row, column or box can hold either of them.',
        'That single thought often unlocks several squares at once.',
      ],
    },
  },
  {
    id: 'sharp-mind',
    number: 6,
    name: 'Sharp Mind',
    tagline: 'Introduces pointing pairs. The full puzzle.',
    shape: makeShape(3, 3),
    clues: 28,
    techniques: [
      'last-free-cell',
      'hidden-single-box',
      'hidden-single-line',
      'naked-single',
      'naked-pair',
      'pointing',
    ],
    requires: ['pointing'],
    lesson: {
      title: 'Pointing pairs',
      points: [
        'Look at one box and one number — say every place a 4 could still go in that box.',
        'If all of those squares sit in the same row, the 4 for that box is somewhere in that row.',
        'So the rest of that row, outside the box, cannot hold a 4.',
        'You have not filled a square, but you have narrowed the whole row.',
      ],
    },
  },
];

export function levelById(id: string): SudokuLevel | undefined {
  return SUDOKU_LEVELS.find(level => level.id === id);
}
