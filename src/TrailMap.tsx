import { useEffect, useMemo, useRef } from 'react';
import { Camera, Map, type CameraRef } from '@maplibre/maplibre-react-native';
import { createMapStyle, type Basemap } from './mapStyle';
import type { Trail } from './trail';

export type TrailMapProps = { trail: Trail; basemap: Basemap; fitRequest: number; onMapError: (message: string | null) => void };

export default function TrailMap({ trail, basemap, fitRequest, onMapError }: TrailMapProps) {
  const camera = useRef<CameraRef>(null);
  const style = useMemo(() => createMapStyle(trail, basemap), [trail, basemap]);
  useEffect(() => {
    camera.current?.fitBounds(trail.bounds, { padding: { top: 44, bottom: 44, left: 32, right: 32 }, duration: 400 });
  }, [trail, fitRequest]);
  return (
    <Map mapStyle={style} style={{ flex: 1 }} touchPitch={false}
      onDidFinishLoadingMap={() => onMapError(null)}
      onDidFailLoadingMap={() => onMapError('Bakgrunnskartet kunne ikke lastes. Sjekk nettforbindelsen.')}>
      <Camera ref={camera} initialViewState={{ bounds: trail.bounds, padding: { top: 44, bottom: 44, left: 32, right: 32 } }} maxZoom={18} />
    </Map>
  );
}
