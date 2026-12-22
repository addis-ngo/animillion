import React, { useEffect, useRef, useState } from 'react';
import { useAccount } from '../context/AccountContext';
import { RUNNER_NAMES } from '../lib/gameGlobals';
import { auth } from '../lib/firebase';
import { billing, UNLIMITED_FEATURE } from '../lib/premium';

interface SettingsModalProps {
  sound: boolean;
  onToggleSound: () => void;
}

export function SettingsModal({ sound, onToggleSound }: SettingsModalProps) {
  const { ready, user, profile, entitlements, entitlementsReady, billingError, checkoutNotice, runs, busy, error, syncNote, signIn, signOut, refresh } =
    useAccount();
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const requestId = useRef('');
  const unlimited = entitlements.features.includes(UNLIMITED_FEATURE);
  const purchasesEnabled = import.meta.env.VITE_ENABLE_STRIPE_PURCHASES === 'true';

  const startCheckout = async () => {
    const current = auth.currentUser;
    if (!current || !user || current.uid !== user.uid || checkoutBusy) return;
    setCheckoutBusy(true);
    setCheckoutError('');
    try {
      requestId.current ||= crypto.randomUUID();
      const { url } = await billing<{ url: string }>(current, 'checkout', { requestId: requestId.current });
      const checkoutUrl = new URL(url);
      if (checkoutUrl.protocol !== 'https:' || checkoutUrl.hostname !== 'checkout.stripe.com') {
        throw new Error('Invalid checkout URL.');
      }
      window.location.assign(checkoutUrl.href);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Could not open checkout.');
      setCheckoutBusy(false);
    }
  };

  useEffect(() => {
    if (user && !busy) {
      void refresh();
    }
    // Only refresh once when opening the modal while signed in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tier = String(entitlements?.tier || 'free').toUpperCase();
  const initial = (user?.displayName || user?.email || 'P').charAt(0).toUpperCase();

  return (
    <>
      <section className="stg-section">
        <div className="stg-label">ACCOUNT</div>
        <div className="stg-card">
          {user ? (
            <>
              <div className="stg-profile">
                {user.photoURL ? (
                  <img className="stg-avatar" src={user.photoURL} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <span className="stg-avatar stg-initial">{initial}</span>
                )}
                <div className="stg-user">
                  <strong>{user.displayName || 'Player'}</strong>
                  <small>{user.email}</small>
                </div>
              </div>
              <div className="stg-stats">
                <div className="stg-stat">
                  <small>BEST SCORE</small>
                  <strong>{Number(profile?.bestScore || 0).toLocaleString('en-US')}</strong>
                </div>
                <div className="stg-stat">
                  <small>BEST DIST</small>
                  <strong>{Number(profile?.bestDistance || 0).toLocaleString('en-US')} m</strong>
                </div>
                <div className="stg-stat">
                  <small>RUNS</small>
                  <strong>{Number(profile?.totalRuns || 0).toLocaleString('en-US')}</strong>
                </div>
              </div>
              <div className="stg-subhead">RECENT RUNS</div>
              {runs.length ? (
                <div className="stg-runs">
                  {runs.slice(0, 5).map((r) => (
                    <div className="stg-run" key={r.id}>
                      <span className="stg-run-day">
                        {r.dayKey} · {RUNNER_NAMES[r.characterId] || 'Runner'}
                      </span>
                      <b>{Number(r.score || 0)} pts</b>
                      <small>
                        {Number(r.distance || 0).toLocaleString('en-US')} m
                        {r.bestAnswer ? ` · ${r.bestAnswer}` : ''}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="stg-empty">Complete a 7-prompt run to save it here.</p>
              )}
              <button className="stg-btn" disabled={busy} onClick={() => void signOut()}>
                {busy ? 'Updating…' : 'Sign out'}
              </button>
            </>
          ) : (
            <>
              <p className="stg-desc">
                Sign in with your Google email to save your scores, run history, and future upgrades.
              </p>
              <button className="stg-google" disabled={busy || !ready} onClick={() => void signIn()}>
                <span className="stg-g" aria-hidden="true">
                  G
                </span>
                {busy ? 'Signing in…' : !ready ? 'Loading account…' : 'Sign in with Google'}
              </button>
            </>
          )}
          {error && (
            <p className="stg-err" role="alert">
              {error}
            </p>
          )}
          {syncNote && <p className="stg-note">{syncNote}</p>}
        </div>
      </section>

      <section className="stg-section">
        <div className="stg-label">PREFERENCES</div>
        <div className="stg-card stg-pref">
          <div>
            <strong>Sound Effects</strong>
            <small>Arcade beeps &amp; transitions</small>
          </div>
          <button
            className={`stg-toggle ${sound ? 'on' : ''}`}
            aria-pressed={sound}
            onClick={onToggleSound}
          >
            {sound ? 'ON' : 'OFF'}
          </button>
        </div>
      </section>

      <section className="stg-section">
        <div className="stg-label">
          UPGRADES <span className="stg-tier">{tier}</span>
        </div>
        <div className="stg-card stg-upgrade">
          <strong>Anime Krillion Unlimited</strong>
          <small>Play unlimited rounds of 7 prompts with fresh questions each run.</small>
          <small className="stg-price">$5 USD one-time purchase</small>
          {unlimited ? (
            <p className="stg-note">Unlimited is active on your account.</p>
          ) : !purchasesEnabled ? (
            <>
              <button className="stg-btn" disabled>Coming soon</button>
              <p className="stg-note">Purchases are currently locked.</p>
            </>
          ) : !user ? (
            <button className="stg-btn" disabled={!ready || busy} onClick={() => void signIn()}>
              Sign in to buy
            </button>
          ) : billingError ? (
            <button className="stg-btn" disabled={busy} onClick={() => void refresh()}>
              Retry account connection
            </button>
          ) : (
            <button className="stg-btn" disabled={!entitlementsReady || busy || checkoutBusy || !user.emailVerified}
              onClick={() => void startCheckout()}>
              {checkoutBusy ? 'Opening checkout…' : 'Buy Unlimited · $5'}
            </button>
          )}
          {billingError && user && <p className="stg-err" role="alert">{billingError}</p>}
          {user && !user.emailVerified && <p className="stg-err">A verified email is required.</p>}
          {checkoutError && <p className="stg-err" role="alert">{checkoutError}</p>}
          {checkoutNotice && <p className="stg-note" role="status">{checkoutNotice}</p>}
        </div>
      </section>
    </>
  );
}
