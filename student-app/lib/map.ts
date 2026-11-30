export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface MapRegion extends LatLng {
  latitudeDelta: number;
  longitudeDelta: number;
}

export const CAMPUS_CENTER: LatLng = { latitude: 7.4696, longitude: 5.7362 };

export const FALLBACK_REGION: MapRegion = {
  ...CAMPUS_CENTER,
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
};

/** Region that frames every supplied point (shuttle + destination + origin). */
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
