/** Original studio photographs. Not taken from another salon's site. */
export const photos = {
  hero: "/photos/hero-portrait.jpg",
  floor: "/photos/salon-floor.jpg",
  cuts: "/photos/tile-cuts.jpg",
  color: "/photos/tile-color.jpg",
  treatments: "/photos/tile-treatments.jpg",
  wax: "/photos/tile-wax.jpg",
  makeup: "/photos/tile-makeup.jpg",
} as const;

export type PhotoId = keyof typeof photos;

export function categoryPhoto(id: string): string {
  if (id in photos && id !== "hero" && id !== "floor") return photos[id as PhotoId];
  return photos.cuts;
}
