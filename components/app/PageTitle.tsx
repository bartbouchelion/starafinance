/** Heading block used at the top of each app page. */
export function PageTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-7">
      <h1 className="text-[28px]">{title}</h1>
      {subtitle ? <p className="mt-1 text-[15px] text-muted">{subtitle}</p> : null}
    </div>
  );
}
