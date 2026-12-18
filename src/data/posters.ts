import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/photos/*.jpg', { eager: true });
export const photo = (key: string) => files[`../assets/photos/${key}.jpg`].default;

export type Poster = { src: string; srcset: string; w: number; h: number };

export async function poster(key: string, widths = [480, 800, 1200]): Promise<Poster> {
  const src = photo(key);
  const avif = await getImage({ src, widths: widths.filter((w) => w <= src.width), format: 'avif', quality: 58 });
  const jpg = await getImage({ src, width: Math.min(960, src.width), format: 'jpg', quality: 70 });
  return { src: jpg.src, srcset: avif.srcSet.attribute, w: src.width, h: src.height };
}
