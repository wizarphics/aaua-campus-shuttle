'use client';

import { MapDiagnostics } from '../../../components/MapDiagnostics';

export default function MapTestPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-medium text-textPrimary">Map test</h1>
        <p className="mt-1 text-sm text-textSecondary">
          Diagnostic view for the Google Maps key shared by the student and driver apps.
        </p>
      </div>
      <MapDiagnostics />
    </div>
  );
}
