import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '@/shared/auth/useAuth';
import { getPost, togglePostFlag } from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { EmptyState, LoadError, Loading } from '@/shared/components';
import {
  ArrowLeftIcon, BookmarkIcon, CheckIcon, CommentIcon, FileIcon, HeartIcon, InfoIcon, MapPinIcon, ShareIcon, ThanksIcon,
} from '@/shared/components/icons';
import { clockTime, dayDate, dayOfMonth, daysFromToday, monthAbbr } from '@/shared/lib/dateLabels';
import { renderRichText, richTextToPlain } from '@/shared/lib/richText';
import { FEED_PATH, postAuthor, readingTime } from '../lib/posts';
import PostImage from '../components/PostImage';
import VideoPlayer from '../components/VideoPlayer';
import Comments from '../components/Comments';
import { TypePill } from '../components/PostCards';
import { PARENT_COMMENTS } from '@/shared/constants/features';
import '../feed.css';

const longPublished = (iso) =>
  new Date(`${iso}T00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function EventBox({ post, onToggle }) {
  const { date, time, place } = post.event;
  const ended = daysFromToday(date) < 0;
  return (
    <section className="pp-event tone--pt" aria-label="Event details">
      <span className="pp-event__date" aria-hidden="true">
        <strong>{dayOfMonth(date)}</strong>
        <small>{monthAbbr(date)}</small>
      </span>
      <div className="pp-event__text">
        <strong>{dayDate(date)} · {clockTime(time)}</strong>
        <span><MapPinIcon size={14} /> {place}</span>
      </div>
      {ended ? (
        <span className="pill pill--neutral">This event has ended</span>
      ) : (
        <button
          type="button"
          className={`pp-going ${post.mine.going ? 'pp-going--on' : ''}`}
          aria-pressed={Boolean(post.mine.going)}
          onClick={() => onToggle('going')}
        >
          {post.mine.going ? <><CheckIcon size={16} /> You&apos;re going</> : "I'm going"}
        </button>
      )}
    </section>
  );
}

function Body({ blocks }) {
  return blocks.map((block, i) => {
    if (block.h) return <h2 key={i} className="pp-body__h">{block.h}</h2>;
    if (block.tip) {
      return (
        <p key={i} className="pp-body__tip">
          <InfoIcon size={18} /> <span>{block.tip}</span>
        </p>
      );
    }
    return <p key={i} className="pp-body__p">{block.p}</p>;
  });
}

/**
 * Body written in the staff editor: schema-only HTML from TipTap, unsafe links removed (see richText.js).
 * TipTap throws on anything outside this app's schema (say the staff editor gains a format first,
 * or the stored document is damaged). Then the parent still gets the words, as plain paragraphs.
 */
function RichBody({ doc }) {
  const html = useMemo(() => {
    try {
      return renderRichText(doc);
    } catch (err) {
      console.error('Post body could not be rendered; showing plain text.', err);
      return null;
    }
  }, [doc]);

  if (html === null) {
    const paragraphs = richTextToPlain(doc).split('\n').filter((p) => p.trim());
    return (
      <div className="pp-body">
        {paragraphs.map((p, i) => <p key={i} className="pp-body__p">{p}</p>)}
      </div>
    );
  }
  return <div className="pp-body pp-rich" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** One post: article, video, tip, event, notice or parent story, with reactions and comments. */
export default function PostPage() {
  const { user } = useAuth();
  const { postId } = useParams();
  const { hash } = useLocation();
  const [shareNote, setShareNote] = useState('');
  const busy = useRef(new Set());
  // null data = the post doesn't exist or isn't for this parent (404).
  const { status, data: post, error, reload, setData } = useAsync(() => getPost(user, postId), [user, postId]);
  const loaded = Boolean(post);
  // The post whose comments the API has switched off (404): its "N comments" link would lead nowhere.
  const [commentsOffFor, setCommentsOffFor] = useState(null);
  const hideCommentLink = useCallback(() => setCommentsOffFor(postId), [postId]);

  // Links like /feed/12#comments jump to the comments once the post is drawn.
  useEffect(() => {
    if (hash && loaded) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash, postId, loaded]);

  useEffect(() => {
    if (!shareNote) return undefined;
    const t = setTimeout(() => setShareNote(''), 2500);
    return () => clearTimeout(t);
  }, [shareNote]);

  if (!post && status === 'loading') {
    return <div className="cg-container cg-page pp"><Loading label="Loading post…" /></div>;
  }
  if (!post && status === 'error') {
    return <div className="cg-container cg-page pp"><LoadError error={error} onRetry={reload} /></div>;
  }
  if (!post) {
    return (
      <div className="cg-container cg-page pp">
        <EmptyState
          icon={FileIcon}
          title="This post isn't available"
          action={<Link to={FEED_PATH} className="btn btn--secondary btn--sm">Back to feed</Link>}
        >
          It may have been removed by the centre.
        </EmptyState>
      </div>
    );
  }

  const author = postAuthor(post);
  const toggle = async (flag) => {
    if (busy.current.has(flag)) return;
    busy.current.add(flag);
    try {
      setData(await togglePostFlag(user, post, flag));
    } catch (err) {
      setShareNote(err.message);
    } finally {
      busy.current.delete(flag);
    }
  };

  const share = async () => {
    const url = window.location.href.split('#')[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setShareNote('Link copied');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') setShareNote("Couldn't share this link");
    }
  };

  return (
    <article className="cg-container pp">
      <Link to={FEED_PATH} className="pp-back"><ArrowLeftIcon size={16} /> Back to feed</Link>

      <TypePill post={post} withTopic className="pp-type" />
      <h1 className="pp-title">{post.title}</h1>

      <div className="pp-author">
        <div className="fd-author">
          <span className="fd-author__avatar pp-author__avatar" aria-hidden="true">{author.initials}</span>
          <span>
            <strong>{author.role && author.isStaff ? `${author.name}, ${author.role}` : author.name}</strong>
            <small>{author.centre} · {longPublished(post.publishedOn)} · {readingTime(post)}</small>
          </span>
        </div>
        <div className="pp-tools">
          {shareNote && <span className="pp-tools__note" role="status">{shareNote}</span>}
          <button
            type="button"
            className={`pp-tool ${post.mine.saved ? 'pp-tool--on' : ''}`}
            aria-pressed={Boolean(post.mine.saved)}
            aria-label={post.mine.saved ? 'Saved' : 'Save'}
            title={post.mine.saved ? 'Saved' : 'Save'}
            onClick={() => toggle('saved')}
          >
            <BookmarkIcon size={18} />
          </button>
          <button type="button" className="pp-tool" aria-label="Share" title="Share" onClick={share}>
            <ShareIcon size={18} />
          </button>
        </div>
      </div>

      {post.type === 'video' && post.video ? (
        <VideoPlayer post={post} />
      ) : (
        post.cover && <PostImage post={post} className="pp-cover" eager />
      )}

      {post.type === 'event' && post.event && <EventBox post={post} onToggle={toggle} />}

      {post.bodyDoc ? (
        <RichBody doc={post.bodyDoc} />
      ) : (
        <div className="pp-body"><Body blocks={post.body ?? []} /></div>
      )}

      <div className="pp-reactions">
        <div className="pp-reactions__buttons">
          <button
            type="button"
            className={`pp-react pp-react--helpful ${post.mine.helpful ? 'pp-react--on' : ''}`}
            aria-pressed={Boolean(post.mine.helpful)}
            onClick={() => toggle('helpful')}
          >
            <HeartIcon size={16} /> Helpful · {post.reactions.helpful}
          </button>
          <button
            type="button"
            className={`pp-react pp-react--thanks ${post.mine.thanks ? 'pp-react--on' : ''}`}
            aria-pressed={Boolean(post.mine.thanks)}
            onClick={() => toggle('thanks')}
          >
            <ThanksIcon size={16} /> Thank you · {post.reactions.thanks}
          </button>
          {PARENT_COMMENTS && commentsOffFor !== postId && (
            <a href="#comments" className="pp-react">
              <CommentIcon size={16} /> {post.commentCount} comment{post.commentCount === 1 ? '' : 's'}
            </a>
          )}
        </div>
        <span className="pp-reactions__ask">Was this useful?</span>
      </div>

      {/* A new comment can change the post's comment count, so the post is read again after one. */}
      {PARENT_COMMENTS && <Comments post={post} onChange={reload} onUnavailable={hideCommentLink} />}
    </article>
  );
}
