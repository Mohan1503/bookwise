/**
 * Category metadata for the storefront.
 *
 * `icon` holds the Lucide React component name used to render the icon, `tone` is
 * the category's colour (CategoryCard tints itself with it), and `image` holds a representative cover used on the browse-by-category strip.
 * Category ids match the `category` values stored on each book in books.js.
 */

export const categories = [
  {
    id: 'fiction',
    name: 'Fiction',
    description: 'Stories, novels and imagined worlds to disappear into.',
    icon: 'BookOpen',
    tone: '#4a5bd4',
    image: 'https://covers.openlibrary.org/b/isbn/9780743273565-L.jpg',
  },
  {
    id: 'personal-development',
    name: 'Personal Development',
    description: 'Practical habits and frameworks for becoming your best self.',
    icon: 'Sparkles',
    tone: '#c77a0a',
    image: 'https://covers.openlibrary.org/b/isbn/9780735211292-L.jpg',
  },
  {
    id: 'technology',
    name: 'Technology',
    description: 'Engineering, software craft and the tools shaping our future.',
    icon: 'Cpu',
    tone: '#2f6f9f',
    image: 'https://covers.openlibrary.org/b/isbn/9780135957059-L.jpg',
  },
  {
    id: 'business',
    name: 'Business',
    description: 'Strategy, startups and the thinking behind great companies.',
    icon: 'Briefcase',
    tone: '#5b6472',
    image: 'https://covers.openlibrary.org/b/isbn/9780804139298-L.jpg',
  },
  {
    id: 'psychology',
    name: 'Psychology',
    description: 'How the mind works, from behaviour to decision making.',
    icon: 'Brain',
    tone: '#9a4fb5',
    image: 'https://covers.openlibrary.org/b/isbn/9780374533557-L.jpg',
  },
  {
    id: 'science',
    name: 'Science',
    description: 'Big ideas about the universe, life and everything between.',
    icon: 'Microscope',
    tone: '#0f8a8a',
    image: 'https://covers.openlibrary.org/b/isbn/9780553380163-L.jpg',
  },
  {
    id: 'biography',
    name: 'Biography',
    description: 'True stories of lives that changed the way we see the world.',
    icon: 'Feather',
    tone: '#a65a2e',
    image: 'https://covers.openlibrary.org/b/isbn/9780062316097-L.jpg',
  },
  {
    id: 'finance',
    name: 'Finance',
    description: 'Money, markets and the psychology of building wealth.',
    icon: 'PiggyBank',
    tone: '#2f8a4e',
    image: 'https://covers.openlibrary.org/b/isbn/9780857197689-L.jpg',
  },
  {
    id: 'adventure',
    name: 'Adventure',
    description: 'Voyages, quests and danger on the horizon.',
    icon: 'Compass',
    tone: '#d1601f',
  },
  {
    id: 'childrens',
    name: "Children's",
    description: 'Stories written for young readers, loved at any age.',
    icon: 'ToyBrick',
    tone: '#d6457a',
  },
  {
    id: 'classics',
    name: 'Classics',
    description: 'Enduring books that have shaped literature.',
    icon: 'Landmark',
    tone: '#8a6a2f',
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    description: 'Impossible worlds with their own rules.',
    icon: 'WandSparkles',
    tone: '#7a4fd0',
  },
  {
    id: 'folk-tales',
    name: 'Folk Tales',
    description: 'Stories handed down by word of mouth.',
    icon: 'MoonStar',
    tone: '#3f5f9e',
  },
  {
    id: 'horror',
    name: 'Horror',
    description: 'Dark, chilling stories best read with the lights on.',
    icon: 'Ghost',
    tone: '#5d4468',
  },
  {
    id: 'indian-literature',
    name: 'Indian Literature',
    description: 'Novels, stories and memoirs by Indian writers.',
    icon: 'Flower2',
    tone: '#c2502e',
  },
  {
    id: 'mystery',
    name: 'Mystery',
    description: 'Clues, secrets and one last twist.',
    icon: 'Fingerprint',
    tone: '#3b6b78',
  },
  {
    id: 'philosophy',
    name: 'Philosophy',
    description: 'Old questions about how to live.',
    icon: 'Scale',
    tone: '#6b7a2a',
  },
  {
    id: 'romance',
    name: 'Romance',
    description: 'Love stories, from first glances to hard-won endings.',
    icon: 'Heart',
    tone: '#c93a55',
  },
  {
    id: 'science-fiction',
    name: 'Science Fiction',
    description: 'Futures, machines and distant planets.',
    icon: 'Rocket',
    tone: '#1f7fc0',
  },
  {
    id: 'stories',
    name: 'Stories',
    description: 'Folk tales, fables and short stories, one at a time.',
    icon: 'ScrollText',
    tone: '#b0770f',
  },
  {
    id: 'thriller',
    name: 'Thriller',
    description: 'Tense, fast and hard to put down.',
    icon: 'Zap',
    tone: '#b3303a',
  },
];

/** Look up a single category by id or by display name. */
export function getCategoryById(idOrName) {
  if (!idOrName) return null;
  const needle = String(idOrName).toLowerCase();
  return (
    categories.find(
      (category) =>
        category.id.toLowerCase() === needle || category.name.toLowerCase() === needle,
    ) ?? null
  );
}

/** The "All" pseudo-category used by storefront filters. */
export const ALL_CATEGORY = 'All';
