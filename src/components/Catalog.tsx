import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { countOf, shelves } from '../data/catalog';
import { awsSystemDesign } from '../data/projects';
import { useKept } from '../lib/kept';

/** The contents of aws-system-design. Every name opens its page in the repo. */
export default function Catalog() {
  const [open, setOpen] = useKept('catalog', 0, (kept) => kept in shelves);
  /** It starts with the first few groups, since all 132 services would push the rest away. */
  const [all, setAll] = useKept('catalog-all', false);
  const shelf = shelves[open];
  const more = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    flushSync(() => setAll(!all));
    // Folding the list up can take the button out of view.
    more.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="catalog">
      <fieldset className="catalog__tabs">
        <legend className="sr-only">Show from the repo</legend>
        {shelves.map((item, i) => (
          <label key={item.id}>
            <input
              type="radio"
              name="catalog"
              value={item.id}
              checked={i === open}
              onChange={() => setOpen(i)}
            />
            <span>
              <strong>{countOf(item)}</strong> {item.label}
            </span>
          </label>
        ))}
      </fieldset>
      <div
        key={shelf.id}
        className={`swap catalog__shelf catalog__shelf--${shelf.id} ${all ? 'is-all' : ''}`}
      >
        {shelf.groups.map(({ title, folder, entries }) => (
          <div key={folder}>
            {title && <h4>{title}</h4>}
            <ul>
              {entries.map(([name, slug]) => (
                <li key={slug}>
                  <a href={`${awsSystemDesign.href}/blob/main/docs/${folder}/${slug}.md`}>{name}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {shelf.groups.length > 1 && (
        <button
          type="button"
          className="button catalog__more"
          aria-expanded={all}
          ref={more}
          onClick={toggle}
        >
          {all ? 'Show fewer' : `Show all ${countOf(shelf)} services`}
        </button>
      )}
    </div>
  );
}
