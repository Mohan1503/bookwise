/**
 * The first-time guides. `target` is a data-tour name; steps whose button isn't on screen
 * (phones hide a few) are left out. `account` steps tell visitors they need to join.
 */
const BACKGROUND = {
  target: 'background',
  title: 'Choose where you read',
  text: 'Pick a place and it appears behind your book. This button has many more.',
  scenes: true,
};

export const READER_STEPS = [
  { title: 'Make this book yours', text: 'See how to set the background, listen, and save the parts you love. It takes less than a minute.' },
  { target: 'next', title: 'Turn the page', text: 'Press Next, use the arrow keys, or swipe on a phone. Your page is remembered.' },
  BACKGROUND,
  { target: 'theme', title: 'Rest your eyes', text: 'Switch the paper between Light, Sepia and Night.' },
  { target: 'listen', title: 'Listen instead', text: 'The book is read aloud and pages turn by themselves. You can change the voice and speed.' },
  { target: 'bookmark', title: 'Save what matters', text: 'Bookmark a page here. To highlight a sentence, select it with your mouse or finger.', account: true },
  { target: 'study', title: 'Get help from AI', text: 'Summarise the chapter or take a short quiz. Select a line or paragraph to see it in simple words, or in Telugu.', account: true },
  { target: 'zoom', title: 'Change the size', text: 'Make the page bigger or smaller. The buttons beside it show one page or two.' },
  { target: 'guide', title: 'That’s everything', text: 'Open this guide again from here at any time. Enjoy your book.' },
];

export const STORY_STEPS = [
  { title: 'Settle in for a story', text: 'See how to set the background, change the text and listen. It takes less than a minute.' },
  BACKGROUND,
  { target: 'text', title: 'Make it easy to read', text: 'Change the size of the words, the font and the paper colour.' },
  { target: 'view', title: 'Turn pages like a book', text: 'Switch between scrolling and pages that turn.' },
  { target: 'listen', title: 'Listen instead', text: 'The story is read aloud. You can change the voice and speed, or tap a sentence to jump to it.' },
  { title: 'A line you don’t understand?', text: 'Select it to see it in simple words, have it explained or read it in Telugu.', account: true },
  { target: 'kids', title: 'Reading with a child?', text: 'Kids mode shows big words and pictures, one small page at a time.' },
  { target: 'contents', title: 'Find another story', text: 'See every story in this book and the ones you have read.' },
  { target: 'guide', title: 'That’s everything', text: 'Open this guide again from here at any time. Enjoy the story.' },
];

export const KIDS_STEPS = [
  { target: 'kids-next', title: 'Turn the page', text: 'Press this for the next picture. The caterpillar shows how far you are.' },
  { target: 'kids-read', title: 'Read to me', text: 'Press this to hear the story. The rabbit reads at normal speed; press it for the slow turtle.' },
  { target: 'kids', title: 'For grown-ups', text: 'Leave Kids mode here to change the background, text size and more.' },
];
