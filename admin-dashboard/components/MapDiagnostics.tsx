'use client';

import { useEffect, useRef, useState } from 'react';

const MAPS_KEY = 'AIzaSyBURA5RxjaUWVm5sLrmUubZzTv9vwmUsNg';
const CAMPUS = { lat: 7.4752416, lng: 5.7359852 };
const TEST_SHUTTLE = { lat: 7.4749437, lng: 5.7401688 };

type Status = 'loading' | 'ready' | 'auth' | 'error' | 'timeout';

declare global {
  interface Window {
    __adminMapInit?: () => void;
    gm_authfailure?: () => void;
  }
}

const STATUS_LABEL: Record<Status, string> = {
  loading: 'Loading…',
  ready: 'Map ready',
  auth: 'Key rejected',
  error: 'Failed to load',
  timeout: 'Timed out',
};

const STATUS_COLOR: Record<Status, string> = {
  loading: 'bg-surface text-textSecondary',
  ready: 'bg-success/15 text-success',
  auth: 'bg-danger/15 text-danger',
  error: 'bg-danger/15 text-danger',
  timeout: 'bg-danger/15 text-danger',
};

export function MapDiagnostics() {
  const containerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<Status>('loading');
  const [status, setStatus] = useState<Status>('loading');
  const [detail, setDetail] = useState('Requesting the Google Maps JavaScript API…');
  const [host, setHost] = useState('');

  useEffect(() => {
    setHost(window.location.host);
    const container = containerRef.current;
    if (!container) return;

    const update = (next: Status, message: string) => {
      statusRef.current = next;
      setStatus(next);
      setDetail(message);
    };

    window.gm_authfailure = () =>
      update(
        'auth',
        'Google rejected the key (gm_authfailure). Usually: HTTP referrer restriction, wrong API, or the key is disabled.'
      );

    window.__adminMapInit = () => {
      const maps = (window as unknown as { google?: { maps?: any } }).google?.maps;
      if (!maps) {
        update('error', 'Callback fired but google.maps was not available.');
        return;
      }
      try {
        const map = new maps.Map(container, {
          center: CAMPUS,
          zoom: 15,
          mapTypeId: 'roadmap',
          gestureHandling: 'cooperative',
        });
        new maps.Marker({ position: CAMPUS, map, title: 'Campus centre' });
        new maps.Marker({ position: TEST_SHUTTLE, map, title: 'TEST-001-AA' });
        new maps.Polyline({
          path: [CAMPUS, TEST_SHUTTLE],
          geodesic: true,
          strokeColor: '#2563eb',
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map,
        });
        update('ready', 'Map object created. If tiles are visible, this key works in a browser.');
      } catch (error) {
        update('error', error instanceof Error ? error.message : String(error));
      }
    };

    if (document.getElementById('admin-map-diagnostics-script')) {
      if ((window as unknown as { google?: { maps?: any } }).google?.maps) {
        window.__adminMapInit?.();
      }
      return;
    }

    const script = document.createElement('script');
    script.id = 'admin-map-diagnostics-script';
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${MAPS_KEY}&v=weekly&callback=__adminMapInit`;
    script.onerror = () =>
      update('error', 'Could not download the Maps JS script (network, ad-blocker, or CSP).');
    document.head.appendChild(script);

    const timer = window.setTimeout(() => {
      const overlay = container.innerText.replace(/\s+/g, ' ').trim();
      if (statusRef.current === 'ready' || statusRef.current === 'auth') return;
      update(
        'timeout',
        overlay
          ? `Google rendered an error over the map: ${overlay}`
          : 'No map after 10s. Check that Maps JavaScript API is enabled and the key allows this host.'
      );
    }, 10000);

    return () => window.clearTimeout(timer);
  }, []);

  const maskedKey = `${MAPS_KEY.slice(0, 8)}…${MAPS_KEY.slice(-4)}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLOR[status]}`}>
          {STATUS_LABEL[status]}
        </span>
        <span className="rounded-full bg-surface px-3 py-1 text-xs text-textSecondary">
          key {maskedKey}
        </span>
        <span className="rounded-full bg-surface px-3 py-1 text-xs text-textSecondary">
          host {host || '…'}
        </span>
      </div>

      <p className="text-sm text-textSecondary">{detail}</p>

      <div
        ref={containerRef}
        className="h-[520px] w-full overflow-hidden rounded-xl border border-border bg-surface"
      />

      <div className="rounded-lg border border-border bg-surfaceCard p-4 text-xs leading-relaxed text-textSecondary">
        <p className="mb-2 font-medium text-textPrimary">How to read this</p>
        <ul className="list-disc space-y-1 pl-4">
          <li>
            <strong className="text-textPrimary">Map tiles appear</strong> — the key works in a
            browser. Android still needs <em>Maps SDK for Android</em> enabled and the release
            SHA-1 fingerprints allowed.
          </li>
          <li>
            <strong className="text-textPrimary">RefererNotAllowedMapError</strong> — the key has
            HTTP referrer restrictions; add this dashboard domain (and localhost for local testing).
          </li>
          <li>
            <strong className="text-textPrimary">ApiNotActivatedMapError</strong> — enable{' '}
            <em>Maps JavaScript API</em> on the key&apos;s Cloud project.
          </li>
          <li>
            <strong className="text-textPrimary">RequestDeniedMapError / billing text</strong> —
            billing is not attached to that Cloud project.
          </li>
        </ul>
        <p className="mt-3">
          Open this same page on your iPhone in Safari — that tests the key on iOS without any app
          store or developer account.
        </p>
      </div>
    </div>
  );
}
