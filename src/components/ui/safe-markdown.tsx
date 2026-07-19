import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code
          key={index}
          className="rounded bg-gray-100 px-1 py-0.5 text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      let safe: URL | undefined;
      try {
        const url = new URL(link[2]);
        if (["http:", "https:"].includes(url.protocol)) safe = url;
      } catch {
        /* unsafe or relative */
      }
      return safe ? (
        <a
          key={index}
          href={safe.toString()}
          target="_blank"
          rel="noreferrer"
          className="break-all text-sky-700 underline"
        >
          {link[1]}
        </a>
      ) : (
        <span key={index}>{link[1]}</span>
      );
    }
    return part;
  });
}

export function SafeMarkdown({ children }: { children: string }) {
  const lines = children.replace(/\r/g, "").split("\n");
  return (
    <div className="space-y-3 text-sm leading-7 break-words sm:text-base">
      {lines.map((line, index) => {
        if (!line.trim()) return <div key={index} className="h-1" />;
        const heading = line.match(/^(#{1,3})\s+(.+)$/);
        if (heading)
          return (
            <h4 key={index} className="pt-1 font-bold">
              {inline(heading[2])}
            </h4>
          );
        const bullet = line.match(/^[-*]\s+(.+)$/);
        if (bullet)
          return (
            <div key={index} className="flex gap-2 pl-2">
              <span aria-hidden="true">•</span>
              <p className="min-w-0">{inline(bullet[1])}</p>
            </div>
          );
        const numbered = line.match(/^(\d+)\.\s+(.+)$/);
        if (numbered)
          return (
            <div key={index} className="flex gap-2 pl-2">
              <span>{numbered[1]}.</span>
              <p className="min-w-0">{inline(numbered[2])}</p>
            </div>
          );
        if (line.startsWith("> "))
          return (
            <blockquote
              key={index}
              className="border-l-4 border-gray-300 pl-3 text-gray-700"
            >
              {inline(line.slice(2))}
            </blockquote>
          );
        return <p key={index}>{inline(line)}</p>;
      })}
    </div>
  );
}
