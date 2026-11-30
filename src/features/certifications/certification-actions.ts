/**
 * 資格詳細ページの学習導線（演習・復習・不正解・模試）。
 * 一覧ページからボタンを外したので、ここが各学習モードの入口になる。
 * 未ログイン時はログイン後に同じ画面へ戻すリンクにする（認可はリンク先で再検証される）。
 */

export type CertificationAction = {
  key: "practice" | "review" | "incorrect" | "mock";
  label: "演習" | "復習" | "不正解" | "模試";
  href: string;
  disabled: boolean;
};

export const loginHref = (destination: string) =>
  `/login?callbackUrl=${encodeURIComponent(destination)}`;

export function buildCertificationActions({
  certificationId,
  isAuthenticated,
  mockExamEnabled,
  hasQuestions,
}: {
  certificationId: string;
  isAuthenticated: boolean;
  mockExamEnabled: boolean;
  hasQuestions: boolean;
}): CertificationAction[] {
  const id = encodeURIComponent(certificationId);
  const guard = (path: string) => (isAuthenticated ? path : loginHref(path));
  return [
    {
      key: "practice",
      label: "演習",
      href: guard(`/practice/setup?certificationId=${id}&target=ALL`),
      disabled: !hasQuestions,
    },
    {
      key: "review",
      label: "復習",
      href: guard(`/review?certificationId=${id}`),
      disabled: !hasQuestions,
    },
    {
      key: "incorrect",
      label: "不正解",
      href: guard(`/practice/setup?certificationId=${id}&target=INCORRECT`),
      disabled: !hasQuestions,
    },
    {
      key: "mock",
      label: "模試",
      // 模試ページは ?certificationId= で開始確認ダイアログを開く
      href: guard(`/mock-exams?certificationId=${id}`),
      disabled: !hasQuestions || !mockExamEnabled,
    },
  ];
}
