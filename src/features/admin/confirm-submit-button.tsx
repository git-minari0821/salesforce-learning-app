"use client";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
export function ConfirmSubmitButton({ label = "削除" }: { label?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="destructive"
      className="h-11"
      disabled={pending}
      onClick={(event) => {
        if (
          !window.confirm(
            `${label}してもよろしいですか？この操作は取り消せません。`,
          )
        )
          event.preventDefault();
      }}
    >
      {pending ? "処理中…" : label}
    </Button>
  );
}
