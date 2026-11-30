import type { LatLng } from './map';

const ROUTES_ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';
const FIELD_MASK = 'routes.polyline.encodedPolyline';

const cache = new Map<string, LatLng[]>();
const inFlight = new Map<string, Promise<LatLng[] | null>>();

/** Decode Google's encoded polyline format into latitude/longitude points. */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  let latitude = 0;
  let longitude = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte: number;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    latitude += result & 1 ? ~(result >> 1) : result >> 1;

    result = 0;
    shift = 0;

    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);

    longitude += result & 1 ? ~(result >> 1) : result >> 1;

    points.push({ latitude: latitude / 1e5, longitude: longitude / 1e5 });
  }

  return points;
}

function signature(points: LatLng[]): string {
  return points.map((point) => `${point.latitude.toFixed(6)},${point.longitude.toFixed(6)}`).join('|');
}

async function requestRoadPath(points: LatLng[]): Promise<LatLng[] | null> {
  const apiKey = process.env.EXPO_PUBLIC_GOOGLE_ROUTES_API_KEY?.trim();
  if (!apiKey || points.length < 2) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const origin = points[0];
    const destination = points[points.length - 1];
    const intermediates = points.slice(1, -1).map((point) => ({
      location: { latLng: { latitude: point.latitude, longitude: point.longitude } },
    }));

    const response = await fetch(ROUTES_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': FIELD_MASK,
      },
      body: JSON.stringify({
        origin: {
          location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } },
        },
        destination: {
          location: {
            latLng: { latitude: destination.latitude, longitude: destination.longitude },
          },
        },
        ...(intermediates.length > 0 ? { intermediates } : {}),
        travelMode: 'DRIVE',
        computeAlternativeRoutes: false,
        languageCode: 'en-US',
        units: 'METRIC',
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      routes?: Array<{ polyline?: { encodedPolyline?: string } }>;
    };
    const encoded = payload.routes?.[0]?.polyline?.encodedPolyline;
    if (!encoded) return null;

    const decoded = decodePolyline(encoded);
    return decoded.length >= 2 ? decoded : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Road-following path for a sequence of stops. Returns null on failure so the
 * caller can keep the straight-line fallback. Requests are cached and deduped
 * so seat-count re-renders never refetch the route.
 */
export function getRoadPath(points: LatLng[]): Promise<LatLng[] | null> {
  if (points.length < 2) return Promise.resolve(null);

  const key = signature(points);
  const cached = cache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const request = requestRoadPath(points).then((path) => {
    if (path) {
      if (cache.size >= 20) cache.delete(cache.keys().next().value as string);
      cache.set(key, path);
    }
    return path;
  }).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, request);
  return request;
}
