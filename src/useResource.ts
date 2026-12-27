import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { appConfig } from './config';
import { createRefresh } from './refresh';

export type Refresh = () => Promise<void>;
export const PageRefresh = createContext<Set<Refresh> | null>(null);

type Snapshot<T> = { value: T; time: string };
type Result<T> = { path: string; snapshot?: Snapshot<T>; cached?: boolean; failed?: boolean };
export function useResource<T>(path: string | undefined, decode: (response: Response) => Promise<T>) {
  const page = useContext(PageRefresh);
  const loader = useRef<Refresh | null>(null);
  const retry = useCallback(() => loader.current?.() ?? Promise.resolve(), []);
  const [state, setState] = useState<Result<T>>();
  useEffect(() => {
    if (!path) return;
    const key = 'lier-v1:' + path;
    let controller: AbortController;
    let active = true;
    async function load(requestPath: string) {
      controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      let allowCache = true;
      try {
        const response = await fetch(
          (Platform.OS === 'web' ? '/preppa' : appConfig.apiOrigin) + requestPath,
          { signal: controller.signal },
        );
        if (!active) return false;
        if (!response.ok) {
          if (response.status === 404 || response.status === 403) {
            allowCache = false;
            await AsyncStorage.removeItem(key);
          }
          throw new Error('Kunne ikke hente data.');
        }
        const snapshot = { value: await decode(response), time: new Date().toISOString() };
        if (!active) return false;
        setState({ path: requestPath, snapshot });
        await AsyncStorage.setItem(key, JSON.stringify(snapshot)).catch(() => undefined);
        return true;
      } catch {
        if (!active) return false;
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
        return false;
      } finally {
        clearTimeout(timer);
      }
    }
    const { refresh, onActive } = createRefresh(() => load(path));
    loader.current = refresh;
    page?.add(retry);
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void onActive();
    });
    return () => {
      active = false;
      subscription.remove();
      page?.delete(retry);
      loader.current = null;
      controller.abort();
    };
  }, [path, decode, page, retry]);
  const current = state?.path === path ? state : undefined;
  return {
    data: current?.snapshot?.value,
    time: current?.snapshot?.time,
    cached: current?.cached,
    failed: current?.failed,
    retry,
  };
}
