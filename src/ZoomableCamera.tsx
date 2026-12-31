import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { moveImage, original, type Size, type Zoom } from './cameraZoom';
import { colors } from './theme';
import { Action } from './ui';

type Props = {
  active: boolean;
  url: string;
  name: string;
  frame: Size;
  onLock: (locked: boolean) => void;
};

export function ZoomableCamera({ active, url, name, frame, onLock }: Props) {
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(original);
  const image = useRef<Size>(frame);
  const start = useRef<{ fingers: Zoom; zoom: Zoom } | null>(null);
  const enlarged = zoom.scale > 1;

  useEffect(() => {
    if (!active) setZoom(original);
  }, [active]);

  function fingers({ nativeEvent: { touches } }: GestureResponderEvent) {
    const [a, b = a] = touches;
    return {
      x: (a.locationX + b.locationX - frame.width) / 2,
      y: (a.locationY + b.locationY - frame.height) / 2,
      scale: Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)),
    };
  }

  function begin(event: GestureResponderEvent) {
    start.current = { fingers: fingers(event), zoom };
    onLock(true);
  }

  function finish() {
    start.current = null;
    onLock(enlarged);
  }

  if (error) return <Action label="Bildet kunne ikke lastes. Prøv igjen" onPress={() => setError(false)} />;
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <View
        style={{ flex: 1, ...(Platform.OS === 'web' && { touchAction: enlarged ? 'none' : 'pan-x' }) }}
        onStartShouldSetResponder={(event) => enlarged || event.nativeEvent.touches.length >= 2}
        onResponderStart={begin}
        onResponderMove={(event) => {
          const gesture = start.current;
          if (gesture && event.nativeEvent.touches.length) {
            setZoom(moveImage(frame, image.current, gesture.zoom, gesture.fingers, fingers(event)));
          }
        }}
        onResponderEnd={(event) => {
          if (event.nativeEvent.touches.length) begin(event);
        }}
        onResponderTerminationRequest={() => false}
        onResponderRelease={finish}
        onResponderTerminate={finish}
      >
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image
            accessibilityLabel={'Webkamera ved ' + name}
            source={{ uri: url }}
            resizeMode="contain"
            onLoad={({ nativeEvent }) => {
              if (Platform.OS === 'web') {
                // Web can dispatch onLoad after decoding, when the event target is gone.
                Image.getSize(url, (width, height) => {
                  image.current = { width, height };
                });
              } else {
                image.current = nativeEvent.source;
              }
            }}
            onError={() => {
              setError(true);
              setZoom(original);
              onLock(false);
            }}
            style={[StyleSheet.absoluteFill, {
              transform: [{ translateX: zoom.x }, { translateY: zoom.y }, { scale: zoom.scale }],
            }]}
          />
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={enlarged ? 'Vis hele bildet' : 'Zoom inn'}
        onPress={() => {
          setZoom(enlarged ? original : { ...original, scale: 2 });
          onLock(!enlarged);
        }}
        style={{
          position: 'absolute', right: 4, top: 4, width: 44, height: 44, borderRadius: 22,
          alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary,
        }}
      >
        <Ionicons name={enlarged ? 'contract-outline' : 'expand-outline'} size={24} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}
