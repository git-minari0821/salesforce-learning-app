"use client";
import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  saveCategoryAction,
  saveCertificationAction,
} from "@/app/admin/actions";
import { StatusMessage } from "@/components/ui/status-message";
import { useToast } from "@/components/ui/toast";
import { useSaveShortcut, useUnsavedChanges } from "@/hooks/use-form-ux";

const field = "h-11 w-full min-w-0 rounded-lg border bg-white px-3";
export function CertificationForm({
  items,
}: {
  items: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    sortOrder: number;
    isPublished: boolean;
    examDurationMinutes: number | null;
    examQuestionCount: number | null;
    passingScorePercent: number | null;
    officialUrl: string | null;
    trailheadUrl: string | null;
    outlineVerifiedAt: Date | null;
    releaseName: string | null;
    updateMemo: string | null;
    showUpdateBadge: boolean;
    mockExamEnabled: boolean;
  }[];
}) {
  const [selected, setSelected] = useState("");
  const [dirty, setDirty] = useState(false);
  const item = items.find(({ id }) => id === selected);
  const isAdministrator = item?.slug === "salesforce-certified-administrator";
  const [state, action, pending] = useActionState(saveCertificationAction, {});
  const toast = useToast();
  useUnsavedChanges(dirty && !pending);
  useSaveShortcut("certification-form");
  useEffect(() => {
    if (state.success) {
      toast(state.success);
    }
  }, [state.noticeId, state.success, toast]);
  return (
    <form
      id="certification-form"
      key={selected}
      action={action}
      onChange={() => setDirty(true)}
      onSubmit={() => setDirty(false)}
      className="grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2"
    >
      <input type="hidden" name="id" value={selected} />
      <label className="text-sm font-medium sm:col-span-2">
        編集対象
        <select
          className={`${field} mt-1`}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">新規作成</option>
          {items.map((value) => (
            <option key={value.id} value={value.id}>
              {value.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        slug
        <input
          className={`${field} mt-1`}
          name="slug"
          defaultValue={item?.slug}
          required
        />
      </label>
      <label className="text-sm font-medium">
        名称
        <input
          className={`${field} mt-1`}
          name="name"
          defaultValue={item?.name}
          required
        />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        説明
        <textarea
          className="mt-1 min-h-24 w-full rounded-lg border p-3"
          name="description"
          defaultValue={item?.description ?? ""}
        />
      </label>
      <label className="text-sm font-medium">
        並び順
        <input
          className={`${field} mt-1`}
          type="number"
          name="sortOrder"
          defaultValue={item?.sortOrder ?? 0}
        />
      </label>
      {isAdministrator ? (
        <fieldset className="grid gap-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4 sm:col-span-2 sm:grid-cols-2">
          <legend className="px-2 font-semibold">Administrator 模試設定</legend>
          <label className="text-sm font-medium">
            問題数
            <input
              className={`${field} mt-1`}
              type="number"
              min={1}
              name="examQuestionCount"
              defaultValue={item.examQuestionCount ?? 60}
              required
            />
          </label>
          <label className="text-sm font-medium">
            制限時間（分）
            <input
              className={`${field} mt-1`}
              type="number"
              min={1}
              name="examDurationMinutes"
              defaultValue={item.examDurationMinutes ?? 105}
              required
            />
          </label>
          <label className="text-sm font-medium">
            合格基準（%）
            <input
              className={`${field} mt-1`}
              type="number"
              min={1}
              max={100}
              name="passingScorePercent"
              defaultValue={item.passingScorePercent ?? 65}
              required
            />
          </label>
          <label className="flex min-h-11 items-center gap-2 self-end">
            <input
              type="checkbox"
              name="mockExamEnabled"
              defaultChecked={item.mockExamEnabled}
            />
            模試を有効化
          </label>
        </fieldset>
      ) : (
        <>
          <input
            type="hidden"
            name="examQuestionCount"
            value={item?.examQuestionCount ?? ""}
          />
          <input
            type="hidden"
            name="examDurationMinutes"
            value={item?.examDurationMinutes ?? ""}
          />
          <input
            type="hidden"
            name="passingScorePercent"
            value={item?.passingScorePercent ?? ""}
          />
          {item?.mockExamEnabled && (
            <input type="hidden" name="mockExamEnabled" value="on" />
          )}
          <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600 sm:col-span-2">
            Phase21の模試設定対象はSalesforce Administratorのみです。
          </p>
        </>
      )}
      <label className="text-sm font-medium">
        出題範囲確認日
        <input
          className={`${field} mt-1`}
          type="date"
          name="outlineVerifiedAt"
          defaultValue={
            item?.outlineVerifiedAt?.toISOString().slice(0, 10) ?? ""
          }
        />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        公式URL
        <input
          className={`${field} mt-1`}
          type="url"
          name="officialUrl"
          defaultValue={item?.officialUrl ?? ""}
        />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        Trailhead URL（未設定なら非表示）
        <input
          className={`${field} mt-1`}
          type="url"
          name="trailheadUrl"
          defaultValue={item?.trailheadUrl ?? ""}
        />
      </label>
      <label className="text-sm font-medium">
        対応リリース名
        <input
          className={`${field} mt-1`}
          name="releaseName"
          maxLength={100}
          defaultValue={item?.releaseName ?? ""}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 self-end">
        <input
          type="checkbox"
          name="showUpdateBadge"
          defaultChecked={item?.showUpdateBadge}
        />
        更新バッジを表示
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        更新メモ
        <textarea
          className="mt-1 min-h-24 w-full rounded-lg border p-3"
          name="updateMemo"
          maxLength={2000}
          defaultValue={item?.updateMemo ?? ""}
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 self-end">
        <input
          type="checkbox"
          name="isPublished"
          defaultChecked={item?.isPublished}
        />
        公開
      </label>
      {state.error && (
        <div className="sm:col-span-2">
          <StatusMessage type="error">{state.error}</StatusMessage>
        </div>
      )}
      <Button className="h-11 sm:col-span-2" disabled={pending}>
        {pending ? "保存中…" : "保存"}
      </Button>
    </form>
  );
}
export function CategoryForm({
  items,
  certifications,
}: {
  items: {
    id: string;
    certificationId: string;
    slug: string;
    name: string;
    description: string | null;
    sortOrder: number;
    isPublished: boolean;
    examWeightPercent: number | null;
    outlineVerifiedAt: Date | null;
  }[];
  certifications: { id: string; name: string }[];
}) {
  const [selected, setSelected] = useState("");
  const [dirty, setDirty] = useState(false);
  const item = items.find(({ id }) => id === selected);
  const [state, action, pending] = useActionState(saveCategoryAction, {});
  const toast = useToast();
  useUnsavedChanges(dirty && !pending);
  useSaveShortcut("category-form");
  useEffect(() => {
    if (state.success) {
      toast(state.success);
    }
  }, [state.noticeId, state.success, toast]);
  return (
    <form
      id="category-form"
      key={selected}
      action={action}
      onChange={() => setDirty(true)}
      onSubmit={() => setDirty(false)}
      className="grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-2"
    >
      <input type="hidden" name="id" value={selected} />
      <label className="text-sm font-medium sm:col-span-2">
        編集対象
        <select
          className={`${field} mt-1`}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">新規作成</option>
          {items.map((value) => (
            <option key={value.id} value={value.id}>
              {value.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        資格
        <select
          className={`${field} mt-1`}
          name="certificationId"
          defaultValue={item?.certificationId}
          required
        >
          <option value="">選択</option>
          {certifications.map((value) => (
            <option key={value.id} value={value.id}>
              {value.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium">
        slug
        <input
          className={`${field} mt-1`}
          name="slug"
          defaultValue={item?.slug}
          required
        />
      </label>
      <label className="text-sm font-medium">
        名称
        <input
          className={`${field} mt-1`}
          name="name"
          defaultValue={item?.name}
          required
        />
      </label>
      <label className="text-sm font-medium sm:col-span-2">
        説明
        <textarea
          className="mt-1 min-h-24 w-full rounded-lg border p-3"
          name="description"
          defaultValue={item?.description ?? ""}
        />
      </label>
      <label className="text-sm font-medium">
        並び順
        <input
          className={`${field} mt-1`}
          type="number"
          name="sortOrder"
          defaultValue={item?.sortOrder ?? 0}
        />
      </label>
      <label className="text-sm font-medium">
        模試出題比率（%）
        <input
          className={`${field} mt-1`}
          type="number"
          min={0}
          max={100}
          name="examWeightPercent"
          defaultValue={item?.examWeightPercent ?? ""}
        />
      </label>
      <label className="text-sm font-medium">
        出題範囲確認日
        <input
          className={`${field} mt-1`}
          type="date"
          name="outlineVerifiedAt"
          defaultValue={
            item?.outlineVerifiedAt?.toISOString().slice(0, 10) ?? ""
          }
        />
      </label>
      <label className="flex min-h-11 items-center gap-2 self-end">
        <input
          type="checkbox"
          name="isPublished"
          defaultChecked={item?.isPublished}
        />
        公開
      </label>
      {state.error && (
        <div className="sm:col-span-2">
          <StatusMessage type="error">{state.error}</StatusMessage>
        </div>
      )}
      <Button className="h-11 sm:col-span-2" disabled={pending}>
        {pending ? "保存中…" : "保存"}
      </Button>
    </form>
  );
}
