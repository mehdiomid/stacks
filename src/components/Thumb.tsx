import { useState } from 'react';
import { formatDuration } from '../lib/time';
import { domainOf, siteIcon, youtubeThumb } from '../lib/url';
import type { Item } from '../types';

type ThumbItem = Pick<Item, 'kind' | 'image' | 'url' | 'siteName' | 'duration' | 'links'>;

/**
 * The best picture available without a server, in this order: the page's own image (from a preview),
 * a YouTube video's thumbnail (built from its link), the site's own icon, and finally the folder's
 * name. Behind the icon and the name: the area's color, lighter for each level of subfolder.
 */
export function Thumb({ item, hue, depth = 1, folder = '' }: { item: ThumbItem; hue: number; depth?: number; folder?: string }) {
  const links = [item.url, ...(item.links?.map((l) => l.url) ?? [])];
  const photos = [item.image, ...links.map(youtubeThumb)].filter((x, i, a): x is string => !!x && a.indexOf(x) === i);
  const icon = item.kind === 'note' ? null : siteIcon(item.url);
  // Which candidates failed to load; each failure moves on to the next one.
  const [failed, setFailed] = useState<string[]>([]);
  const photo = photos.find((x) => !failed.includes(x));
  const showIcon = !photo && icon && !failed.includes(icon);
  const duration = formatDuration(item.duration);
  const fail = (src: string) => setFailed((f) => [...f, src]);
  const lift = (Math.min(depth, 3) - 1) * 9;
  const tile = { background: `linear-gradient(135deg, hsl(${hue} 55% ${42 + lift}%), hsl(${(hue + 30) % 360} 60% ${30 + lift}%))` };
  const site = (item.siteName || domainOf(item.url)).replace(/^www\./, '');

  return (
    <div className={`thumb ${photo ? '' : 'tile'}`} style={photo ? undefined : tile}>
      {photo ? (
        <img key={photo} src={photo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => fail(photo)} />
      ) : showIcon ? (
        <span className="site">
          <img key={icon} src={icon} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => fail(icon)} />
          <small>{site}</small>
        </span>
      ) : (
        <span className="folder-name">{folder || (item.kind === 'note' ? 'note' : site.charAt(0).toUpperCase() || '?')}</span>
      )}
      {item.kind === 'video' && photo && <span className="play">▶</span>}
      {item.kind === 'video' && duration && <span className="dur">{duration}</span>}
    </div>
  );
}
