import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import ummeedLogo from '@/assets/images/ummeed-logo.png';
import { useAuth } from '@/shared/auth/useAuth';
import { OTP_LENGTH, OTP_LOCKOUT_MINUTES, OTP_RESEND_SECONDS } from '@/shared/api/authApi';
import {
  MOBILE_TOO_SHORT, cleanMobileInput, formatMobile, mobileProblem, toMobile,
} from '../lib/mobile';
import {
  AlertIcon, ArrowLeftIcon, ArrowRightIcon, InfoIcon, MessageIcon, PhoneIcon, WifiOffIcon,
} from '@/shared/components/icons';
import '../login.css';

const STAFF_APP_URL = import.meta.env.VITE_STAFF_APP_URL;

// What the parent sees when a step fails. The API never says whether a number has an
// account, and answers 401 for a wrong, expired or used code alike.
function problemOf(err, step) {
  if (err.status === 0) {
    return navigator.onLine === false
      ? { tone: 'info', icon: WifiOffIcon, text: `You're offline. Connect to the internet and tap ${step === 'send' ? 'Send code' : 'Verify'} again.` }
      : { tone: 'danger', icon: AlertIcon, text: err.message };
  }
  if (err.status === 429 || err.status === 423) {
    return {
      tone: 'warning',
      icon: AlertIcon,
      text: step === 'send'
        ? 'Too many codes asked for this number. Please wait a little and try again.'
        : `Too many tries. For your safety, please wait ${OTP_LOCKOUT_MINUTES} minutes and try again.`,
    };
  }
  if (err.status === 503) {
    return { tone: 'warning', icon: AlertIcon, text: 'Parent sign-in is not available right now. Please try again later.' };
  }
  if (step === 'verify' && err.status === 401) {
    return { tone: 'danger', icon: AlertIcon, text: "That code isn't right or has expired. Check it, or ask for a new one." };
  }
  if (step === 'send' && err.status === 400) {
    return { tone: 'danger', icon: AlertIcon, text: MOBILE_TOO_SHORT };
  }
  return { tone: 'danger', icon: AlertIcon, text: err.message };
}

function Message({ problem }) {
  if (!problem) return null;
  const Icon = problem.icon ?? InfoIcon;
  return (
    <p className={`pl-msg pl-msg--${problem.tone}`} role={problem.tone === 'success' ? 'status' : 'alert'}>
      <Icon size={16} /> {problem.text}
    </p>
  );
}

// Seconds left before a new code can be asked for, as "0:30" or "1:30".
const countdown = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// `disabled` is taken out of props so the spread can't switch the button back on while busy.
function SubmitButton({ busy, busyLabel, disabled, children, ...props }) {
  return (
    <button type="submit" className="pl-submit" {...props} disabled={busy || disabled}>
      {busy ? <><span className="pl-spinner" aria-hidden="true" /> {busyLabel}</> : children}
    </button>
  );
}

// Step 1: the mobile number the guardian gave the centre.
function MobileStep({ initial, onSent }) {
  const { sendCode } = useAuth();
  const [value, setValue] = useState(initial ?? ''); // digits only, see cleanMobileInput
  const [left, setLeft] = useState(false); // the parent has left the field once
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null); // from the server, shown as a banner
  const [sentEmpty, setSentEmpty] = useState(false); // Send code tapped with nothing typed

  // The number's problem, in a fixed line under the input so the page never moves as it comes and
  // goes: a wrong first digit at once, a short number once they leave the field or tap Send code.
  const fieldError = mobileProblem(value, left) ?? (sentEmpty ? MOBILE_TOO_SHORT : null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const mobile = toMobile(value);
    if (!mobile) {
      setLeft(true); // shows why the number isn't right
      setSentEmpty(!value);
      return;
    }
    setBusy(true);
    try {
      onSent(mobile, await sendCode(mobile));
    } catch (err) {
      setProblem(problemOf(err, 'send'));
      setBusy(false);
    }
  };

  const invalid = Boolean(fieldError) || problem?.tone === 'danger';
  return (
    <form className="pl-form" onSubmit={handleSubmit} noValidate>
      <div className="pl-heading">
        <p className="pl-wave">Namaste <span aria-hidden="true">👋</span></p>
        <h1 className="pl-title">Sign in to your parent account</h1>
        <p className="pl-sub">
          Use the mobile number you gave the centre when your child joined. We&apos;ll send you a {OTP_LENGTH}-digit code.
        </p>
      </div>

      <div className="pl-field">
        <label htmlFor="pl-mobile">Mobile number</label>
        <div className={`pl-phone ${invalid ? 'pl-phone--invalid' : ''}`}>
          <span className="pl-phone__code"><span aria-hidden="true">🇮🇳</span> +91</span>
          <input
            id="pl-mobile"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="9876543210"
            maxLength={16} /* room to paste "+91 98765 43210"; cleanMobileInput keeps 10 digits */
            autoFocus
            value={value}
            aria-invalid={invalid || undefined}
            aria-describedby="pl-mobile-error pl-mobile-hint"
            onChange={(e) => { setValue(cleanMobileInput(e.target.value)); setProblem(null); setSentEmpty(false); }}
            onBlur={() => setLeft(true)}
          />
        </div>
        <p className="pl-field__error" id="pl-mobile-error" role="alert">
          {fieldError && <><AlertIcon size={14} /> {fieldError}</>}
        </p>
      </div>

      <Message problem={problem} />

      <SubmitButton busy={busy} busyLabel="Sending code…">
        Send code <ArrowRightIcon size={16} />
      </SubmitButton>
      <p className="pl-hint" id="pl-mobile-hint"><MessageIcon size={14} /> The code comes by SMS. Standard SMS rates may apply.</p>

      <div className="pl-note">
        <InfoIcon size={18} />
        <div>
          <strong>New to Ummeed or changed your number?</strong>
          <span>Your centre creates your account when your child is enrolled. Call your centre to add or update your number.</span>
        </div>
      </div>
    </form>
  );
}

// Step 2: the code from the SMS. One input, shown as boxes; the phone can fill it from the SMS.
function CodeStep({ mobile, resendAfter, onChangeNumber }) {
  const { sendCode, verifyCode } = useAuth();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const [wait, setWait] = useState(resendAfter);
  const [resending, setResending] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // Back in the code field once a check is over. The input is disabled while busy, so focusing
  // it in the same tick as setBusy(false) would do nothing and close the phone keyboard.
  useEffect(() => {
    if (!busy) inputRef.current?.focus();
  }, [busy]);

  // One check at a time: the 4th digit submits on its own, so a tap on Verify must not send a second.
  const checking = useRef(false);
  const verify = async (value) => {
    if (checking.current) return;
    checking.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await verifyCode(mobile, value); // signed in: the page switches to the app
    } catch (err) {
      setProblem(problemOf(err, 'verify'));
      setCode('');
      setBusy(false);
    } finally {
      checking.current = false;
    }
  };

  const handleChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setCode(value);
    setProblem(null);
    if (value.length === OTP_LENGTH && !busy) verify(value);
  };

  // One request at a time: a double tap must not send two SMS codes.
  const resend = async () => {
    if (resending) return;
    setResending(true);
    setProblem(null);
    try {
      const res = await sendCode(mobile);
      setWait(res?.resendAfterSeconds ?? OTP_RESEND_SECONDS);
      setCode('');
      setProblem({ tone: 'success', icon: MessageIcon, text: "We've sent you a new code." });
      inputRef.current?.focus();
    } catch (err) {
      setProblem(problemOf(err, 'send'));
    } finally {
      setResending(false);
    }
  };

  const invalid = problem?.tone === 'danger';
  return (
    <form className="pl-form" onSubmit={(e) => { e.preventDefault(); if (code.length === OTP_LENGTH) verify(code); }}>
      <button type="button" className="pl-back" onClick={onChangeNumber} aria-label="Back to mobile number">
        <ArrowLeftIcon size={18} />
      </button>
      <span className="pl-badge" aria-hidden="true"><MessageIcon size={22} /></span>

      <div className="pl-heading">
        <h1 className="pl-title">Enter the {OTP_LENGTH}-digit code</h1>
        <p className="pl-sub">
          Sent to +91 {formatMobile(mobile)}{' '}
          <button type="button" className="pl-link" onClick={onChangeNumber}>Change</button>
        </p>
      </div>

      <div className={`pl-code ${invalid ? 'pl-code--invalid' : ''}`}>
        <label htmlFor="pl-code" className="sr-only">Sign-in code</label>
        <input
          id="pl-code"
          ref={inputRef}
          className="pl-code__input"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={OTP_LENGTH}
          autoFocus
          value={code}
          disabled={busy}
          aria-invalid={invalid || undefined}
          onChange={handleChange}
        />
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <span
            key={i}
            aria-hidden="true"
            className={`pl-code__box ${i === code.length ? 'pl-code__box--active' : ''} ${code[i] ? 'pl-code__box--filled' : ''}`}
          >
            {code[i] ?? ''}
          </span>
        ))}
      </div>

      <Message problem={problem} />

      <SubmitButton busy={busy} busyLabel="Signing in…" disabled={code.length !== OTP_LENGTH}>
        Verify and sign in
      </SubmitButton>

      <p className="pl-resend">
        Didn&apos;t get it?{' '}
        {wait > 0 ? (
          <span>Resend in {countdown(wait)}</span>
        ) : (
          <button type="button" className="pl-link" onClick={resend} disabled={resending}>
            {resending ? 'Sending…' : 'Resend code'}
          </button>
        )}
      </p>
    </form>
  );
}

// Where to go after sign-in: the in-app page the parent was sent here from (a shared post, a
// notification link), else the feed. Only plain app paths are accepted.
function returnPath(state) {
  const from = state?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/login')
    ? from
    : '/';
}

/** Parent sign-in: mobile number, then the code sent by SMS. */
export default function LoginPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [sent, setSent] = useState(null); // { mobile, resendAfter } once a code is on its way
  const [lastMobile, setLastMobile] = useState('');

  if (user) return <Navigate to={returnPath(location.state)} replace />;

  return (
    <div className="pl-page">
      <aside className="pl-photo">
        <div className="pl-photo__text">
          <p className="pl-photo__line">Every small step counts.</p>
          <p className="pl-photo__sub">Follow your child&apos;s progress, read tips from our therapists, and stay close to the Ummeed family.</p>
        </div>
      </aside>

      <main className="pl-panel">
        <img src={ummeedLogo} alt="Ummeed" className="pl-logo" />

        <div className="pl-card">
          {sent ? (
            <CodeStep
              key={sent.mobile}
              mobile={sent.mobile}
              resendAfter={sent.resendAfter}
              onChangeNumber={() => setSent(null)}
            />
          ) : (
            <MobileStep
              initial={lastMobile}
              onSent={(mobile, res) => {
                setLastMobile(mobile);
                setSent({ mobile, resendAfter: res?.resendAfterSeconds ?? OTP_RESEND_SECONDS });
              }}
            />
          )}
        </div>

        <footer className="pl-foot">
          <span><PhoneIcon size={14} /> Need help? Call your centre.</span>
          {STAFF_APP_URL && <a href={STAFF_APP_URL} className="pl-link">Staff sign in <ArrowRightIcon size={14} /></a>}
        </footer>
      </main>
    </div>
  );
}
