export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface MapRegion extends LatLng {
  latitudeDelta: number;
  longitudeDelta: number;
}

// Matches the AAUA campus framing used by campus-voice-app. Only applied as a
// map boundary when every visible point falls inside it.
export const AAUA_CAMPUS_BOUNDS = {
  north: 7.4852,
  south: 7.4741,
  east: 5.76,
  west: 5.738,
} as const;

// Central roundabout from campus-voice's AAUA data. The previous driver value
// sat south of the campus bounds, which made the fallback camera zoom out over
// empty farmland instead of the shuttle route.
export const CAMPUS_CENTER: LatLng = { latitude: 7.479234, longitude: 5.748411 };

export const FALLBACK_REGION: MapRegion = {
  ...CAMPUS_CENTER,
  latitudeDelta: 0.008,
  longitudeDelta: 0.008,
};

/** Region that frames every supplied point (shuttle + route endpoints). */
export function regionForPoints(points: Array<LatLng | null | undefined>): MapRegion {
  const valid = points.filter(
    (point): point is LatLng =>
      Boolean(point) && Number.isFinite(point!.latitude) && Number.isFinite(point!.longitude)
  );
  if (valid.length === 0) return FALLBACK_REGION;

  const latitudes = valid.map((point) => point.latitude);
  const longitudes = valid.map((point) => point.longitude);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.8, 0.006),
    longitudeDelta: Math.max((maxLng - minLng) * 1.8, 0.006),
  };
}
