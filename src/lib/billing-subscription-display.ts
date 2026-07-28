export function getSubscriptionPeriodDisplay(cancelAtPeriodEnd: boolean) {
  if (cancelAtPeriodEnd) {
    return {
      badge: "解約予定",
      dateLabel: "利用終了予定日",
      dateSuffix: "に終了予定",
      guidance: "終了日まではPro機能を利用できます",
    } as const;
  }

  return {
    badge: null,
    dateLabel: "次回更新日",
    dateSuffix: "",
    guidance: null,
  } as const;
}
