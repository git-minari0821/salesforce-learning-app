"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";

export function CsvExportSelector({
  items,
  query,
}: {
  items: { id: string; text: string }[];
  query: string;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <details className="rounded-xl border bg-white p-4">
      <summary className="min-h-11 cursor-pointer font-semibold">
        CSVエクスポート
      </summary>
      <div className="mt-3 flex flex-wrap gap-3">
        <a
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11",
          })}
          href={`/api/admin/csv/export${query}`}
        >
          現在の検索・フィルタ結果を出力
        </a>
        <a
          aria-disabled={!selected.length}
          className={buttonVariants({
            variant: "outline",
            className: !selected.length
              ? "pointer-events-none min-h-11 opacity-50"
              : "min-h-11",
          })}
          href={`/api/admin/csv/export?ids=${selected.join(",")}`}
        >
          選択した{selected.length}件を出力
        </a>
      </div>
      <div className="mt-3 max-h-56 space-y-1 overflow-auto">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex min-h-11 items-center gap-2 rounded-lg px-2 hover:bg-gray-50"
          >
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={(event) =>
                setSelected((current) =>
                  event.target.checked
                    ? [...current, item.id]
                    : current.filter((id) => id !== item.id),
                )
              }
            />
            <span className="line-clamp-1 text-sm">{item.text}</span>
          </label>
        ))}
      </div>
    </details>
  );
}
