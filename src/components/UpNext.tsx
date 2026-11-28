import { useMemo } from 'react';
import { useApp } from '../app-context';
import { recommend } from '../lib/scoring';
import { formatDuration } from '../lib/time';
import { dismissItem, snoozeItem } from '../store';
import { useMarkDone } from './useMarkDone';
import { indexTree, pathLabel, pathOf } from '../lib/tree';
import type { Item, Topic } from '../types';
import { Thumb } from './Thumb';

export function UpNext({ topics, items }: { topics: Topic[]; items: Item[] }) {
  const { toast } = useApp();
  const markDone = useMarkDone();
  const recs = useMemo(() => recommend(topics, items), [topics, items]);
  const tree = useMemo(() => indexTree(topics), [topics]);
  const open = items.filter((i) => !i.doneAt).length;

  return (
    <section className="panel upnext" aria-labelledby="upnext-title">
      <h2 id="upnext-title">Up next</h2>
      <div className="hint">Picked by topic priority, how long items have waited, and topics you haven't touched lately.</div>
      {recs.length === 0 && <p className="hint">{open ? 'Everything left is snoozed or hidden.' : items.length ? 'All caught up.' : 'Add a few links and your picks show up here.'}</p>}
      {recs.map(({ item, topic, reason }) => (
        <div className="rec" key={item.id}>
          <div className="rec-top">
            <Thumb item={item} hue={topic.hue} depth={pathOf(topic, tree).length} folder={topic.name} />
            <div style={{ minWidth: 0 }}>
              {item.url ? (
                <a className="rec-title" href={item.url} target="_blank" rel="noopener noreferrer">
                  <b>{item.title}</b>
                </a>
              ) : (
                <b>{item.title}</b>
              )}
              <small>
                {pathLabel(topic, tree)}
                {item.duration ? ` · ${formatDuration(item.duration)}` : ''}
              </small>
            </div>
          </div>
          <span className="why">{reason}</span>
          <div className="rec-actions">
            <button
              className="mini ok"
              onClick={() => markDone(item, true)}
            >
              ✓ Done
            </button>
            <button className="mini" onClick={() => void snoozeItem(item.id, 3).then(() => toast('Snoozed for 3 days'))}>
              Snooze 3 days
            </button>
            <button className="mini" onClick={() => void dismissItem(item.id).then(() => toast('It stays in the list but won’t be suggested'))}>
              Not interested
            </button>
            {item.url && (
              <a className="mini" href={item.url} target="_blank" rel="noopener noreferrer">
                Open ↗
              </a>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
