import { useState } from 'react';
import { ImageOffIcon } from '@/shared/components/icons';
import { postType } from '../lib/posts';

/**
 * Cover or thumbnail with the design's image fallbacks:
 * - loading: soft tinted block until the image arrives
 * - failed: the alt text on a tinted block, so the post still makes sense
 * - no image: a coloured card with the post type icon
 */
export default function PostImage({ post, className = '', eager = false }) {
  const [state, setState] = useState(post.cover ? 'loading' : 'none');
  const { icon: Icon, tone } = postType(post);

  return (
    <div className={`post-img ${tone} post-img--${state} ${className}`}>
      {post.cover && state !== 'failed' && (
        <img
          src={post.cover}
          alt={post.coverAlt ?? ''}
          loading={eager ? 'eager' : 'lazy'}
          onLoad={() => setState('loaded')}
          onError={() => setState('failed')}
        />
      )}
      {state === 'failed' && (
        <span className="post-img__fallback">
          <ImageOffIcon size={20} />
          {post.coverAlt && <span className="post-img__alt">{post.coverAlt}</span>}
        </span>
      )}
      {state === 'none' && (
        <span className="post-img__fallback" aria-hidden="true">
          <Icon size={28} />
        </span>
      )}
    </div>
  );
}
