// Residential building layer (OpenStreetMap). Chunks are loaded on demand when the map is zoomed in.
// A building is a possible residential origin, not a verified household or EV owner.
import { dataUrl } from './data';

export const BUILDING_MIN_ZOOM = 13;

export const BUILDING_TYPES = [
  { code: 0, label: 'Single-family' },
  { code: 1, label: 'Attached house' },
  { code: 2, label: 'Multi-unit' },
  { code: 3, label: 'Residential' },
];

const chunkCache = new Map();

/** Rows arrive as [lon, lat, type, blockGroupIndex]; resolve the index to a GEOID once. */
export function loadBuildingChunk(file, blockGroupFeatures) {
  if (!chunkCache.has(file)) {
    const promise = fetch(dataUrl(`residential_buildings/${file}`))
      .then((res) => {
        if (!res.ok) throw new Error(`Could not load ${file}`);
        return res.json();
      })
      .then((rows) => rows.map(([lon, lat, type, index]) => ({
        position: [lon, lat],
        type,
        geoid: String(blockGroupFeatures[index]?.properties?.GEOID ?? ''),
      })))
      .catch((error) => {
        chunkCache.delete(file);
        throw error;
      });
    chunkCache.set(file, promise);
  }
  return chunkCache.get(file);
}

/** Optional index; the dashboard still works if the building files are absent. */
export async function loadBuildingIndex() {
  try {
    const res = await fetch(dataUrl('residential_buildings/index.json'));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/** [single-family, attached, multi-unit, unspecified] -> summary for the detail panel. */
export function buildingSummary(counts) {
  if (!counts) return null;
  const total = counts.reduce((a, b) => a + b, 0);
  return { total, multiUnit: counts[2], singleFamily: counts[0] + counts[1] };
}
