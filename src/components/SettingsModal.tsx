import React, { useEffect } from 'react';
import { useAccount } from '../context/AccountContext';
import { RUNNER_NAMES } from '../lib/gameGlobals';

interface SettingsModalProps {
  sound: boolean;
  onToggleSound: () => void;
}

export function SettingsModal({ sound, onToggleSound }: SettingsModalProps) {
  const { ready, user, profile, entitlements, runs, busy, error, syncNote, signIn, signOut, refresh } =
    useAccount();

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
          <span className="stg-lock" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <rect x="4" y="2" width="8" height="2" />
              <rect x="3" y="4" width="2" height="3" />
              <rect x="11" y="4" width="2" height="3" />
              <rect x="2" y="7" width="12" height="7" />
              <rect x="7" y="9" width="2" height="3" fill="#0c172c" />
            </svg>
          </span>
          <div>
            <strong>Upgrades — Coming Soon</strong>
            <small>Future paid features and unlocks will link directly to your signed-in account.</small>
          </div>
        </div>
      </section>
    </>
  );
}
