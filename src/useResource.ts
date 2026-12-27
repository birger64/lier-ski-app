import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { appConfig } from './config';

type Snapshot<T> = { value: T; time: string };
type Result<T> = { path: string; snapshot?: Snapshot<T>; cached?: boolean; failed?: boolean };
export function useResource<T>(path: string | undefined, decode: (response: Response) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Result<T>>();
  useEffect(() => {
    if (!path) return;
    const key = 'lier-v1:' + path;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 12000);
    async function load(requestPath: string) {
      let allowCache = true;
      try {
        const response = await fetch(
          (Platform.OS === 'web' ? '/preppa' : appConfig.apiOrigin) + requestPath,
          { signal: controller.signal },
        );
        if (!response.ok) {
          if (response.status === 404 || response.status === 403) {
            allowCache = false;
            await AsyncStorage.removeItem(key);
          }
          throw new Error('Kunne ikke hente data.');
        }
        const snapshot = { value: await decode(response), time: new Date().toISOString() };
        if (!active) return;
        setState({ path: requestPath, snapshot });
        await AsyncStorage.setItem(key, JSON.stringify(snapshot)).catch(() => undefined);
      } catch {
        if (!active) return;
        let snapshot: Snapshot<T> | undefined;
        if (allowCache) {
          try {
            const saved = await AsyncStorage.getItem(key);
            if (saved) snapshot = JSON.parse(saved);
          } catch {
            /* Storage can be unavailable. */
          }
        }
        if (active) setState({ path: requestPath, snapshot, cached: !!snapshot, failed: !snapshot });
      } finally {
        clearTimeout(timer);
      }
    }
    void load(path);
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [path, attempt, decode]);
  const current = state?.path === path ? state : undefined;
  return {
    data: current?.snapshot?.value,
    time: current?.snapshot?.time,
    cached: current?.cached,
    failed: current?.failed,
    retry: () => {
      setState(undefined);
      setAttempt((n) => n + 1);
    },
  };
}
