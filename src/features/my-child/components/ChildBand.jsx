import { ShieldIcon } from '@/shared/components/icons';
import { initials } from '@/shared/lib/format';
import { firstName, therapyShort, toneClass } from '@/shared/lib/therapy';

/** White band under the top bar: child, age, centre, therapies, privacy note and the child switcher. */
export default function ChildBand({ child, siblings, noun, onSwitch }) {
  const { centre } = child;

  return (
    <section className="mc-band">
      <div className="cg-container mc-band__inner">
        <span className="mc-band__avatar" aria-hidden="true">{initials(child.name)}</span>

        <div className="mc-band__text">
          <h1 className="mc-band__title">{firstName(child.name)}&apos;s {noun}</h1>
          <div className="mc-band__tags">
            <span className="mc-band__meta">
              {child.age} yrs{centre ? ` · ${centre.name}` : ''} ·
            </span>
            {child.therapies.length > 0
              ? child.therapies.map((t) => (
                <span key={t} className={`pill pill--tone ${toneClass(t)}`}>{therapyShort(t)}</span>
              ))
              : <span className="pill pill--warning">{child.status}</span>}
          </div>
        </div>

        <div className="mc-band__side">
          {siblings.length > 1 && (
            <div className="mc-switch" role="group" aria-label="Choose child">
              {siblings.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="mc-switch__item"
                  aria-pressed={s.id === child.id}
                  onClick={() => onSwitch(s.id)}
                >
                  {firstName(s.name)}
                </button>
              ))}
            </div>
          )}
          <p className="mc-band__private">
            <ShieldIcon size={16} /> Only you and the care team can see these
          </p>
        </div>
      </div>
    </section>
  );
}
