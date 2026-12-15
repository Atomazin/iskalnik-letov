// Iz paketa world-atlas (Natural Earth 1:50m, javna last) izreže Evropo z okolico
// in shrani obrise kopnega ter državne meje v src/data/mapGeometry.json.
// Zagon: npm run build:map
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature, mesh } from 'topojson-client';

const BOX = { minLon: -45, maxLon: 80, minLat: 3, maxLat: 78 };
const require = createRequire(import.meta.url);
const atlas = JSON.parse(readFileSync(require.resolve('world-atlas/countries-50m.json'), 'utf8'));

const SIDES = [
  { axis: 0, limit: BOX.minLon, inside: (p) => p[0] >= BOX.minLon },
  { axis: 0, limit: BOX.maxLon, inside: (p) => p[0] <= BOX.maxLon },
  { axis: 1, limit: BOX.minLat, inside: (p) => p[1] >= BOX.minLat },
  { axis: 1, limit: BOX.maxLat, inside: (p) => p[1] <= BOX.maxLat }
];

function cross(a, b, { axis, limit }) {
  const t = (limit - a[axis]) / (b[axis] - a[axis]);
  const p = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
  p[axis] = limit;
  return p;
}

// Sutherland–Hodgman: obreži poligon na pravokotnik
function clipRing(ring) {
  let pts = ring.slice(0, -1);
  for (const side of SIDES) {
    const out = [];
    pts.forEach((cur, i) => {
      const prev = pts[(i + pts.length - 1) % pts.length];
      if (side.inside(cur) !== side.inside(prev)) out.push(cross(prev, cur, side));
      if (side.inside(cur)) out.push(cur);
    });
    pts = out;
    if (!pts.length) break;
  }
  return pts;
}

// Obroči čez 180. poldnevnik (Rusija) skočijo s +180 na -180. Brez poravnave
// bi se zaprli z vodoravno črto čez ves zemljevid.
function unwrapRing(ring) {
  let shift = 0;
  return ring.map(([lon, lat], i) => {
    if (i > 0) {
      const step = lon - ring[i - 1][0];
      if (step > 180) shift -= 360;
      else if (step < -180) shift += 360;
    }
    return [lon + shift, lat];
  });
}

// Evropa na 0,01 stopinje natančno, oddaljeni kraji le grobo (manjša datoteka)
const isDetailed = (lon, lat) => lon > -26 && lon < 43 && lat > 26.5 && lat < 71.5;

function round(points) {
  const out = [];
  for (const [lon, lat] of points) {
    const k = isDetailed(lon, lat) ? 100 : 4;
    const p = [Math.round(lon * k) / k, Math.round(lat * k) / k];
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out;
}

const inBox = (p) => SIDES.every((s) => s.inside(p));

// Kopno kot ena ploskev: zunanji obrisi vseh držav brez notranjih meja
const landAtlas = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json'), 'utf8'));
const landGeo = feature(landAtlas, landAtlas.objects.land);
const geometries = landGeo.type === 'FeatureCollection' ? landGeo.features.map((f) => f.geometry) : [landGeo.geometry];
const land = geometries
  .flatMap((g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates))
  .flat()
  .flatMap((ring) => {
    const whole = unwrapRing(ring);
    return [-360, 0, 360].map((shift) => round(clipRing(whole.map(([lon, lat]) => [lon + shift, lat]))));
  })
  .filter((ring) => ring.length >= 3);

const borders = [];
for (const line of mesh(atlas, atlas.objects.countries, (a, b) => a !== b).coordinates) {
  let run = [];
  for (const p of line) {
    if (inBox(p)) run.push(p);
    else {
      if (run.length > 1) borders.push(round(run));
      run = [];
    }
  }
  if (run.length > 1) borders.push(round(run));
}

const target = new URL('../src/data/mapGeometry.json', import.meta.url);
const json = JSON.stringify({ land, borders: borders.filter((l) => l.length > 1) });
writeFileSync(target, json + '\n');
console.log(`land: ${land.length}, borders: ${borders.length}, ${(json.length / 1024).toFixed(0)} kB`);
