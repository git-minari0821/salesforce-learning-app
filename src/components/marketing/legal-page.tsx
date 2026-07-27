export function LegalPage({
  title,
  lead,
  sections,
}: {
  title: string;
  lead: string;
  sections: readonly (readonly [string, string])[];
}) {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-12 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-3xl border bg-white p-6 shadow-sm sm:p-10">
        <p className="text-sm font-bold text-blue-700">Legal information</p>
        <h1 className="mt-2 text-3xl font-black">{title}</h1>
        <p className="mt-4 leading-7 text-slate-600">{lead}</p>
        <div className="mt-8 space-y-8">
          {sections.map(([heading, body]) => (
            <section key={heading}>
              <h2 className="text-lg font-bold">{heading}</h2>
              <p className="mt-2 text-sm leading-7 whitespace-pre-line text-slate-600">
                {body}
              </p>
            </section>
          ))}
        </div>
        <p className="mt-10 rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          本ページは正式販売開始前のドラフトです。提供開始前に専門家による確認を行います。
        </p>
      </article>
    </main>
  );
}
