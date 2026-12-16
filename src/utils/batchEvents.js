/**
 * Regroupe des événements rapprochés : onBatch reçoit la liste complète une fois
 * que plus rien n'arrive pendant `delay` ms (une synchro insère des dizaines de passages).
 */
export function batchEvents(onBatch, delay = 1500) {
  let items = [];
  let timer = null;
  return {
    push(item) {
      items.push(item);
      clearTimeout(timer);
      timer = setTimeout(() => {
        const batch = items;
        items = [];
        onBatch(batch);
      }, delay);
    },
    cancel() {
      clearTimeout(timer);
      items = [];
    },
  };
}
