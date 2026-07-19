import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewSessionForm } from "@/features/review/review-session-form";
import { requireUser } from "@/lib/permissions";
import { listFavorites } from "@/services/favorite-service";

export default async function FavoritesPage() {
  const user = await requireUser();
  const favorites = await listFavorites(user.id);
  const groups = Map.groupBy(
    favorites,
    ({ question }) => question.certification.id,
  );
  return (
    <main className="mx-auto w-full max-w-4xl min-w-0 flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center gap-3">
        <Heart className="size-7 fill-rose-100 text-rose-700" />
        <h1 className="text-2xl font-bold sm:text-3xl">お気に入り</h1>
      </div>
      <p className="text-muted-foreground mt-2 text-sm">
        お気に入りから問題を選んで演習できます。
      </p>
      {favorites.length ? (
        <div className="mt-8 space-y-10">
          {[...groups.values()].map((items) => {
            const certification = items[0].question.certification;
            return (
              <section key={certification.id}>
                <h2 className="mb-3 text-lg font-semibold">
                  {certification.name}
                </h2>
                <ReviewSessionForm
                  key={`FAVORITE-${certification.id}`}
                  certificationId={certification.id}
                  target="FAVORITE"
                  showFavoriteButton
                  items={items.map(({ question }) => ({
                    id: question.id,
                    text: question.questionText,
                    categoryName: question.category.name,
                  }))}
                />
              </section>
            );
          })}
        </div>
      ) : (
        <section className="mt-8 rounded-xl border border-dashed p-8 text-center">
          <Heart className="mx-auto size-8 text-gray-400" />
          <h2 className="mt-3 font-semibold">お気に入りはまだありません</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            問題画面の「お気に入り」ボタンから登録できます。
          </p>
          <Button className="mt-5" render={<Link href="/certifications" />}>
            問題を探す
          </Button>
        </section>
      )}
    </main>
  );
}
