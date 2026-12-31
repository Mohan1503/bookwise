import { resolveApiUrl } from '../services/api';

const FILES = import.meta.glob('../assets/backgrounds/*.webp', { eager: true, query: '?url', import: 'default' });

const scene = (id, name, category) => ({
  id,
  name,
  category,
  src: FILES[`../assets/backgrounds/${id}.webp`],
  thumb: FILES[`../assets/backgrounds/${id}-small.webp`],
});

/** Nature photos (sources in assets/backgrounds/CREDITS.md) and illustrations that come with Bookoleaf; admins' uploads are listed after them. */
export const SCENERY = [
  scene('mirror-lake', 'Mirror lake', 'Photo'),
  scene('mountain-mist', 'Mountain mist', 'Photo'),
  scene('ocean-sunset', 'Ocean sunset', 'Photo'),
  scene('forest-waterfall', 'Forest waterfall', 'Photo'),
  scene('rainforest-stream', 'Rainforest stream', 'Photo'),
  scene('lavender-field', 'Lavender field', 'Photo'),
  scene('tulip-field', 'Tulip field', 'Photo'),
  scene('autumn-lake', 'Autumn lake', 'Photo'),
  scene('aurora-sky', 'Aurora sky', 'Photo'),
  scene('milky-way', 'Milky Way', 'Photo'),
  scene('ocean-waves', 'Ocean waves', 'Photo'),
  scene('quiet-beach', 'Quiet beach', 'Photo'),
  scene('palm-trees', 'Palm trees', 'Photo'),
  scene('calm-water', 'Calm water', 'Photo'),
  scene('blue-hills', 'Blue hills', 'Photo'),
  scene('bamboo-forest', 'Bamboo forest', 'Photo'),
  scene('forest-path', 'Forest path', 'Photo'),
  scene('pink-blossom', 'Pink blossom', 'Photo'),
  scene('snowy-forest', 'Snowy forest', 'Photo'),
  scene('snowy-peaks', 'Snowy peaks', 'Photo'),
  scene('misty-mountains', 'Misty mountains', 'Illustration'),
  scene('sunset-lake', 'Sunset lake', 'Illustration'),
  scene('cherry-blossom', 'Cherry blossom', 'Illustration'),
  scene('pine-forest', 'Pine forest', 'Illustration'),
  scene('ocean-breeze', 'Ocean breeze', 'Illustration'),
  scene('flower-meadow', 'Flower meadow', 'Illustration'),
  scene('golden-autumn', 'Golden autumn', 'Illustration'),
  scene('northern-lights', 'Northern lights', 'Illustration'),
];

/** What readers see until they choose a background, or none, themselves. */
export const DEFAULT_SCENE = SCENERY.find((item) => item.id === 'mirror-lake');

/** The image address of a built-in scene or an uploaded background. */
export function backgroundSrc(background, { small = false } = {}) {
  if (background.src) return small ? background.thumb : background.src;
  return resolveApiUrl(background.image_url);
}
