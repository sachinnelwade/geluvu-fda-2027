import { useEffect, useRef, useState } from "react";
import { app } from "../lib/firebase";
import { validateProgress, mergeProgress, type Progress } from "../lib/study";
import { PageHeading } from "./StudyViews";
export function Settings({
  progress,
  update,
  onNotice,
}: {
  progress: Progress;
  update: (fn: (p: Progress) => Progress) => void;
  onNotice: (s: string) => void;
}) {
  const [account, setAccount] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [authError, setAuthError] = useState(""),
    [pending, setPending] = useState<Progress | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let stop = () => {};
    let mounted = true;
    import("firebase/auth")
      .then(({ getAuth, onAuthStateChanged }) => {
        if (!mounted) return;
        stop = onAuthStateChanged(getAuth(app), (u) =>
          setAccount(u?.email || null),
        );
      })
      .catch(() => {});
    return () => {
      mounted = false;
      stop();
    };
  }, []);
  const login = async () => {
    setBusy(true);
    setAuthError("");
    try {
      const { getAuth, GoogleAuthProvider, signInWithPopup } =
        await import("firebase/auth");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(getAuth(app), provider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      setAuthError(
        code === "auth/operation-not-allowed"
          ? "Google sign-in is not enabled for this app yet. Your local study space is available."
          : code === "auth/unauthorized-domain"
            ? "This preview address is not authorized for Google sign-in. Your local study space is available."
            : code === "auth/popup-closed-by-user"
              ? "Sign-in was closed. Your progress remains on this device."
              : "Google sign-in could not finish. You can keep studying on this device.",
      );
    } finally {
      setBusy(false);
    }
  };
  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `geluvu-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <>
      <PageHeading
        kicker="YOUR STUDY SPACE"
        title="Set a rhythm you can return to."
        description="Keep the goal clear, the experience comfortable, and your progress portable."
      />
      <div className="settings-grid">
        <section className="settings-panel">
          <h2>The intention</h2>
          <div className="settings-goal">
            190 <span>/ 200</span>
          </div>
          <p className="sub-copy">
            A target to work towards. Your foundation scores are tracked
            separately.
          </p>
          <label>
            Daily study intention
            <select
              value={progress.settings.dailyMinutes}
              onChange={(e) =>
                update((p) => ({
                  ...p,
                  settings: {
                    ...p.settings,
                    dailyMinutes: Number(e.target.value),
                  },
                }))
              }
            >
              {[30, 60, 90, 120, 180, 300].map((n) => (
                <option key={n} value={n}>
                  {n} minutes
                </option>
              ))}
            </select>
          </label>
          <label className="switch-row">
            <input
              type="checkbox"
              checked={progress.settings.motion}
              onChange={(e) =>
                update((p) => ({
                  ...p,
                  settings: { ...p.settings, motion: e.target.checked },
                }))
              }
            />
            <span>Ambient motion</span>
          </label>
          <p className="sub-copy">
            Your system’s reduced-motion preference is respected.
          </p>
        </section>
        <section className="settings-panel">
          <h2>Keep a copy of your work.</h2>
          <p>
            Lesson completion, saved items, practice attempts, and revision
            dates are saved in this browser.
          </p>
          <p className="sub-copy">
            Browser data can be cleared. Export a backup to carry your progress
            elsewhere.
          </p>
          <div className="settings-actions">
            <button className="primary-button" onClick={exportBackup}>
              Export progress
            </button>
            <button
              className="secondary-button"
              onClick={() => upload.current?.click()}
            >
              Import backup
            </button>
          </div>
          <input
            ref={upload}
            type="file"
            accept="application/json,.json"
            hidden
            aria-label="Import progress backup"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                if (file.size > 10_000_000)
                  throw new Error("This backup is too large.");
                setPending(validateProgress(JSON.parse(await file.text())));
              } catch (err) {
                onNotice(
                  (err as Error).message || "Could not read the backup.",
                );
              } finally {
                e.target.value = "";
              }
            }}
          />
          {pending && (
            <div className="import-preview">
              <h3>Merge this backup?</h3>
              <p>
                {pending.attempts.length} attempts · {pending.sessions.length}{" "}
                sessions. Existing records are kept; matching IDs are included
                once.
              </p>
              <div className="settings-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    update((p) => mergeProgress(p, pending));
                    setPending(null);
                    onNotice("Your backup has been merged.");
                  }}
                >
                  Merge progress
                </button>
                <button
                  className="text-button"
                  onClick={() => setPending(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
        <section className="settings-panel">
          <h2>Your account</h2>
          <p>
            {account
              ? `Signed in as ${account}`
              : "You can study without signing in."}
          </p>
          <p className="sub-copy">
            Progress is currently saved on this device. Cloud progress sync is
            not enabled yet.
          </p>
          {account ? (
            <button
              className="secondary-button"
              onClick={async () => {
                const { getAuth, signOut } = await import("firebase/auth");
                await signOut(getAuth(app));
              }}
            >
              Sign out
            </button>
          ) : (
            <button
              className="secondary-button"
              disabled={busy}
              onClick={login}
            >
              {busy ? "Connecting…" : "Sign in with Google"}
            </button>
          )}
          {authError && (
            <p className="inline-notice" role="status">
              {authError}
            </p>
          )}
        </section>
        <section className="settings-panel">
          <h2>Content, with provenance.</h2>
          <p>
            10 authored lessons · 40 foundation questions · a daily
            current-affairs feed.
          </p>
          <p className="sub-copy">
            The 1,221 OCR records remain outside scored practice. AI-generated
            daily questions remain drafts until reviewed. Current-affairs notes
            carry their original sources.
          </p>
        </section>
      </div>
    </>
  );
}
