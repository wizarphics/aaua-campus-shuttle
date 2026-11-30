import React, { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

const MAPS_KEY = 'AIzaSyBURA5RxjaUWVm5sLrmUubZzTv9vwmUsNg';

type LatLng = { latitude: number; longitude: number };
type Region = LatLng & { latitudeDelta: number; longitudeDelta: number };

type MapPayload = {
  center: Region;
  polylines: Array<{
    coordinates: LatLng[];
    strokeColor?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
    dashed?: boolean;
  }>;
  markers: Array<{
    coordinate: LatLng;
    title?: string;
    description?: string;
    pinColor?: string;
  }>;
};

type Props = {
  region?: Region;
  initialRegion?: Region;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

const FALLBACK_REGION: Region = {
  latitude: 7.4696,
  longitude: 5.7362,
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
};

/**
 * Google Maps JavaScript API hosted inside a WebView.
 *
 * This deliberately avoids the native Maps SDK: the JS API is also supported
 * in Chrome WebView / WKWebView, so the same key that works in a browser works
 * here without Play Services, SHA-1 fingerprints, or an SDK enablement step.
 * The screens keep passing react-native-maps style Marker/Polyline children;
 * we read their props and hand them to the web map.
 */
function buildPayload(region: Region | undefined, children: React.ReactNode): MapPayload {
  const polylines: MapPayload['polylines'] = [];
  const markers: MapPayload['markers'] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as Record<string, unknown>;

    if (Array.isArray(props.coordinates)) {
      polylines.push({
        coordinates: props.coordinates as LatLng[],
        strokeColor: props.strokeColor as string | undefined,
        strokeWidth: props.strokeWidth as number | undefined,
        strokeOpacity: props.strokeOpacity as number | undefined,
        dashed: Array.isArray(props.lineDashPattern) && props.lineDashPattern.length > 0,
      });
      return;
    }

    if (props.coordinate && typeof props.coordinate === 'object') {
      markers.push({
        coordinate: props.coordinate as LatLng,
        title: props.title as string | undefined,
        description: props.description as string | undefined,
        pinColor: props.pinColor as string | undefined,
      });
    }
  });

  return { center: region ?? FALLBACK_REGION, polylines, markers };
}

function buildHtml(initial: MapPayload): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body, #map { margin: 0; padding: 0; height: 100%; width: 100%; }
  #err {
    display: none; position: absolute; left: 12px; right: 12px; top: 12px; z-index: 10;
    background: #fff; color: #A32D2D; border: 1px solid #E2E0D5; border-radius: 8px;
    padding: 10px 12px; font: 12px/1.4 sans-serif;
  }
</style>
</head>
<body>
<div id="map"></div>
<div id="err"></div>
<script>
var campusMap = null;
var overlays = [];
var didFit = false;

function showError(message) {
  var box = document.getElementById('err');
  box.style.display = 'block';
  box.textContent = message;
}
window.gm_authfailure = function () {
  showError('Google Maps rejected the API key. Check key restrictions and that Maps JavaScript API is enabled.');
};
function zoomFor(delta) {
  if (!delta || !isFinite(delta)) return 15;
  return Math.max(11, Math.min(18, Math.round(Math.log2(720 / delta))));
}
function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function pinIcon(color) {
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">' +
    '<path fill="' + color + '" d="M14 0C6.3 0 0 6.3 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.3 21.7 0 14 0z"/>' +
    '<circle cx="14" cy="14" r="5" fill="#fff"/></svg>';
  return {
    url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    scaledSize: new google.maps.Size(28, 36),
    anchor: new google.maps.Point(14, 34)
  };
}

window.setMapData = function (data) {
  if (!campusMap || !data) return;
  overlays.forEach(function (item) { item.setMap(null); });
  overlays = [];

  var bounds = new google.maps.LatLngBounds();

  (data.polylines || []).forEach(function (line) {
    var path = (line.coordinates || []).map(function (c) { return { lat: c.latitude, lng: c.longitude }; });
    if (path.length < 2) return;
    path.forEach(function (point) { bounds.extend(point); });
    var options = {
      path: path,
      map: campusMap,
      strokeColor: line.strokeColor || '#0B3D2E',
      strokeOpacity: line.strokeOpacity == null ? 1 : line.strokeOpacity,
      strokeWeight: line.strokeWidth || 4
    };
    if (line.dashed) {
      options.icons = [{
        icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeScale: 4 },
        offset: '0',
        repeat: '14px'
      }];
      options.strokeOpacity = 0;
    }
    overlays.push(new google.maps.Polyline(options));
  });

  (data.markers || []).forEach(function (pin) {
    if (!pin.coordinate) return;
    var position = { lat: pin.coordinate.latitude, lng: pin.coordinate.longitude };
    bounds.extend(position);
    var marker = new google.maps.Marker({
      position: position,
      map: campusMap,
      title: pin.title || '',
      icon: pinIcon(pin.pinColor || '#0B3D2E')
    });
    if (pin.title || pin.description) {
      var info = new google.maps.InfoWindow({
        content: '<strong>' + escapeHtml(pin.title) + '</strong>' +
          (pin.description ? '<br/>' + escapeHtml(pin.description) : '')
      });
      marker.addListener('click', function () { info.open(campusMap, marker); });
    }
    overlays.push(marker);
  });

  if (!bounds.isEmpty() && !didFit) {
    campusMap.fitBounds(bounds, 48);
    didFit = true;
  }
  if (data.center) {
    campusMap.setCenter({ lat: data.center.latitude, lng: data.center.longitude });
  }
};

window.__initCampusMap = function () {
  if (!window.google || !window.google.maps) {
    showError('Google Maps script did not load.');
    return;
  }
  var initial = ${JSON.stringify(initial)};
  campusMap = new google.maps.Map(document.getElementById('map'), {
    center: { lat: initial.center.latitude, lng: initial.center.longitude },
    zoom: zoomFor(initial.center.latitudeDelta),
    mapTypeId: 'roadmap',
    gestureHandling: 'greedy',
    clickableIcons: false
  });
  window.setMapData(initial);
};

window.addEventListener('error', function (event) {
  showError(event.message || 'Map script error');
});
</script>
<script async defer src="https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&v=weekly&callback=__initCampusMap"></script>
</body>
</html>`;
}

export default function LiveMap({ region, initialRegion, style, children }: Props) {
  const webRef = useRef<WebView<{}>>(null);
  const payload = useMemo(() => buildPayload(region ?? initialRegion, children), [region, initialRegion, children]);
  const html = useMemo(() => buildHtml(payload), []); // initial payload only; updates are injected

  useEffect(() => {
    const script = 'window.setMapData && window.setMapData(' + JSON.stringify(payload) + '); true;';
    webRef.current?.injectJavaScript(script);
  }, [payload]);

  return (
    <WebView<{}>
      ref={webRef}
      style={[styles.map, style]}
      source={{ html, baseUrl: 'https://admin-dashboard-phi-seven-74.vercel.app/' }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      geolocationEnabled
      androidLayerType="hardware"
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, backgroundColor: '#FAFAF8' },
});
