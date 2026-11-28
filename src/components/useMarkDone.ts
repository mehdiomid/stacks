import { useApp } from '../app-context';
import { setDone, updateItem } from '../store';
import type { Item } from '../types';

/** Marks an item done or not done right away, with Undo in the message to put it back exactly. */
export function useMarkDone() {
  const { toast } = useApp();
  return (item: Item, done: boolean) => {
    const before = { doneAt: item.doneAt, snoozedUntil: item.snoozedUntil };
    void setDone(item.id, done).then(() =>
      toast(done ? 'Marked done. A new star is lit.' : 'Marked not done', { label: 'Undo', run: () => void updateItem(item.id, before) }),
    );
  };
}
