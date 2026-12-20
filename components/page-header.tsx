/** Kein sichtbarer Seitentitel: Wo man ist, zeigt die Navigation. Die Überschrift bleibt für Screenreader. */
export function PageHeader({ title }: { title: string }) {
  return <h1 className="sr-only">{title}</h1>;
}
