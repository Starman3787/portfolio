type Entry = { title: string; url: string; items: Entry[] }

const flatten = (items: Entry[]): Entry[] => items.flatMap((i) => [i, ...flatten(i.items)])

// The velite config only puts ### headings in the toc, so this lists chapters.
export function Contents({ toc }: { toc: Entry[] }) {
  return (
    <ul className="toc">
      {flatten(toc).map((e) => (
        <li key={e.url}>
          <a href={e.url}>{e.title}</a>
        </li>
      ))}
    </ul>
  )
}
