import { list, type Detail, type Log, type News, type Site, type Stage } from './data';
import { useResource } from './useResource';

const decodeLogs = async (r: Response) => list<Log>(await r.json());
const decodeNews = async (r: Response) =>
  list<News>(await r.json()).sort((a, b) => b.updateTime.localeCompare(a.updateTime));
const decodeStages = async (r: Response) => list<Stage>(await r.json());

export function usePrepLogs(area: Site) {
  return useResource(`/api/PrepLog/${area.prepSiteId}`, decodeLogs);
}

export function useAreaData(area: Site) {
  const logs = usePrepLogs(area);
  const news = useResource(`/api/PrepNews/${area.prepSiteId}`, decodeNews);
  const catalogue = useResource('/api/PrepStages', decodeStages);
  return { logs, news, catalogue };
}

const decode = async (r: Response): Promise<Detail> => {
  const item = await r.json();
  if (!Number.isInteger(item?.id) || typeof item.strekning !== 'string') throw new Error('Ugyldig løype.');
  return item;
};
export function useStageDetail(stage: string) {
  return useResource(/^[1-9]\d*$/.test(stage) ? `/api/PrepStages/${stage}` : undefined, decode);
}
