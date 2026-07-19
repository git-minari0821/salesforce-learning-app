"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function FavoriteButton({
  questionId,
  initialFavorite,
  onRemoved,
}: {
  questionId: string;
  initialFavorite: boolean;
  onRemoved?: () => void;
}) {
  const [favorite, setFavorite] = useState(initialFavorite);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const toast = useToast();
  async function toggle() {
    setPending(true);
    setError(false);
    const response = await fetch(`/api/questions/${questionId}/favorite`, {
      method: favorite ? "DELETE" : "PUT",
    });
    if (!response.ok) {
      setError(true);
      toast("お気に入りを更新できませんでした", "error");
      setPending(false);
      return;
    }
    const body = await response.json();
    setFavorite(body.isFavorite);
    toast(
      body.isFavorite ? "お気に入りに登録しました" : "お気に入りを解除しました",
    );
    setPending(false);
    if (!body.isFavorite) onRemoved?.();
  }
  return (
    <div>
      <Button
        type="button"
        variant={favorite ? "secondary" : "outline"}
        className="h-11 min-w-32"
        disabled={pending}
        aria-pressed={favorite}
        onClick={toggle}
      >
        <Heart className={favorite ? "fill-rose-600 text-rose-600" : ""} />
        {favorite ? "お気に入り済み" : "お気に入り"}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-700">
          更新できませんでした
        </p>
      )}
    </div>
  );
}
