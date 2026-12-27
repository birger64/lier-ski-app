import { useEffect, useRef } from 'react';
import { Map as WebMap, NavigationControl, AttributionControl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { createMapStyle } from './mapStyle';
import type { TrailMapProps } from './TrailMap';

export default function TrailMap({ trail, basemap, fitRequest, onMapError }: TrailMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<WebMap | null>(null);
  useEffect(() => {
    if (!container.current) return;
    const instance = new WebMap({ container: container.current, style: createMapStyle(trail, basemap), bounds: trail.bounds, fitBoundsOptions: { padding: 44 }, maxZoom: 18, pitchWithRotate: false, attributionControl: false });
    map.current = instance;
    instance.addControl(new NavigationControl({ visualizePitch: false }), 'top-right');
    instance.addControl(new AttributionControl({ compact: false }), 'bottom-right');
    instance.on('error', () => onMapError('Noen kartfliser kunne ikke lastes. Sjekk nettforbindelsen.'));
    instance.on('idle', () => { if (instance.areTilesLoaded()) onMapError(null); });
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(container.current);
    return () => { observer.disconnect(); instance.remove(); map.current = null; };
    // Keep the viewport when switching basemaps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trail, onMapError]);
  useEffect(() => { map.current?.setStyle(createMapStyle(trail, basemap)); }, [trail, basemap]);
  useEffect(() => { map.current?.fitBounds(trail.bounds, { padding: 44, duration: 400 }); }, [trail, fitRequest]);
  return <div ref={container} aria-label={`Interaktivt løypekart for ${trail.name}`} style={{ width: '100%', height: '100%', minHeight: 260 }} />;
}
