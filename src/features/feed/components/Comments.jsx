import { useEffect, useId, useRef, useState } from 'react';
import { useAuth } from '@/shared/auth/useAuth';
import {
  COMMENT_MAX_LENGTH as MAX_LENGTH, addComment, getComments, toggleCommentLike,
} from '@/shared/api/dataService';
import { useAsync } from '@/shared/hooks/useAsync';
import { Button, CardError, Loading } from '@/shared/components';
import { ClockIcon, EyeOffIcon, HeartIcon } from '@/shared/components/icons';
import { timeAgo } from '@/shared/lib/dateLabels';
import { initials } from '@/shared/lib/format';
import { isStaffAuthor } from '../lib/posts';

// K1 comment status. Anything else is an approved comment.
const COMMENT_STATUS = { PENDING: 'pending', HIDDEN: 'hidden' };

// The counter turns amber, and starts being read out, from here on.
const NEAR_LIMIT = MAX_LENGTH - 100;

// Same avatar colours as the rest of the app (tone 0–4 picked from the name).
const toneOf = (name) => [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 5;

// The API sends staff by name and parents as "First L." (never their id).
function authorOf(comment) {
  const isStaff = isStaffAuthor(comment.author);
  return { name: comment.author?.name || (isStaff ? 'Ummeed team' : 'A parent'), isStaff };
}

function CommentForm({ onSubmit, placeholder, compact = false, onCancel, autoFocus = false }) {
  const { user } = useAuth();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const counterId = useId();
  const nearLimit = text.length >= NEAR_LIMIT;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSubmit(text);
      setText('');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form className={`cm-form ${compact ? 'cm-form--compact' : ''}`} onSubmit={handleSubmit}>
      {!compact && <span className="cm-avatar cm-avatar--me" aria-hidden="true">{initials(user.name)}</span>}
      <div className="cm-form__box">
        <textarea
          className="cm-form__input"
          rows={compact ? 2 : 3}
          maxLength={MAX_LENGTH}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-describedby={counterId}
          value={text}
          autoFocus={autoFocus}
          onChange={(e) => { setText(e.target.value.slice(0, MAX_LENGTH)); setError(''); }}
        />
        <div className="cm-form__row">
          <small className="cm-form__hint">Comments are visible to all parents. Please don&apos;t share medical details.</small>
          <small
            id={counterId}
            className={`cm-form__count ${nearLimit ? 'cm-form__count--near' : ''}`}
            aria-live={nearLimit ? 'polite' : 'off'}
          >
            {text.length}/{MAX_LENGTH}
            <span className="sr-only"> characters</span>
          </small>
          <div className="cm-form__buttons">
            {onCancel && <Button variant="secondary" size="sm" onClick={onCancel}>Cancel</Button>}
            <Button type="submit" size="sm" disabled={!text.trim() || sending}>{sending ? 'Posting…' : 'Post'}</Button>
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
    </form>
  );
}

function Comment({ comment, canReply, replyingTo, setReplyingTo, onLike, onReply }) {
  if (comment.status === COMMENT_STATUS.HIDDEN) {
    return (
      <li className="cm cm--hidden">
        <span className="cm-avatar cm-avatar--hidden" aria-hidden="true"><EyeOffIcon size={16} /></span>
        <p className="cm__hidden">This comment was hidden by the centre to protect a child&apos;s privacy.</p>
      </li>
    );
  }

  const author = authorOf(comment);
  const pending = comment.status === COMMENT_STATUS.PENDING;

  return (
    <li className="cm">
      <span className={`cm-avatar ${author.isStaff ? 'child-cell__avatar--0' : `child-cell__avatar--${toneOf(author.name)}`}`} aria-hidden="true">
        {initials(author.name)}
      </span>
      <div className="cm__body">
        <div className="cm__head">
          <strong>{comment.isMine ? 'You' : author.name}</strong>
          {author.isStaff && <span className="pill pill--info cm__staff">Ummeed staff</span>}
          {pending && <span className="pill pill--warning"><ClockIcon size={12} /> Waiting for approval</span>}
          <time dateTime={comment.at}>{timeAgo(comment.at)}</time>
        </div>
        <p className="cm__text">{comment.text}</p>
        {pending ? (
          <p className="cm__note">Other parents will see this once the centre approves it.</p>
        ) : (
          <div className="cm__actions">
            <button
              type="button"
              className={`cm__action ${comment.likedByMe ? 'cm__action--on' : ''}`}
              aria-pressed={comment.likedByMe}
              aria-label={`Like, ${comment.likes}`}
              onClick={() => onLike(comment)}
            >
              <HeartIcon size={14} /> {comment.likes}
            </button>
            {canReply && (
              <button type="button" className="cm__action" onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}>
                Reply
              </button>
            )}
          </div>
        )}

        {replyingTo === comment.id && (
          <CommentForm
            compact
            autoFocus
            placeholder={`Reply to ${author.name}…`}
            onSubmit={(text) => onReply(text, comment.id)}
            onCancel={() => setReplyingTo(null)}
          />
        )}

        {comment.replies?.length > 0 && (
          <ul className="cm-list cm-list--replies">
            {comment.replies.map((r) => (
              <Comment key={r.id} comment={r} canReply={false} onLike={onLike} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/**
 * Comments under a post. New comments and replies wait for the centre's approval.
 * Shows nothing until the first answer, and nothing at all when the API's comments switch is off
 * (it answers 404); `onUnavailable` tells the page, so it can hide its "N comments" link too.
 */
export default function Comments({ post, onChange, onUnavailable }) {
  const { user } = useAuth();
  const [replyingTo, setReplyingTo] = useState(null);
  const [likeError, setLikeError] = useState(null);
  const busy = useRef(new Set());
  const { status, data: comments, error, reload } = useAsync(() => getComments(post.id), [user, post.id]);
  const unavailable = status === 'ready' && comments === null;

  useEffect(() => {
    if (unavailable) onUnavailable?.();
  }, [unavailable, onUnavailable]);

  // Only a spinner until the first answer: with the switch off, a form would show and then vanish.
  if (comments === null && status === 'loading') return <Loading compact label="Loading comments…" />;
  if (unavailable) return null;

  // Throws on failure, so the form keeps the text and shows the message.
  const submit = async (text, parentId = null) => {
    await addComment(post.id, text, parentId);
    setReplyingTo(null);
    reload();
    onChange?.();
  };
  // One request per comment at a time: `likedByMe` only changes once reload() finishes, so a
  // second tap before then would send the same like (or unlike) again.
  const like = async (comment) => {
    if (busy.current.has(comment.id)) return;
    busy.current.add(comment.id);
    setLikeError(null);
    try {
      await toggleCommentLike(comment);
      await reload();
    } catch (err) {
      setLikeError(err);
    } finally {
      busy.current.delete(comment.id);
    }
  };

  return (
    <section id="comments" className="cm-section" aria-labelledby="comments-title">
      <h2 id="comments-title" className="cm-section__title">Comments ({post.commentCount})</h2>

      {post.commentsEnabled ? (
        <CommentForm placeholder="Share your experience or ask a question…" onSubmit={(text) => submit(text)} />
      ) : (
        <p className="cg-note cm-off">Comments are turned off for this post. You can still react with ♥.</p>
      )}

      {likeError && <CardError error={likeError} />}
      {status === 'error' && !comments && <CardError error={error} onRetry={reload} />}

      {comments?.length > 0 ? (
        <ul className="cm-list">
          {comments.map((c) => (
            <Comment
              key={c.id}
              comment={c}
              canReply={post.commentsEnabled}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
              onLike={like}
              onReply={submit}
            />
          ))}
        </ul>
      ) : (
        comments && post.commentsEnabled && <p className="cm-empty">No comments yet. Be the first to share.</p>
      )}
    </section>
  );
}
