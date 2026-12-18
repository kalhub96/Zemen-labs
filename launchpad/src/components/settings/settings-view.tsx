"use client";

import { useState, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useUser, type Prefs } from "@/components/auth/user-provider";
import { api, ApiError } from "@/lib/api";

const card = "rounded-[12px] border bg-card p-5";
const field = "mt-1.5 h-10 w-full rounded-[8px] border bg-background px-3 text-sm";
const noop = () => () => {};

function Status({ msg }: { msg: string }) {
  return (
    <p role="status" className="min-h-4 text-xs text-muted-foreground">
      {msg}
    </p>
  );
}

function Toggle({ label, note, on, onChange }: { label: string; note: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={() => onChange(!on)}
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border transition-colors",
          on ? "border-primary bg-primary" : "bg-raised",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-all",
            on ? "left-[22px]" : "left-0.5",
          )}
        />
      </button>
    </li>
  );
}

export function SettingsView() {
  const { user, reload } = useUser();

  const failure = (err: unknown) => (err instanceof ApiError ? err.message : "Something went wrong. Please try again.");

  // Profile
  const [name, setName] = useState(user.name);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);
  const nameOk = name.trim().length >= 2;

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameOk) return setProfileMsg("Enter at least 2 characters for your name.");
    setProfileBusy(true);
    try {
      await api("/auth/me", { method: "PATCH", body: { name: name.trim() } });
      await reload();
      setProfileMsg("Profile saved");
    } catch (err) {
      setProfileMsg(failure(err));
    } finally {
      setProfileBusy(false);
    }
  };

  // Weekly goal and notifications are saved as one preferences object.
  const [goal, setGoal] = useState(user.prefs.weeklyGoal);
  const [notif, setNotif] = useState(user.prefs.notify);
  const [goalMsg, setGoalMsg] = useState("");
  const [notifMsg, setNotifMsg] = useState("");

  const savePrefs = (prefs: Prefs) => api("/auth/me", { method: "PATCH", body: { prefs } }).then(reload);

  const saveGoal = async () => {
    try {
      await savePrefs({ weeklyGoal: goal, notify: notif });
      setGoalMsg(`Goal set to ${goal} hours a week`);
    } catch (err) {
      setGoalMsg(failure(err));
    }
  };

  const flip = (k: keyof typeof notif) => async (v: boolean) => {
    const before = notif;
    const next = { ...notif, [k]: v };
    setNotif(next); // show the change at once, undo it if saving fails
    try {
      await savePrefs({ weeklyGoal: user.prefs.weeklyGoal, notify: next });
      setNotifMsg("Notification settings saved");
    } catch (err) {
      setNotif(before);
      setNotifMsg(failure(err));
    }
  };

  // Theme
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const themes = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ] as const;

  // Password
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [curErr, setCurErr] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwTouched, setPwTouched] = useState(false);
  const nextOk = next.length >= 8 && /\d/.test(next) && /[A-Za-z]/.test(next);
  const matchOk = next === again;
  const pwOk = cur.length > 0 && nextOk && matchOk;

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwTouched(true);
    setPwMsg("");
    setCurErr("");
    if (!pwOk) return;
    setPwBusy(true);
    try {
      await api("/auth/password", { method: "POST", body: { current: cur, next } });
      setCur("");
      setNext("");
      setAgain("");
      setPwTouched(false);
      setPwMsg("Password changed. Your other devices were signed out.");
    } catch (err) {
      if (err instanceof ApiError && err.message === "Current password is wrong") setCurErr("That is not your current password");
      else setPwMsg(failure(err));
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[760px] space-y-6">
      <section className={card} aria-labelledby="profile-h">
        <h2 id="profile-h" className="text-base font-semibold">Profile</h2>
        <form onSubmit={saveProfile} className="mt-4 space-y-4" noValidate>
          <label className="block">
            <span className="text-sm font-medium">Full name</span>
            <input value={name} onChange={(e) => { setName(e.target.value); setProfileMsg(""); }} aria-invalid={!nameOk} className={field} />
            {!nameOk ? <span className="mt-1 block text-xs text-error">Enter at least 2 characters</span> : null}
          </label>
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input type="email" value={user.email} readOnly aria-describedby="email-note" className={cn(field, "bg-raised text-muted-foreground")} />
            <span id="email-note" className="mt-1 block text-xs text-muted-foreground">Email changes are not available yet.</span>
          </label>
          <div className="flex items-center gap-3">
            <Button type="submit" variant="primary" disabled={profileBusy}>Save profile</Button>
            <Status msg={profileMsg} />
          </div>
        </form>
      </section>

      <section className={card} aria-labelledby="goal-h">
        <h2 id="goal-h" className="text-base font-semibold">Weekly goal</h2>
        <p className="mt-1 text-sm text-muted-foreground">Hours of learning you want to reach each week.</p>
        <div className="mt-4 flex items-center gap-4">
          <input
            type="range"
            min={2}
            max={20}
            value={goal}
            onChange={(e) => { setGoal(Number(e.target.value)); setGoalMsg(""); }}
            aria-label="Weekly goal in hours"
            className="flex-1 accent-[var(--primary)]"
          />
          <span className="w-16 text-right text-sm font-semibold tabular-nums">{goal} hours</span>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="primary" onClick={saveGoal}>Save goal</Button>
          <Status msg={goalMsg} />
        </div>
      </section>

      <section className={card} aria-labelledby="theme-h">
        <h2 id="theme-h" className="text-base font-semibold">Appearance</h2>
        <div role="radiogroup" aria-label="Theme" className="mt-4 grid grid-cols-3 gap-3">
          {themes.map(({ id, label, icon: Icon }) => {
            const active = mounted && theme === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(id)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-[10px] border p-4 text-sm font-medium transition-colors hover:bg-raised",
                  active && "border-primary bg-raised ring-1 ring-primary",
                )}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      <section className={card} aria-labelledby="notif-h">
        <h2 id="notif-h" className="text-base font-semibold">Notifications</h2>
        <ul className="mt-2 divide-y">
          <Toggle label="Streak reminders" note="A nudge when your streak is about to break." on={notif.streak} onChange={flip("streak")} />
          <Toggle label="Club events" note="Sessions, hack nights and RSVPs." on={notif.club} onChange={flip("club")} />
          <Toggle label="Project reviews" note="When a mentor reviews your submission." on={notif.review} onChange={flip("review")} />
          <Toggle label="Weekly digest" note="A summary of your week by email." on={notif.digest} onChange={flip("digest")} />
        </ul>
        <Status msg={notifMsg} />
      </section>

      <section className={card} aria-labelledby="pw-h">
        <h2 id="pw-h" className="text-base font-semibold">Password</h2>
        <form onSubmit={savePassword} className="mt-4 space-y-4" noValidate>
          <label className="block">
            <span className="text-sm font-medium">Current password</span>
            <input type="password" autoComplete="current-password" value={cur} onChange={(e) => { setCur(e.target.value); setPwMsg(""); setCurErr(""); }} aria-invalid={(pwTouched && cur.length === 0) || !!curErr} className={field} />
            {pwTouched && cur.length === 0 ? <span className="mt-1 block text-xs text-error">Enter your current password</span> : curErr ? <span className="mt-1 block text-xs text-error">{curErr}</span> : null}
          </label>
          <div>
            <label className="block">
              <span className="text-sm font-medium">New password</span>
              <input type="password" autoComplete="new-password" value={next} onChange={(e) => { setNext(e.target.value); setPwMsg(""); }} aria-invalid={pwTouched && !nextOk} aria-describedby="pw-rule" className={field} />
            </label>
            <span id="pw-rule" className={cn("mt-1 block text-xs", pwTouched && !nextOk ? "text-error" : "text-muted-foreground")}>
              At least 8 characters with a letter and a number
            </span>
          </div>
          <label className="block">
            <span className="text-sm font-medium">Confirm new password</span>
            <input type="password" autoComplete="new-password" value={again} onChange={(e) => { setAgain(e.target.value); setPwMsg(""); }} aria-invalid={pwTouched && !matchOk} className={field} />
            {pwTouched && !matchOk ? <span className="mt-1 block text-xs text-error">Passwords do not match</span> : null}
          </label>
          <div className="flex items-center gap-3">
            <Button type="submit" variant="primary" disabled={pwBusy}>Change password</Button>
            <Status msg={pwMsg} />
          </div>
        </form>
      </section>
    </div>
  );
}
