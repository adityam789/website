import { useEffect, useRef, useState } from 'react';
import { RQ_PLATFORMS, type RqPlatform } from '../../data/rq';
import { isPhonePlatform, normalizeContact, type RqAnswerInput } from '../../lib/rq/scoring';
import type { DoneKind } from './DoneCard';
import styles from '../../app/rq/rq.module.css';

type Errors = Partial<Record<'nick' | 'plat' | 'contact' | 'note' | 'net', string>>;

type Props = {
  answers: RqAnswerInput[];
  startedAt: string | null;
  getStartToken: () => Promise<string | null>;
  onDone: (kind: DoneKind) => void;
};

/** Contact capture after the result. Only the nickname is required; "Keep it to myself" sends nothing. */
export default function SendForm({ answers, startedAt, getStartToken, onDone }: Props) {
  const [nickname, setNickname] = useState('');
  const [platform, setPlatform] = useState<RqPlatform | ''>('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<'send' | 'anon' | null>(null);
  const shownAt = useRef(0);
  const inFlight = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const nickRef = useRef<HTMLInputElement>(null);
  const platRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const hpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    shownAt.current = Date.now();
    heading.current?.focus({ preventScroll: true });
  }, []);

  const clear = (k: keyof Errors) => setErrors(e => (e[k] ? { ...e, [k]: undefined } : e));

  const phone = platform !== '' && isPhonePlatform(platform);
  const contactLabel = phone ? 'Your number' : platform === 'other' ? 'Where and who (e.g. Hinge: Sam)' : 'Your handle';
  const contactPlaceholder = phone ? '+1 555 123 4567' : platform === 'other' ? 'Hinge: Sam' : '@yourhandle';

  function validate(withContact: boolean) {
    const next: Errors = {};
    let first: HTMLElement | null = null;
    const fail = (k: keyof Errors, msg: string, el: HTMLElement | null) => {
      next[k] = msg;
      if (!first) first = el;
    };
    if (!nickname.trim()) fail('nick', 'Give me something to call you.', nickRef.current);
    let value: string | null = null;
    if (withContact) {
      if (!platform) fail('plat', 'Pick where I should reach you, or send without contact.', platRef.current);
      else {
        value = normalizeContact(platform, contact);
        if (!value) {
          fail('contact',
            phone ? "That number looks off. Include the country code if you're outside the US."
              : platform === 'other' ? 'Add where and who, like Hinge: Sam.'
                : 'That handle looks off. Letters, numbers, dots, dashes, and underscores only.',
            contactRef.current);
        }
      }
    }
    if (note.length > 500) fail('note', 'Keep it under 500 characters. Save some mystery.', noteRef.current);
    setErrors(next);
    if (first) {
      (first as HTMLElement).focus();
      return null;
    }
    return { contact: withContact && platform && value ? { platform, value } : null };
  }

  async function submit(withContact: boolean) {
    if (inFlight.current) return;
    setErrors({});
    const v = validate(withContact);
    if (!v) return;
    inFlight.current = true;
    setBusy(withContact ? 'send' : 'anon');
    try {
      const startToken = await getStartToken();
      const res = await fetch('/api/rq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nickname: nickname.trim(),
          contact: v.contact,
          note: note.trim(),
          answers,
          startedAt,
          submittedAt: new Date().toISOString(),
          formMs: Date.now() - shownAt.current,
          startToken,
          website: hpRef.current?.value ?? '',
        }),
      });
      if (res.status === 429) throw new Error('rate');
      if (!res.ok) throw new Error('net');
      onDone(withContact ? 'sent' : 'anon');
    } catch (err) {
      inFlight.current = false;
      setBusy(null);
      setErrors({
        net: err instanceof Error && err.message === 'rate'
          ? 'Whoa, a lot of sends. Give it a few minutes.'
          : "That didn't send. Your answers are still here, so try again.",
      });
    }
  }

  return (
    <>
      <h2 ref={heading} className={`${styles.display} ${styles.displaySm}`} tabIndex={-1}>Slide into the <em>credits</em></h2>
      <p className={styles.soft} style={{ marginTop: 10 }}>
        Send me your answers and our first-date plan, and I&apos;ll know what to text you about. Everything but your name is optional.
      </p>
      <form noValidate onSubmit={e => { e.preventDefault(); submit(true); }}>
        <label htmlFor="rq-nick" className={styles.label}>What should I call you?</label>
        <input
          ref={nickRef} id="rq-nick" type="text" className={styles.input} maxLength={40} placeholder="Sam"
          autoComplete="nickname" aria-describedby="rq-e-nick" aria-invalid={!!errors.nick || undefined}
          value={nickname} onChange={e => { setNickname(e.target.value); clear('nick'); }}
        />
        <p className={styles.err} id="rq-e-nick" role="alert">{errors.nick ?? ''}</p>

        <fieldset className={styles.fieldset} aria-describedby="rq-e-plat">
          <legend className={styles.legend}>Where should I slide in? <span className={styles.optional}>(optional)</span></legend>
          <div className={styles.chips}>
            {RQ_PLATFORMS.map((p, i) => (
              <label key={p.value} className={styles.chip}>
                <input
                  ref={i === 0 ? platRef : undefined} type="radio" name="rq-plat" value={p.value}
                  checked={platform === p.value}
                  onChange={() => { setPlatform(p.value); clear('plat'); clear('contact'); }}
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>
        <p className={styles.err} id="rq-e-plat" role="alert">{errors.plat ?? ''}</p>

        {platform && (
          <div>
            <label htmlFor="rq-contact" className={styles.label}>{contactLabel}</label>
            <input
              ref={contactRef} id="rq-contact" className={styles.input} maxLength={60}
              type={phone ? 'tel' : 'text'} inputMode={phone ? 'tel' : 'text'} autoComplete={phone ? 'tel' : 'off'}
              placeholder={contactPlaceholder} aria-describedby="rq-c-hint rq-e-contact" aria-invalid={!!errors.contact || undefined}
              value={contact} onChange={e => { setContact(e.target.value); clear('contact'); }}
            />
            <p className={styles.hint} id="rq-c-hint">{phone ? "Only if you're comfortable. A handle works just as well." : ''}</p>
            <p className={styles.err} id="rq-e-contact" role="alert">{errors.contact ?? ''}</p>
          </div>
        )}

        <label htmlFor="rq-note" className={styles.label}>
          Something a profile can&apos;t tell me about you <span className={styles.optional}>(optional)</span>
        </label>
        <textarea
          ref={noteRef} id="rq-note" className={`${styles.input} ${styles.textarea}`} maxLength={600}
          placeholder="I can parallel park on the first try." aria-describedby="rq-e-note" aria-invalid={!!errors.note || undefined}
          value={note} onChange={e => { setNote(e.target.value); clear('note'); }}
        />
        <p className={styles.err} id="rq-e-note" role="alert">{errors.note ?? ''}</p>

        <div className={styles.hp} aria-hidden="true">
          <label htmlFor="rq-website">Website</label>
          <input ref={hpRef} type="text" id="rq-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <p className={styles.trust}>This goes only to Aditya. Never shared, never sold, deleted if you ask.</p>
        <details className={styles.details}>
          <summary>What happens to this?</summary>
          <ul>
            <li>Sent: your nickname, your quiz answers (including anything you wrote yourself), the date plan, and (only if you add them) a handle or number and your note.</li>
            <li>Why: so Aditya can read your answers and, if you want, reach out.</li>
            <li>Not used for ads, never sold, never shared. No trackers on this page.</li>
            <li>Goes straight to Aditya&apos;s inbox and nowhere else. Want it gone? Message &quot;delete my rq&quot; and it&apos;s deleted.</li>
          </ul>
        </details>
        <div className={styles.stack}>
          <button type="submit" className={`${styles.btn} ${styles.primary} ${styles.block}`} aria-busy={busy === 'send' || undefined}>
            {busy === 'send' ? 'Sending…' : 'Send it'}
          </button>
          <button type="button" className={`${styles.btn} ${styles.block}`} aria-busy={busy === 'anon' || undefined} onClick={() => submit(false)}>
            {busy === 'anon' ? 'Sending…' : 'Send without contact'}
          </button>
          <button type="button" className={styles.link} onClick={() => onDone('private')}>Keep it to myself</button>
        </div>
        <p className={`${styles.err} ${styles.errCenter}`} role="alert">{errors.net ?? ''}</p>
      </form>
    </>
  );
}
