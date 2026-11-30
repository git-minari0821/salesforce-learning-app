"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  CircleX,
  Clock3,
  FileQuestion,
  GraduationCap,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { isFreePlanCertification } from "@/lib/billing";
import { cn } from "@/lib/utils";
import {
  ALL,
  filterPortalItems,
  groupPortalItems,
  listPortalCategories,
  listPortalVendors,
  resolveInitialVendor,
} from "@/features/certifications/portal-filters";

export const CERTIFICATION_LEARNING_ACTIONS = [
  "演習",
  "復習",
  "不正解",
  "模試",
] as const;
export const CERTIFICATION_EXAM_INFO_ACTION = "試験情報を見る";

const loginHref = (destination: string) =>
  `/login?callbackUrl=${encodeURIComponent(destination)}`;

export type CertificationPortalItem = {
  id: string;
  name: string;
  japaneseName: string | null;
  slug: string;
  description: string | null;
  category: string;
  vendorSlug: string;
  vendorName: string;
  vendorSortOrder: number;
  officialUrl: string | null;
  trailheadUrl: string | null;
  releaseName: string | null;
  updateMemo: string | null;
  showUpdateBadge: boolean;
  outlineVerifiedAt: string | null;
  isPublished: boolean;
  mockExamEnabled: boolean;
  updatedAt: string;
  publishedQuestionCount: number;
  answeredQuestionCount: number;
  examQuestionCount: number | null;
  examDurationMinutes: number | null;
  passingScorePercent: number | null;
  difficultyLevel: number | null;
  recommendedStudyHoursMin: number | null;
  recommendedStudyHoursMax: number | null;
  prerequisiteText: string | null;
  categoryCount: number;
};

const dateLabel = (value: string) =>
  new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));

function ExamInfoDialog({
  item,
  onClose,
}: {
  item: CertificationPortalItem;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="exam-info-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl backdrop:bg-slate-950/55"
    >
      <div className="sticky top-0 flex items-start justify-between gap-4 border-b bg-white p-5">
        <div>
          <p className="text-xs font-bold tracking-wide text-blue-700">
            EXAM INFORMATION
          </p>
          <h2 id="exam-info-title" className="mt-1 text-xl font-bold">
            {item.japaneseName ?? item.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="試験情報を閉じる"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <X className="size-5" />
        </button>
      </div>
      <div className="p-5">
        <dl className="grid gap-x-5 gap-y-4 text-sm sm:grid-cols-2">
          {[
            ["前提資格", item.prerequisiteText ?? "—"],
            [
              "試験問題数",
              item.examQuestionCount ? `${item.examQuestionCount}問` : "—",
            ],
            [
              "制限時間",
              item.examDurationMinutes ? `${item.examDurationMinutes}分` : "—",
            ],
            [
              "合格基準",
              item.passingScorePercent ? `${item.passingScorePercent}%` : "—",
            ],
            ["カテゴリ数", `${item.categoryCount}件`],
            ["対応Release", item.releaseName ?? "—"],
            [
              "最終確認日",
              item.outlineVerifiedAt
                ? dateLabel(item.outlineVerifiedAt)
                : dateLabel(item.updatedAt),
            ],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-1 font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <a
            href={
              item.officialUrl ?? "https://trailhead.salesforce.com/credentials"
            }
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 gap-1",
            })}
          >
            公式試験ガイド
            <ArrowUpRight className="size-4" />
          </a>
          {item.trailheadUrl ? (
            <a
              href={item.trailheadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                className: "min-h-11 gap-1",
              })}
            >
              Trailhead
              <ArrowUpRight className="size-4" />
            </a>
          ) : (
            <span className="flex min-h-11 items-center justify-center rounded-lg border text-sm text-slate-400">
              Trailhead —
            </span>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function CertificationPortal({
  items,
  isAuthenticated,
  initialMockCertificationId,
  initialVendor,
}: {
  items: CertificationPortalItem[];
  mode: "learning" | "mock";
  isAuthenticated: boolean;
  initialMockCertificationId?: string;
  initialVendor?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const vendors = useMemo(() => listPortalVendors(items), [items]);
  const [query, setQuery] = useState("");
  const [vendor, setVendor] = useState(() =>
    resolveInitialVendor(initialVendor, vendors),
  );
  const [category, setCategory] = useState(ALL);
  const categories = useMemo(
    () => listPortalCategories(items, vendor),
    [items, vendor],
  );
  const [examInfo, setExamInfo] = useState<CertificationPortalItem>();
  const [confirming, setConfirming] = useState<
    CertificationPortalItem | undefined
  >(() =>
    items.find(
      (item) =>
        item.id === initialMockCertificationId &&
        item.isPublished &&
        item.mockExamEnabled &&
        item.publishedQuestionCount > 0,
    ),
  );
  const [pending, setPending] = useState(false);
  const [mode, setMode] = useState<
    "FULL" | "QUICK" | "WEAK_CATEGORY" | "UNANSWERED" | "LAST_INCORRECT"
  >("FULL");
  const filtered = useMemo(
    () => filterPortalItems(items, { vendor, category, query }),
    [category, items, query, vendor],
  );
  const groups = groupPortalItems(filtered, vendor);

  async function startMockExam() {
    if (!confirming || pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/mock-exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ certificationId: confirming.id, mode }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error();
      router.push(`/mock-exams/${body.id}`);
    } catch {
      toast(
        "模試を開始できませんでした。時間をおいて再度お試しください。",
        "error",
      );
      setPending(false);
    }
  }

  return (
    <>
      <section className="rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 via-white to-blue-50 p-5 shadow-sm sm:p-7">
        {/*
          検索欄・ベンダー・カテゴリを縦に固定配置する。以前は横2列（右列 auto 幅）で、
          ベンダー切替でカテゴリ数が変わると右列の幅が変わり、検索欄とボタンの位置が動いていた。
          各行は1行固定（はみ出す分は横スクロール）なので、高さも変わらない。
        */}
        <div className="grid gap-4" data-testid="portal-filter-panel">
          <label className="block max-w-2xl">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              資格名で検索
            </span>
            <span className="relative block">
              <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="例: アドミニストレーター、クラウドプラクティショナー、AZ-900"
                className="min-h-12 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-12 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              />
            </span>
          </label>
          <div className="min-w-0 space-y-4">
            {vendors.length > 1 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-slate-700">
                  ベンダー
                </p>
                <div className="flex h-14 max-w-full [scrollbar-width:thin] flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden">
                  {[{ slug: ALL, name: ALL }, ...vendors].map((entry) => (
                    <button
                      key={entry.slug}
                      type="button"
                      onClick={() => {
                        setVendor(entry.slug);
                        setCategory(ALL);
                      }}
                      aria-pressed={vendor === entry.slug}
                      className={cn(
                        "min-h-11 shrink-0 rounded-xl border px-4 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600",
                        vendor === entry.slug
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-sky-50",
                      )}
                    >
                      {entry.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-700">
                カテゴリ
              </p>
              <div className="flex h-14 max-w-full [scrollbar-width:thin] flex-nowrap items-start gap-2 overflow-x-auto overflow-y-hidden">
                {[ALL, ...categories].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    aria-pressed={category === value}
                    className={cn(
                      "min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600",
                      category === value
                        ? "border-blue-700 bg-blue-700 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-sky-50",
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-10 space-y-12">
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`}>
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-blue-700 text-white">
                <GraduationCap className="size-5" />
              </span>
              <div>
                <h2
                  id={`group-${group.key}`}
                  className="text-xl font-bold text-slate-950 sm:text-2xl"
                >
                  {group.title}
                </h2>
                <p className="text-sm text-slate-500">
                  {group.items.length}資格
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
              {group.items.map((item) => {
                const progress = item.publishedQuestionCount
                  ? Math.min(
                      100,
                      Math.round(
                        (item.answeredQuestionCount /
                          item.publishedQuestionCount) *
                          100,
                      ),
                    )
                  : 0;
                const available =
                  item.isPublished && item.publishedQuestionCount > 0;
                return (
                  <article
                    key={item.id}
                    className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-lg"
                  >
                    <div className="h-1.5 bg-gradient-to-r from-blue-700 via-sky-500 to-cyan-400" />
                    <div className="flex flex-1 flex-col p-5">
                      <div
                        className="flex items-start justify-between gap-2"
                        data-card-section="badges"
                      >
                        <div className="flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
                            {vendors.length > 1
                              ? `${item.vendorName} · ${item.category}`
                              : item.category}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-3 py-1 text-xs font-bold",
                              isFreePlanCertification(item.slug)
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-violet-50 text-violet-800",
                            )}
                          >
                            {isFreePlanCertification(item.slug)
                              ? "Free予定"
                              : "Pro予定"}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-bold",
                            available
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-slate-100 text-slate-600",
                          )}
                        >
                          {available ? "公開中" : "Coming Soon"}
                        </span>
                      </div>
                      <div className="mt-3 min-h-8">
                        {item.showUpdateBadge && (
                          <p className="rounded-lg bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-900">
                            更新あり
                            {item.releaseName ? `・${item.releaseName}` : ""}
                          </p>
                        )}
                      </div>
                      <div
                        className="mt-4 flex h-8 items-center"
                        data-card-section="icon"
                      >
                        <BookOpen className="size-7 text-blue-700" />
                      </div>
                      <div className="mt-2" data-card-section="identity">
                        <h3
                          className="line-clamp-3 min-h-[4.5rem] text-lg leading-6 font-bold break-words text-slate-950"
                          title={item.name}
                        >
                          {item.name}
                        </h3>
                        <p
                          className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 font-medium text-slate-600"
                          title={item.japaneseName ?? undefined}
                        >
                          {item.japaneseName && item.japaneseName !== item.name
                            ? item.japaneseName
                            : "—"}
                        </p>
                      </div>
                      <p
                        className="mt-3 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-slate-500"
                        title={item.description ?? undefined}
                        data-card-section="description"
                      >
                        {item.description ?? "—"}
                      </p>
                      <dl
                        className="mt-4 grid grid-cols-2 gap-2 text-sm"
                        data-card-section="availability"
                      >
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                            <FileQuestion className="size-4" /> 問題数
                          </dt>
                          <dd className="mt-1 font-bold">
                            {item.publishedQuestionCount}問
                          </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                          <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Clock3 className="size-4" /> 模試
                          </dt>
                          <dd className="mt-1 font-bold">
                            {item.mockExamEnabled && available
                              ? "対応"
                              : "未対応"}
                          </dd>
                        </div>
                      </dl>
                      <dl
                        className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 p-3 text-xs"
                        data-card-section="details"
                      >
                        <div>
                          <dt className="text-slate-500">難易度</dt>
                          <dd
                            className="mt-1 font-semibold text-amber-500"
                            aria-label={`難易度5段階中${item.difficultyLevel ?? 0}`}
                          >
                            {"★".repeat(item.difficultyLevel ?? 0)}
                            {"☆".repeat(5 - (item.difficultyLevel ?? 0))}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">推奨学習時間</dt>
                          <dd className="mt-1 font-semibold text-slate-800">
                            {item.recommendedStudyHoursMin &&
                            item.recommendedStudyHoursMax
                              ? `${item.recommendedStudyHoursMin}〜${item.recommendedStudyHoursMax}時間`
                              : "—"}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-4" data-card-section="progress">
                        <div className="flex justify-between text-xs font-medium text-slate-600">
                          <span>学習進捗</span>
                          <span>{progress}%</span>
                        </div>
                        <div
                          className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                          role="progressbar"
                          aria-label={`${item.name}の学習進捗`}
                          aria-valuenow={progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-700 to-sky-400"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setExamInfo(item)}
                        className="mt-3 min-h-11 self-start rounded-lg px-1 text-sm font-semibold text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        data-card-section="official"
                      >
                        {CERTIFICATION_EXAM_INFO_ACTION}
                      </button>
                      <div
                        className="mt-auto grid shrink-0 grid-cols-2 gap-2 pt-4 sm:grid-cols-4"
                        data-card-section="actions"
                      >
                        {available ? (
                          <>
                            <Link
                              href={
                                isAuthenticated
                                  ? `/practice/setup?certificationId=${item.id}&target=ALL`
                                  : loginHref(
                                      `/practice/setup?certificationId=${item.id}&target=ALL`,
                                    )
                              }
                              className={buttonVariants({
                                className:
                                  "min-h-11 w-full gap-1 px-2 whitespace-nowrap",
                              })}
                            >
                              <BookOpen className="size-4" />
                              演習
                            </Link>
                            <Link
                              href={
                                isAuthenticated
                                  ? `/review?certificationId=${item.id}`
                                  : loginHref(
                                      `/review?certificationId=${item.id}`,
                                    )
                              }
                              className={buttonVariants({
                                variant: "outline",
                                className:
                                  "min-h-11 w-full gap-1 px-2 whitespace-nowrap",
                              })}
                            >
                              <RotateCcw className="size-4" />
                              復習
                            </Link>
                            <Link
                              href={
                                isAuthenticated
                                  ? `/practice/setup?certificationId=${item.id}&target=INCORRECT`
                                  : loginHref(
                                      `/practice/setup?certificationId=${item.id}&target=INCORRECT`,
                                    )
                              }
                              className={buttonVariants({
                                variant: "outline",
                                className:
                                  "min-h-11 w-full gap-1 px-2 whitespace-nowrap",
                              })}
                            >
                              <CircleX className="size-4" />
                              不正解
                            </Link>
                            {isAuthenticated ? (
                              <Button
                                variant="outline"
                                className="min-h-11 w-full gap-1 px-2 whitespace-nowrap"
                                disabled={!item.mockExamEnabled}
                                onClick={() => setConfirming(item)}
                              >
                                <Target className="size-4" />
                                模試
                              </Button>
                            ) : (
                              <Link
                                href={loginHref(
                                  `/mock-exams?certificationId=${item.id}`,
                                )}
                                aria-disabled={!item.mockExamEnabled}
                                className={buttonVariants({
                                  variant: "outline",
                                  className:
                                    "min-h-11 w-full gap-1 px-2 whitespace-nowrap",
                                })}
                              >
                                <Target className="size-4" />
                                模試
                              </Link>
                            )}
                          </>
                        ) : (
                          <div className="col-span-2 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-600 sm:col-span-4">
                            <Sparkles className="size-4" />
                            Coming Soon
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {!groups.length && (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Search className="mx-auto size-8 text-slate-400" />
          <p className="mt-3 font-semibold text-slate-700">
            条件に一致する資格がありません
          </p>
          <button
            type="button"
            className="mt-3 min-h-11 text-sm font-semibold text-blue-700 underline"
            onClick={() => {
              setQuery("");
              setVendor(ALL);
              setCategory(ALL);
            }}
          >
            検索条件をクリア
          </button>
        </div>
      )}

      {examInfo && (
        <ExamInfoDialog
          item={examInfo}
          onClose={() => setExamInfo(undefined)}
        />
      )}

      {confirming && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mock-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <CheckCircle2 className="size-8 text-blue-700" />
            <h2 id="mock-confirm-title" className="mt-3 text-xl font-bold">
              模試を開始しますか？
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {confirming.japaneseName ?? confirming.name}：
              {confirming.examQuestionCount ?? 60}問・
              {confirming.examDurationMinutes ?? 105}分・合格基準
              {confirming.passingScorePercent ?? "—"}%
            </p>
            <fieldset className="mt-4 grid gap-2">
              <legend className="mb-1 text-sm font-semibold">模試モード</legend>
              {[
                ["FULL", "本番模試（60問）"],
                ["QUICK", "クイック模試（20問）"],
                ["WEAK_CATEGORY", "苦手カテゴリ"],
                ["UNANSWERED", "未回答優先"],
                ["LAST_INCORRECT", "直近模試の誤答優先"],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className="flex min-h-11 items-center gap-3 rounded-lg border px-3 text-sm"
                >
                  <input
                    type="radio"
                    name="mock-mode"
                    checked={mode === value}
                    onChange={() => setMode(value as typeof mode)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button
                variant="outline"
                className="min-h-11"
                disabled={pending}
                onClick={() => setConfirming(undefined)}
              >
                キャンセル
              </Button>
              <Button
                className="min-h-11"
                disabled={pending}
                onClick={startMockExam}
              >
                {pending ? "開始中…" : "模試を開始"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
