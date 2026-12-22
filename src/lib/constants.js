import {
  Activity,
  BookHeart,
  Camera,
  Check,
  Clock,
  Gift,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  Settings,
  Sparkles,
} from 'lucide-react';

export const NAV = [
  ['home', 'Home', Heart],
  ['chat', 'Chat', MessageCircle],
  ['us', 'Us', Sparkles],
  ['memories', 'Memories', Camera],
  ['songs', 'Our Songs', Music],
  ['letters', 'Open When', Gift],
  ['journal', 'Journal', BookHeart],
  ['play', 'Play Together', Activity],
  ['bucket', 'Bucket List', Check],
  ['timeline', 'Our Timeline', Clock],
  ['map', 'Love Map', MapPin],
  ['settings', 'Settings', Settings],
];

export const MOODS = [
  '😊 Happy',
  '🥹 Emotional',
  '😴 Tired',
  '😔 Sad',
  '😌 Calm',
  '🤩 Excited',
  '😤 Frustrated',
  '❤️ Loved',
];

export const LOVE = [
  'Thinking of you',
  'Sending a hug',
  'Miss you',
  'You’re special',
  'I appreciate you',
  'I love you',
];

export const GAMES = [
  ['This or That', 'Quick choices, no overthinking.'],
  ['How Well Do You Know Me?', 'Make a guess, then find out.'],
  ['Would You Rather', 'The important questions, obviously.'],
  ['Truth or Dare', 'Keep it cute. Keep it curious.'],
  ['20 Questions', 'Think of a thing. Let them guess.'],
  ['Emoji Guess', 'Decode a tiny story together.'],
  ['Relationship Trivia', 'How well do you remember?'],
  ['Guess My Answer', 'Answer, then compare together.'],
];

export const QUESTIONS = [
  'What’s one ordinary day with us you’d relive?',
  'What are you looking forward to doing together?',
  'What little thing did I do recently that made you smile?',
];

export const DATE_CATEGORIES = {
  'At home': [
    'Choose a new recipe and cook it together.',
    'Build a blanket fort and watch a comfort film.',
  ],
  Outdoors: [
    'Take a thermos somewhere with a view and watch the light change.',
    'Pick a new trail and bring snacks for the halfway point.',
  ],
  Movie: ['Pick a film neither of you has seen and make a little snack board.'],
  Food: ['Visit a weekend market and choose ingredients for dinner.'],
  Games: ['Choose a co-op game neither of you has played before.'],
  'Budget-friendly': ['Go for a walk with no destination and stop wherever looks lovely.'],
  'Special occasion': ['Dress up for dinner somewhere you have both wanted to try.'],
};
export const DATES = Object.values(DATE_CATEGORIES).flat();
