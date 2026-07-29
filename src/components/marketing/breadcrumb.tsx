import Link from "next/link";
import { breadcrumbJsonLd, safeJsonLd } from "@/lib/seo";

export function Breadcrumb({
  items,
}: {
  items: readonly { name: string; path: string }[];
}) {
  return (
    <>
      <nav aria-label="パンくず" className="text-sm text-slate-600">
        <ol className="flex min-w-0 flex-wrap items-center gap-2">
          {items.map((item, index) => {
            const current = index === items.length - 1;
            return (
              <li className="flex min-w-0 items-center gap-2" key={item.path}>
                {index > 0 ? <span aria-hidden="true">/</span> : null}
                {current ? (
                  <span
                    aria-current="page"
                    className="max-w-full truncate font-semibold text-slate-900"
                  >
                    {item.name}
                  </span>
                ) : (
                  <Link
                    className="rounded text-blue-700 hover:underline focus-visible:outline-2"
                    href={item.path}
                  >
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <script
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(breadcrumbJsonLd(items)),
        }}
        type="application/ld+json"
      />
    </>
  );
}
