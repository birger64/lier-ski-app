import { createContext, useContext, type PropsWithChildren } from 'react';
import { list, sitesPath, withDebugArea, type Site } from './data';
import { useResource } from './useResource';

const decode = async (r: Response) => list<Site>(await r.json());
const useSites = () => useResource(sitesPath, decode);
const Channel = createContext<ReturnType<typeof useSites> | null>(null);
export function ChannelProvider({ children }: PropsWithChildren) {
  const sites = useSites();
  const value = __DEV__ && sites.data ? { ...sites, data: withDebugArea(sites.data) } : sites;
  return <Channel.Provider value={value}>{children}</Channel.Provider>;
}
export function useChannel() {
  const channel = useContext(Channel);
  if (!channel) throw new Error('ChannelProvider mangler.');
  return channel;
}
