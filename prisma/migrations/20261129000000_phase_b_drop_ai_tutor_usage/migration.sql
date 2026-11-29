-- Phase B: ユーザー向けAIチューター削除に伴い、利用量テーブルを削除する（オーナー承認 2026-11-29）。
-- 外部キーとインデックスはテーブルと一緒に削除される。
DROP TABLE IF EXISTS "AiTutorUsage";
