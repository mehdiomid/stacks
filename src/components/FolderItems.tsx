import { useRef, useState } from 'react';
import { useApp } from '../app-context';
import { reorderItems, setTopicHideDone, setTopicSort } from '../store';
import type { Item, Topic, TopicSort } from '../types';
import { ItemRow } from './ItemRow';
import type { FolderOption } from './TopicCard';

const SORTS: Record<TopicSort, (a: Item, b: Item) => number> = {
  // Items never dragged have no position yet: they follow in the order they were added, so new ones go last.
  mine: (a, b) => (a.order ?? a.addedAt) - (b.order ?? b.addedAt) || a.addedAt - b.addedAt,
  oldest: (a, b) => a.addedAt - b.addedAt,
  newest: (a, b) => b.addedAt - a.addedAt,
  title: (a, b) => a.title.localeCompare(b.title),
};

/** A folder's own items, done ones included: the Order and Hide done controls, and reordering by drag. */
interface Props {
  topic: Topic;
  /** 1 for an area, 2 and 3 for subfolders. */
  depth: number;
  items: Item[];
  folders: FolderOption[];
  hasSubfolders: boolean;
}

export function FolderItems({ topic, depth, items, folders, hasSubfolders }: Props) {
  const { toast } = useApp();
  const rows = useRef(new Map<string, HTMLDivElement>());
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);

  const sorted = [...items].sort(SORTS[topic.sort]);
  const doneCount = items.filter((i) => i.doneAt).length;
  const visible = topic.hideDone ? sorted.filter((i) => !i.doneAt) : sorted;
  const byId = new Map(items.map((i) => [i.id, i]));
  const shown = drag ? drag.order.map((id) => byId.get(id)).filter((i): i is Item => !!i) : visible;

  /** Saves the new order of the visible items as "My order"; hidden done items keep their places among them. */
  async function save(order: string[]) {
    const queue = [...order];
    const inOrder = new Set(order);
    await reorderItems(sorted.map((i) => (inOrder.has(i.id) ? queue.shift()! : i.id)));
    if (topic.sort !== 'mine') {
      await setTopicSort(topic.id, 'mine');
      toast('This folder now uses “My order”');
    }
  }

  /** Pointer-based like folders, so it works with mouse, trackpad and touch. */
  function startDrag(id: string, e: React.PointerEvent) {
    if (e.button > 0) return;
    e.preventDefault();
    const start = visible.map((i) => i.id);
    const startY = e.clientY;
    let moved = false;
    let state = { id, order: start };
    setDrag(state);

    const onMove = (ev: PointerEvent) => {
      moved ||= Math.abs(ev.clientY - startY) > 4;
      const others = state.order.filter((x) => x !== id);
      let at = others.length;
      for (let i = 0; i < others.length; i++) {
        const r = rows.current.get(others[i])?.getBoundingClientRect();
        if (r && ev.clientY < r.top + r.height / 2) {
          at = i;
          break;
        }
      }
      const order = [...others.slice(0, at), id, ...others.slice(at)];
      if (order.join() !== state.order.join()) {
        state = { id, order };
        setDrag(state);
      }
      if (ev.clientY < 70) window.scrollBy(0, -14);
      else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
    };
    const onUp = async () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      // The click that follows a drag must not open the item it lands on.
      if (moved) {
        const swallow = (ev: MouseEvent) => ev.stopPropagation();
        window.addEventListener('click', swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
      }
      try {
        if (state.order.join() !== start.join()) await save(state.order);
      } catch {
        toast('That move did not work.');
      } finally {
        setDrag(null);
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  /** Arrow keys on the handle move the item one place up or down. */
  async function keyMove(id: string, key: 'ArrowUp' | 'ArrowDown') {
    const order = visible.map((i) => i.id);
    const at = order.indexOf(id);
    const to = key === 'ArrowUp' ? at - 1 : at + 1;
    if (to < 0 || to >= order.length) return;
    [order[at], order[to]] = [order[to], order[at]];
    await save(order);
    setTimeout(() => rows.current.get(id)?.querySelector<HTMLElement>('.handle')?.focus(), 60);
  }

  const canDrag = visible.length > 1;

  return (
    <>
      {(items.length > 1 || doneCount > 0) && (
        <div className="sort">
          {doneCount > 0 && (
            <label className="hide-done">
              <input type="checkbox" checked={!!topic.hideDone} onChange={(e) => void setTopicHideDone(topic.id, e.target.checked)} />
              Hide done ({doneCount})
            </label>
          )}
          {items.length > 1 && (
            <>
              <label htmlFor={`sort-${topic.id}`}>Order</label>
              <select id={`sort-${topic.id}`} value={topic.sort} onChange={(e) => void setTopicSort(topic.id, e.target.value as TopicSort)}>
                <option value="mine">My order</option>
                <option value="oldest">Oldest first</option>
                <option value="newest">Newest first</option>
                <option value="title">By title</option>
              </select>
            </>
          )}
        </div>
      )}
      {shown.map((it) => (
        <ItemRow
          key={it.id}
          item={it}
          hue={topic.hue}
          depth={depth}
          folder={topic.name}
          folders={folders}
          dragging={drag?.id === it.id}
          rowRef={(el) => {
            if (el) rows.current.set(it.id, el);
            else rows.current.delete(it.id);
          }}
          onHandlePointerDown={canDrag ? (e) => startDrag(it.id, e) : undefined}
          onHandleKey={(key) => void keyMove(it.id, key)}
        />
      ))}
      {!shown.length && !hasSubfolders && (
        <p className="empty-topic">{items.length ? `Everything here is done. Nice work.${topic.hideDone ? ` (${doneCount} hidden)` : ''}` : 'Nothing here yet.'}</p>
      )}
    </>
  );
}
