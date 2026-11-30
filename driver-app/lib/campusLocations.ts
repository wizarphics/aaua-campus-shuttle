import type { LatLng } from './map';

type CampusPlace = {
  name: string;
  coordinate: LatLng;
  aliases: string[];
};

/**
 * Curated AAUA locations from campus-voice's campus map. Used only as a
 * fallback for route stops that an admin has not pinned in the admin dashboard
 * yet. Pinned `lat`/`lng` values always take priority.
 */
const PLACES: CampusPlace[] = [
  {
    name: 'ETF 750',
    coordinate: { latitude: 7.4816017, longitude: 5.7420794 },
    aliases: ['etf', 'etf 750', 'itf', 'itf 750', 'postgraduate school', 'aeb lab', 'ictac'],
  },
  {
    name: 'Faculty of Computing',
    coordinate: { latitude: 7.48218, longitude: 5.74141 },
    aliases: ['computing', 'faculty of computing', 'glass house'],
  },
  {
    name: 'Senate Building',
    coordinate: { latitude: 7.4804361, longitude: 5.7568628 },
    aliases: ['senate', 'senate building', 'senate gate', 'admin block'],
  },
  {
    name: 'AAUA Main Gate',
    coordinate: { latitude: 7.47464, longitude: 5.75133 },
    aliases: ['main gate', 'school gate', 'express gate'],
  },
  {
    name: 'Faculty of Law',
    coordinate: { latitude: 7.48074, longitude: 5.74412 },
    aliases: ['law', 'faculty of law'],
  },
  {
    name: 'Faculty of Science',
    coordinate: { latitude: 7.48111, longitude: 5.74563 },
    aliases: ['science', 'faculty of science', 'faculty of sciences', 'science annex'],
  },
  {
    name: 'Old RC',
    coordinate: { latitude: 7.48255, longitude: 5.74265 },
    aliases: ['old rc', 'old relaxation center'],
  },
  {
    name: 'New RC',
    coordinate: { latitude: 7.48125, longitude: 5.74283 },
    aliases: ['new rc', 'new relaxation center'],
  },
  {
    name: 'University Library',
    coordinate: { latitude: 7.4835395, longitude: 5.7528628 },
    aliases: ['library', 'main library', 'university library', 'awo hall', 'tet 650', 'tetfund 650'],
  },
  {
    name: 'Quadrangle',
    coordinate: { latitude: 7.48125, longitude: 5.7459 },
    aliases: ['quadrangle', 'gey lt'],
  },
  {
    name: 'OBJ Hall',
    coordinate: { latitude: 7.479601, longitude: 5.7394032 },
    aliases: ['obj', 'o b j'],
  },
  {
    name: 'Faculty of Arts and Law Lecture Theatre',
    coordinate: { latitude: 7.4803586, longitude: 5.7391894 },
    aliases: ['faculty of arts and law lecture theatre'],
  },
  {
    name: 'Pioneer Hostel',
    coordinate: { latitude: 7.4799923, longitude: 5.7415843 },
    aliases: ['pioneer hostel'],
  },
  {
    name: 'LT A',
    coordinate: { latitude: 7.4806816, longitude: 5.7403311 },
    aliases: ['lt a', 'lecture theatre a'],
  },
  {
    name: 'Student Union Building',
    coordinate: { latitude: 7.4818363, longitude: 5.7396021 },
    aliases: ['sub', 'sub gate', 'student union building'],
  },
  {
    name: 'Biochemistry Lab',
    coordinate: { latitude: 7.4801512, longitude: 5.7394348 },
    aliases: ['biochemistry lab'],
  },
  {
    name: 'Staircase Parking',
    coordinate: { latitude: 7.4813497, longitude: 5.7399319 },
    aliases: ['staircase parking'],
  },
  {
    name: 'Performing Art Park',
    coordinate: { latitude: 7.4807553, longitude: 5.7409711 },
    aliases: ['performing art park'],
  },
  {
    name: 'Intercontinental Hall',
    coordinate: { latitude: 7.480875, longitude: 5.7435929 },
    aliases: ['intercontinental hall'],
  },
  {
    name: 'Nelson Mandela Hall',
    coordinate: { latitude: 7.4815068, longitude: 5.7447593 },
    aliases: ['nelson mandela hall'],
  },
  {
    name: '30CQ',
    coordinate: { latitude: 7.482844, longitude: 5.7500099 },
    aliases: ['30cq', '30 cq', 'archy studio'],
  },
  {
    name: 'TETFUND 650',
    coordinate: { latitude: 7.4830397, longitude: 5.7527876 },
    aliases: ['tetfund 650'],
  },
  {
    name: 'FQM4+J28',
    coordinate: { latitude: 7.4847076, longitude: 5.7547714 },
    aliases: ['fqm4 j28'],
  },
  {
    name: 'Faculty of Arts',
    coordinate: { latitude: 7.4842408, longitude: 5.7571708 },
    aliases: ['faculty of arts', 'arts'],
  },
  {
    name: 'Faculty of Social Science',
    coordinate: { latitude: 7.4816861, longitude: 5.7590401 },
    aliases: ['sossa', 'social science', 'social sciences'],
  },
  {
    name: 'ENT Building',
    coordinate: { latitude: 7.4801215, longitude: 5.7588393 },
    aliases: ['ent', 'ent 500', 'nlt halls', 'agric halls'],
  },
];

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const LOOKUP = new Map<string, LatLng>();
for (const place of PLACES) {
  for (const alias of [place.name, ...place.aliases]) {
    const key = normalise(alias);
    if (key) LOOKUP.set(key, place.coordinate);
  }
}

/** Resolve a route stop name to a known AAUA coordinate, or null if unknown. */
export function resolveStopCoordinate(name: string): LatLng | null {
  const full = normalise(name);
  if (!full) return null;

  const exact = LOOKUP.get(full);
  if (exact) return exact;

  // Route stop labels are often compound, e.g. "Library / Awo Hall / Tet 650".
  // Any exact segment or whole alias match is enough for a fallback marker.
  for (const segment of full.split(/[\/,()]+/)) {
    const trimmed = segment.trim();
    if (!trimmed) continue;
    const match = LOOKUP.get(trimmed);
    if (match) return match;
  }

  const padded = ` ${full} `;
  for (const [alias, coordinate] of LOOKUP) {
    if (alias.length >= 4 && padded.includes(` ${alias} `)) return coordinate;
  }

  return null;
}
