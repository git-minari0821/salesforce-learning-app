"use client";

import { useState } from "react";
import Link from "next/link";
import { FileUp, LoaderCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage } from "@/components/ui/status-message";
import { useToast } from "@/components/ui/toast";

type Preview = {
  rowCount: number;
  validCount: number;
  errorRowCount: number;
  errors: { line: number; field: string; message: string }[];
};

export function CsvImportManager() {
  const toast = useToast();
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [pending, setPending] = useState<"preview" | "import" | null>(null);
  const [error, setError] = useState("");
  const [savedCount, setSavedCount] = useState<number>();

  async function request(path: "preview" | "import", mode?: string) {
    if (!file || pending) return;
    setPending(path);
    setError("");
    const form = new FormData();
    form.set("file", file);
    if (mode) form.set("mode", mode);
    try {
      const response = await fetch(`/api/admin/csv/${path}`, {
        method: "POST",
        body: form,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(csvError(body.error));
      if (path === "preview") {
        setPreview(body);
        setSavedCount(undefined);
        toast("CSVを検証しました");
      } else {
        setSavedCount(body.savedCount);
        toast(`${body.savedCount}件を登録しました`);
        setPreview((current) =>
          current
            ? { ...current, errors: body.errors ?? current.errors }
            : current,
        );
      }
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "CSV処理に失敗しました";
      setError(message);
      toast(message, "error");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="rounded-xl border bg-white p-4">
        <label className="block text-sm font-medium">
          CSVファイル（UTF-8、最大5MB・1000行）
          <input
            type="file"
            accept=".csv,text/csv"
            className="mt-2 block min-h-11 w-full rounded-lg border p-2"
            onChange={(event) => {
              setFile(event.target.files?.[0]);
              setPreview(undefined);
              setSavedCount(undefined);
            }}
          />
        </label>
        <Button
          type="button"
          className="mt-4 h-11 w-full sm:w-auto"
          disabled={!file || Boolean(pending)}
          onClick={() => request("preview")}
        >
          {pending === "preview" ? (
            <>
              <LoaderCircle className="animate-spin" />
              検証中…
            </>
          ) : (
            <>
              <FileUp />
              アップロードしてプレビュー
            </>
          )}
        </Button>
      </section>
      {error && <StatusMessage type="error">{error}</StatusMessage>}
      {!preview && (
        <EmptyState
          title="CSVが選択されていません"
          description="テンプレートを使ってCSVを作成し、アップロードしてください。"
        />
      )}
      {preview && (
        <section className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            <Count label="全行" value={preview.rowCount} />
            <Count label="正常" value={preview.validCount} />
            <Count label="エラー行" value={preview.errorRowCount} />
          </div>
          {preview.errors.length > 0 && (
            <div className="max-h-80 overflow-auto rounded-xl border">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="sticky top-0 bg-gray-100">
                  <tr>
                    <th className="p-3">行</th>
                    <th className="p-3">項目</th>
                    <th className="p-3">内容</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.errors.map((item, index) => (
                    <tr
                      key={`${item.line}-${item.field}-${index}`}
                      className="border-t"
                    >
                      <td className="p-3">{item.line}</td>
                      <td className="p-3">{item.field}</td>
                      <td className="p-3 text-red-700">{item.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              type="button"
              className="h-12"
              disabled={!preview.validCount || Boolean(pending)}
              onClick={() => request("import", "VALID_ONLY")}
            >
              {pending === "import" ? "登録中…" : "正常行だけ登録"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-12"
              disabled={!preview.validCount || Boolean(pending)}
              onClick={() => request("import", "ATOMIC")}
            >
              エラー時は全件ロールバック
            </Button>
          </div>
        </section>
      )}
      {savedCount !== undefined && (
        <StatusMessage type="success">
          {savedCount}件の登録が完了しました。{" "}
          <Link className="underline" href="/admin/questions">
            問題一覧へ移動
          </Link>
        </StatusMessage>
      )}
      <a
        className={buttonVariants({
          variant: "outline",
          className: "min-h-11",
        })}
        href="/api/admin/csv/template"
      >
        CSVテンプレートをダウンロード
      </a>
    </div>
  );
}
function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-white p-3 text-center">
      <p className="text-xs text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </div>
  );
}
function csvError(code: string) {
  return (
    (
      {
        CSV_FILE_TOO_LARGE: "ファイルは5MB以下にしてください",
        CSV_ROW_LIMIT_EXCEEDED: "データ行は1000行以下にしてください",
        CSV_ENCODING_INVALID: "UTF-8のCSVを指定してください",
        CSV_MIME_INVALID: "CSV形式の内容を指定してください",
      } as Record<string, string>
    )[code] ??
    code ??
    "CSV処理に失敗しました"
  );
}
