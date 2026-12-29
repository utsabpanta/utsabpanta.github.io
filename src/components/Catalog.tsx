import { countOf, shelves } from '../data/catalog';
import { awsSystemDesign } from '../data/projects';
import { useKept } from '../lib/kept';

/** The contents of aws-system-design. A count opens its list, and every name opens its page. */
export default function Catalog() {
  const [open, setOpen] = useKept<string>(
    'catalog',
    '',
    (kept) => !kept || shelves.some(({ id }) => id === kept)
  );
  const shelf = shelves.find(({ id }) => id === open);

  return (
    <div className="catalog">
      <div className="catalog__counts" role="group" aria-label="What is in the repo">
        {shelves.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-expanded={item === shelf}
            aria-controls="catalog-shelf"
            onClick={() => setOpen(item === shelf ? '' : item.id)}
          >
            <strong>{countOf(item)}</strong> {item.label}
          </button>
        ))}
      </div>
      <div id="catalog-shelf" hidden={!shelf}>
        {shelf && (
          <div key={shelf.id} className={`swap catalog__shelf catalog__shelf--${shelf.id}`}>
            {shelf.groups.map(({ title, folder, entries }) => (
              <div key={folder}>
                {title && <h4>{title}</h4>}
                <ul>
                  {entries.map(([name, slug, retired]) => (
                    <li key={slug}>
                      <a href={`${awsSystemDesign.href}/blob/main/docs/${folder}/${slug}.md`}>
                        {name}
                      </a>
                      {retired && ' (retired by AWS)'}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
