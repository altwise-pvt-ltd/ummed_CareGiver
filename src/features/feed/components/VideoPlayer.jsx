import { useEffect, useRef, useState } from 'react';
import {
  AlertIcon, ExternalLinkIcon, PlayIcon, RefreshIcon, VideoIcon, WifiOffIcon,
} from '@/shared/components/icons';
import PostImage from './PostImage';

const LOAD_TIMEOUT_MS = 15_000;
const VALID_ID = /^[\w-]{11}$/;

// Loads the YouTube IFrame API once for the whole app.
let apiPromise = null;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiPromise = null;
        script.remove();
        reject(new Error('blocked'));
      };
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

// YouTube player error codes -> our fallback state.
const errorState = (code) => {
  if (code === 101 || code === 150) return 'embed-blocked';
  if (code === 2 || code === 100) return 'unavailable';
  return 'failed';
};

/**
 * YouTube video in privacy-enhanced mode (youtube-nocookie.com). Nothing loads until the parent
 * taps play, which also respects data saver. Covers the design's fallback states: loading,
 * removed / private, embedding off, offline, blocked or timed out, and low-data mode.
 */
export default function VideoPlayer({ post }) {
  const { video } = post;
  const [state, setState] = useState('idle'); // idle | loading | playing | offline | unavailable | embed-blocked | failed
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const timerRef = useRef(null);
  // Bumped by every clean-up (timeout, error, retry, unmount), so a load that is still waiting
  // for the YouTube API knows it was given up on and never mounts a hidden, autoplaying player.
  const attemptRef = useRef(0);
  const saveData = Boolean(navigator.connection?.saveData);
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`;

  const cleanUp = () => {
    attemptRef.current += 1;
    clearTimeout(timerRef.current);
    playerRef.current?.destroy?.();
    playerRef.current = null;
    if (hostRef.current) hostRef.current.innerHTML = '';
  };
  useEffect(() => cleanUp, []);

  const start = async () => {
    cleanUp();
    // YouTube ids are 11 characters; anything else can never play (the API throws on it).
    if (!VALID_ID.test(video.youtubeId ?? '')) {
      setState('unavailable');
      return;
    }
    if (!navigator.onLine) {
      setState('offline');
      return;
    }
    setState('loading');
    const attempt = attemptRef.current;
    timerRef.current = setTimeout(() => {
      cleanUp();
      setState('failed');
    }, LOAD_TIMEOUT_MS);
    try {
      const YT = await loadYouTubeApi();
      if (attempt !== attemptRef.current || !hostRef.current) return;
      // YouTube replaces this element with its iframe, so React never manages it.
      const mount = document.createElement('div');
      hostRef.current.appendChild(mount);
      playerRef.current = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId: video.youtubeId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1, rel: 0, playsinline: 1,
          cc_load_policy: video.captions === false ? 0 : 1,
          start: video.start || 0,
        },
        events: {
          onReady: () => {
            clearTimeout(timerRef.current);
            setState((s) => (s === 'loading' ? 'playing' : s));
          },
          onError: (e) => {
            cleanUp();
            setState(errorState(e.data));
          },
        },
      });
    } catch {
      if (attempt !== attemptRef.current) return;
      cleanUp();
      setState(navigator.onLine ? 'failed' : 'offline');
    }
  };

  const showFrame = state === 'loading' || state === 'playing';

  return (
    <figure className="vp">
      <div className="vp__screen">
        <div ref={hostRef} className={`vp__frame ${showFrame ? '' : 'vp__frame--hidden'}`} />

        {state === 'idle' && (
          <button type="button" className="vp__facade" onClick={start} aria-label={`Play video: ${video.title}`}>
            <PostImage post={post} className="vp__poster" eager />
            {/* No cover: use YouTube's own thumbnail (saved when staff checked the link). */}
            {!post.cover && video.thumbnail && <img className="vp__thumb" src={video.thumbnail} alt="" />}
            <span className="vp__shade" aria-hidden="true" />
            <span className="vp__title" aria-hidden="true"><VideoIcon size={16} /> {video.title}</span>
            <span className="vp__play" aria-hidden="true"><PlayIcon size={26} /></span>
            {video.duration && <span className="vp__duration">{video.duration}</span>}
            {saveData && (
              <span className="vp__datasaver">
                <strong>Tap to load video</strong>
                Videos don&apos;t load on their own while data saver is on.
              </span>
            )}
          </button>
        )}

        {state === 'loading' && (
          <div className="vp__state vp__state--loading" role="status">
            <span className="app-loading__spinner" aria-hidden="true" /> Loading video…
          </div>
        )}

        {state === 'offline' && (
          <div className="vp__state" role="alert">
            <WifiOffIcon size={26} />
            <strong>You&apos;re offline</strong>
            <span>Connect to the internet to watch this video.</span>
            <button type="button" className="vp__btn" onClick={start}><RefreshIcon size={15} /> Try again</button>
          </div>
        )}

        {state === 'failed' && (
          <div className="vp__state" role="alert">
            <AlertIcon size={26} />
            <strong>Video couldn&apos;t load</strong>
            <span>YouTube may be blocked on this network. Try mobile data.</span>
            <button type="button" className="vp__btn" onClick={start}><RefreshIcon size={15} /> Try again</button>
          </div>
        )}

        {state === 'unavailable' && (
          <div className="vp__state" role="alert">
            <VideoIcon size={26} />
            <strong>This video isn&apos;t available any more</strong>
            <span>The rest of this post is still here.</span>
          </div>
        )}

        {state === 'embed-blocked' && (
          <div className="vp__state" role="alert">
            <VideoIcon size={26} />
            <strong>This video plays on YouTube only</strong>
            <a className="vp__btn" href={watchUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon size={15} /> Watch on YouTube
            </a>
          </div>
        )}
      </div>

      <figcaption className="vp__caption">
        <span>
          Plays from YouTube in privacy-enhanced mode. Ummeed doesn&apos;t store this video.
          {video.captions === false ? '' : ' Captions are on.'}
        </span>
        <a href={watchUrl} target="_blank" rel="noopener noreferrer">
          Open in YouTube <ExternalLinkIcon size={13} />
        </a>
      </figcaption>
    </figure>
  );
}
