import { miramarHeight } from '../tidelinee/miramarLayout.js';

// World footprint in world units (metres). Terrain mesh and the shore heightmap share it.
export const ISLAND_SIZE = 2400;

// Height above sea level (y = 0), aligned to the Miramar Beach Promenade layout.
export function islandHeight(x, z) {
  return miramarHeight(x, z);
}
