/** Credits where a text came from. */
export function SourceLink({ href, children }: { href: string; children?: React.ReactNode }) {
  return (
    <a className="underline underline-offset-4 hover:text-nur" href={href}>
      {children}
    </a>
  );
}
