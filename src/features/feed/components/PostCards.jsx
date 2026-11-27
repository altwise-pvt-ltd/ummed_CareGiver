import { Link } from 'react-router-dom';
import { BookmarkIcon, CommentIcon, HeartIcon, PinIcon } from '@/shared/components/icons';
import { PARENT_COMMENTS } from '@/shared/constants/features';
import { postAuthor, postByline, postHref, postType, readingTime } from '../lib/posts';
import { shortDate } from '@/shared/lib/dateLabels';
import PostImage from './PostImage';

export function TypePill({ post, withTopic = false }) {
  const { label, tone } = postType(post);
  const text = withTopic && post.topics[0] ? `${label} · ${post.topics[0]}` : label;
  return <span className={`pill pill--tone ${tone}`}>{text}</span>;
}

/** Big card at the top of the feed. The title is the link; reaction buttons sit above it. */
export function FeaturedPost({ post, onToggle }) {
  const author = postAuthor(post);
  return (
    <article className="fd-featured">
      <PostImage post={post} className="fd-featured__cover" eager />
      <div className="fd-featured__body">
        <div className="fd-featured__tags">
          <TypePill post={post} />
          <span className="pill pill--warning">Featured</span>
        </div>
        <h2 className="fd-featured__title">
          <Link to={postHref(post)} className="fd-stretch">{post.title}</Link>
        </h2>
        <p className="fd-featured__excerpt">{post.excerpt}</p>
        <div className="fd-featured__meta">
          <div className="fd-author">
            <span className="fd-author__avatar" aria-hidden="true">{author.initials}</span>
            <span>
              <strong>{author.name}</strong>
              <small>{author.role ? `${author.role} · ` : ''}{shortDate(post.publishedOn)} · {readingTime(post)}</small>
            </span>
          </div>
          <div className="fd-actions">
            <button
              type="button"
              className={`fd-action ${post.mine.helpful ? 'fd-action--on' : ''}`}
              aria-pressed={Boolean(post.mine.helpful)}
              aria-label={`Helpful, ${post.reactions.helpful}`}
              onClick={() => onToggle(post, 'helpful')}
            >
              <HeartIcon size={17} /> {post.reactions.helpful}
            </button>
            {PARENT_COMMENTS && (
              <Link to={`${postHref(post)}#comments`} className="fd-action" aria-label={`${post.commentCount} comments`}>
                <CommentIcon size={17} /> {post.commentCount}
              </Link>
            )}
            <button
              type="button"
              className={`fd-action ${post.mine.saved ? 'fd-action--saved' : ''}`}
              aria-pressed={Boolean(post.mine.saved)}
              onClick={() => onToggle(post, 'saved')}
            >
              <BookmarkIcon size={17} /> {post.mine.saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/** Compact row: text on the left, thumbnail on the right (thumbnail on top on mobile). */
export function PostRow({ post }) {
  return (
    <article className="fd-post">
      <div className="fd-post__text">
        <div className="fd-post__tags">
          <TypePill post={post} />
          {post.pinned && <span className="pill pill--warning"><PinIcon size={12} /> Pinned</span>}
        </div>
        <h2 className="fd-post__title">
          <Link to={postHref(post)} className="fd-stretch">{post.title}</Link>
        </h2>
        <p className="fd-post__excerpt">{post.excerpt}</p>
        <div className="fd-post__meta">
          <span>{postByline(post)}</span>
          <span className="fd-count"><HeartIcon size={14} /> {post.reactions.helpful}<span className="sr-only"> found this helpful</span></span>
          {PARENT_COMMENTS && (
            <span className="fd-count"><CommentIcon size={14} /> {post.commentCount}<span className="sr-only"> comments</span></span>
          )}
        </div>
      </div>
      <PostImage post={post} className="fd-post__thumb" />
    </article>
  );
}
