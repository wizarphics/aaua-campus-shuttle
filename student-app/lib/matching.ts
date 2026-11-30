import type { RouteRecord, RouteStop } from './types/route';
import type { ShuttleRecord } from './types/shuttle';

export interface MatchCandidate {
  shuttleId: string;
  routeId: string;
  routeName: string;
  plateNumber: string;
  estimatedMinutes: number;
  availableSeats: number;
  capacity: number;
  nearestStopName: string | null;
  destinationName: string;
  /** True when the shuttle must complete the loop before reaching the origin. */
  isNextLoop: boolean;
}

export interface MatchDiagnostics {
  routeCount: number;
  shuttleCount: number;
  activeShuttles: Array<{ plateNumber: string; routeId: string | null }>;
  routesWithOrigin: string[];
  routesWithBothStops: string[];
  hint: string;
}

const EARTH_RADIUS_KM = 6371;

/**
 * Stop names were seeded by hand on the admin side, so the same physical stop
 * appears under slightly different strings on different routes. Match on a
 * normalised key and fold the known aliases together.
 */
const STOP_ALIASES: Record<string, string> = {
  'main gate': 'shuttle stand',
  'etf 750 / postgraduate school': 'aeb lab / postgraduate school / etf 750',
  'ictac / aeb lab': 'aeb lab / postgraduate school / etf 750',
  'intercontinental hall / quadrangle': 'quadrangle / intercontinental hall',
  'blue house (faculty of science annex 2)': 'faculty of science annex 1',
  'sub / sub gate': 'zenith hostel',
};

export function normaliseStopName(name: string): string {
  const key = (name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
  return STOP_ALIASES[key] ?? key;
}

export function findStopIndex(stops: RouteStop[], name: string): number {
  if (!name) return -1;
  const key = normaliseStopName(name);
  return stops.findIndex((stop) => normaliseStopName(stop.name) === key);
}

function isPinned(stop: RouteStop): stop is RouteStop & { lat: number; lng: number } {
  return typeof stop.lat === 'number' && typeof stop.lng === 'number';
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Straight-line distance — only used for nearest-stop lookup, not for ETA. */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Index of the pinned stop nearest the shuttle, or null if none are pinned. */
export function findNearestStopIndex(
  stops: RouteStop[],
  shuttleLat: number,
  shuttleLng: number
): number | null {
  let nearestIndex: number | null = null;
  let nearestDistance = Infinity;

  stops.forEach((stop, index) => {
    if (!isPinned(stop)) return;
    const distance = haversineKm(shuttleLat, shuttleLng, stop.lat, stop.lng);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });

  return nearestIndex;
}

function isActiveShuttle(shuttle: ShuttleRecord): boolean {
  return (
    shuttle.tripStatus === 'in_progress' &&
    shuttle.status !== 'inactive' &&
    shuttle.status !== 'maintenance'
  );
}

/**
 * Finds shuttles that can take the student from `originStopName` to
 * `destinationStopName`.
 *
 * The matcher is deliberately forgiving:
 *  - stop names are trimmed/case-folded and known aliases fold together;
 *  - a shuttle that has already passed the origin is kept and given a
 *    "next loop" ETA instead of disappearing from results;
 *  - the reverse direction is also matched (ETA goes around the loop), which
 *    prevents the common "nothing found" case caused by picking stops that
 *    appear in reverse order on the only active route.
 */
export function findMatches(
  routes: RouteRecord[],
  shuttles: ShuttleRecord[],
  originStopName: string,
  destinationStopName: string,
  avgMinutesPerStop: number
): MatchCandidate[] {
  const candidates: MatchCandidate[] = [];

  for (const route of routes) {
    const originIndex = findStopIndex(route.stops, originStopName);
    const destinationIndex = findStopIndex(route.stops, destinationStopName);
    if (originIndex < 0 || destinationIndex < 0 || originIndex === destinationIndex) continue;

    const stopCount = route.stops.length;
    const activeShuttles = shuttles.filter(
      (shuttle) => isActiveShuttle(shuttle) && shuttle.assignedRouteId === route.id
    );

    for (const shuttle of activeShuttles) {
      let nearestIndex: number | null = null;
      if (shuttle.currentLocation) {
        nearestIndex = findNearestStopIndex(
          route.stops,
          shuttle.currentLocation.lat,
          shuttle.currentLocation.lng
        );
      }

      // If no stop is pinned (or no live fix yet), assume the start of the run.
      const referenceIndex = nearestIndex ?? 0;
      const toOrigin =
        referenceIndex <= originIndex
          ? originIndex - referenceIndex
          : stopCount - referenceIndex + originIndex;
      // Walking forward from origin wraps around the loop to the destination,
      // which handles both outbound and inbound stop pairs.
      const originToDestination = (destinationIndex - originIndex + stopCount) % stopCount;
      const stopsRemaining = toOrigin + originToDestination;

      candidates.push({
        shuttleId: shuttle.id,
        routeId: route.id,
        routeName: route.name,
        plateNumber: shuttle.plateNumber,
        estimatedMinutes: Math.max(stopsRemaining, 0) * avgMinutesPerStop,
        availableSeats: shuttle.availableSeats,
        capacity: shuttle.capacity,
        nearestStopName: nearestIndex !== null ? route.stops[nearestIndex].name : null,
        destinationName: route.stops[destinationIndex].name,
        isNextLoop: referenceIndex > originIndex || destinationIndex < originIndex,
      });
    }
  }

  return candidates.sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
}

/** Human-readable counts used by the Results empty state — makes "why no
 * shuttle?" answerable without digging through Firebase. */
export function getMatchDiagnostics(
  routes: RouteRecord[],
  shuttles: ShuttleRecord[],
  originStopName: string,
  destinationStopName: string
): MatchDiagnostics {
  const activeShuttles = shuttles.filter(isActiveShuttle);
  const routesWithOrigin = routes.filter((route) => findStopIndex(route.stops, originStopName) >= 0);
  const routesWithBothStops = routes.filter(
    (route) =>
      findStopIndex(route.stops, originStopName) >= 0 &&
      findStopIndex(route.stops, destinationStopName) >= 0
  );

  let hint: string;
  if (routes.length === 0) {
    hint = 'No routes have been loaded. Ask an admin to load the AAUA routes.';
  } else if (activeShuttles.length === 0) {
    hint = 'No driver has started a trip yet. Active shuttles appear here as soon as a driver taps Start trip.';
  } else if (routesWithOrigin.length === 0) {
    hint = `"${originStopName}" is not on any loaded route. Pick a stop from the From list again.`;
  } else if (routesWithBothStops.length === 0) {
    hint = `No single route contains both "${originStopName}" and "${destinationStopName}". Try another pair, or ask an admin to link these stops on one route.`;
  } else {
    hint = `No active shuttle is assigned to a route containing both stops. Active shuttles: ${
      activeShuttles.map((s) => s.plateNumber).join(', ') || 'none'
    }.`;
  }

  return {
    routeCount: routes.length,
    shuttleCount: shuttles.length,
    activeShuttles: activeShuttles.map((s) => ({ plateNumber: s.plateNumber, routeId: s.assignedRouteId })),
    routesWithOrigin: routesWithOrigin.map((r) => r.name),
    routesWithBothStops: routesWithBothStops.map((r) => r.name),
    hint,
  };
}

/** Unique stop names across every route, alphabetically, with aliases folded. */
export function getAllStopNames(routes: RouteRecord[]): string[] {
  const names = new Map<string, string>();
  routes.forEach((route) =>
    route.stops.forEach((stop) => {
      const key = normaliseStopName(stop.name);
      if (!names.has(key)) names.set(key, stop.name);
    })
  );
  return Array.from(names.values()).sort((a, b) => a.localeCompare(b));
}
