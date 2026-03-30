import { createNoise2D } from 'simplex-noise';
import alea from 'alea';
import { selectBiome } from './biomes';

export type Hex = {
  coordinates: [number, number];
  elevation: number;
};

export type GenerateOptions = {
  useFBM: boolean;
  useDomainWarping: boolean;
  warpIntensity: number;
  warpScale: number;
};

export type GenerateParams = {
  noiseScale: number;
  octaves: number;
  persistence: number;
  lacunarity: number;
  amplitude: number;
  frequency: number;
  mapHeight: number;
  mapWidth: number;
  offsetX: number;
  offsetY: number;
  seed: string;
  options: GenerateOptions;
};

/**
 * Compute the elevation value for a single tile at the given coordinates.
 * This is the core noise function used by both client (rendering) and server (validation).
 */
export function computeElevation(
  x: number,
  y: number,
  params: GenerateParams,
  noise2D: ReturnType<typeof createNoise2D>
): number {
  let noiseValue = 0;
  let f = params.frequency;
  let a = params.amplitude;

  for (let i = 0; i < params.octaves; i++) {
    let xCoord = ((x + params.offsetX) * f) / params.noiseScale;
    let yCoord = ((y + params.offsetY) * f) / params.noiseScale;

    if (params.options.useDomainWarping) {
      const warp =
        params.options.warpIntensity *
        noise2D(xCoord / params.options.warpScale, yCoord / params.options.warpScale);
      xCoord += warp;
      yCoord += warp;
    }

    let octaveValue = noise2D(xCoord, yCoord);

    if (params.options.useFBM) {
      octaveValue *= a;
    }

    noiseValue += octaveValue;
    f *= params.lacunarity;
    a *= params.persistence;
  }

  return (noiseValue + 1) / 2;
}

/**
 * Create a seeded noise function from a seed string.
 */
export function createSeededNoise(seed: string) {
  const prng = alea(seed);
  return createNoise2D(prng);
}

/**
 * Generate the full map grid and render to a canvas.
 * Used by the client for visual rendering.
 */
export function generate(
  noiseScale: number,
  octaves: number,
  persistence: number,
  lacunarity: number,
  amplitude: number,
  frequency: number,
  mapHeight: number,
  mapWidth: number,
  offsetX: number,
  offsetY: number,
  seed: string,
  canvas: HTMLCanvasElement,
  options: GenerateOptions
) {
  const noise2D = createSeededNoise(seed);
  const ctx = canvas.getContext('2d');
  const tileSize = 4;
  canvas.width = mapWidth * tileSize;
  canvas.height = mapHeight * tileSize;

  const params: GenerateParams = {
    noiseScale,
    octaves,
    persistence,
    lacunarity,
    amplitude,
    frequency,
    mapHeight,
    mapWidth,
    offsetX,
    offsetY,
    seed,
    options,
  };

  let grid: Hex[] = [];

  for (let x = 0; x < mapWidth; x++) {
    for (let y = 0; y < mapHeight; y++) {
      const elevation = computeElevation(x, y, params, noise2D);

      grid.push({
        coordinates: [x, y],
        elevation,
      });

      const rectX = x * tileSize;
      const rectY = y * tileSize;

      const biome = selectBiome(elevation);
      const { r, g, b, alpha } = biome.color;
      ctx!.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
      ctx!.fillRect(rectX, rectY, tileSize, tileSize);
    }
  }

  return grid;
}
