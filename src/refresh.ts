export const refreshInterval = 10 * 60 * 1000;

export function createRefresh(load: () => Promise<boolean>, now = Date.now) {
  let lastSuccess: number | undefined;
  let pending: Promise<void> | undefined;

  function refresh() {
    if (!pending) {
      pending = load()
        .then((success) => {
          if (success) lastSuccess = now();
        })
        .finally(() => {
          pending = undefined;
        });
    }
    return pending;
  }

  function onActive() {
    if (lastSuccess === undefined || now() - lastSuccess >= refreshInterval) return refresh();
  }
  return { refresh, onActive };
}
