import { createContext, useContext, type PropsWithChildren } from 'react';
import { list, sitesPath, type Site } from './data';
import { useResource } from './useResource';

const decode = async (r: Response) => list<Site>(await r.json());
const useSites = () => useResource(sitesPath, decode);
const Channel = createContext<ReturnType<typeof useSites> | null>(null);
export function ChannelProvider({ children }: PropsWithChildren) {
  const sites = useSites();
  return <Channel.Provider value={sites}>{children}</Channel.Provider>;
}
export function useChannel() {
  const channel = useContext(Channel);
  if (!channel) throw new Error('ChannelProvider mangler.');
  return channel;
}
