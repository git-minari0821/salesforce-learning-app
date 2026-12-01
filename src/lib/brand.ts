/**
 * サービス名・説明文の正本。表示名を変えるときはここだけを変更する。
 *
 * サービス名は「トケル」（2026-11-29 決定。同日の「CertLab」は撤回）。
 * 表示名の切り替えはオーナー指示で 2026-12-01 に前倒しした。ドメイン（tokeru.dev 予定）の
 * 取得・接続は後の段階で行うため、URL は現行のまま（CLAUDE.md §1, §10 / DECISIONS.md）。
 */
export const APP_NAME = "トケル";
/** ヘッダーの狭い画面用の短縮名。 */
export const APP_SHORT_NAME = "トケル";
/**
 * ラテン文字表記。日本語フォントを読み込まない OG 画像（next/og）や
 * 英語表記が必要な箇所で使う。
 */
export const APP_NAME_LATIN = "Tokeru";
/** タイトルの既定サフィックス（「トケル | IT資格対策」）。 */
export const APP_TAGLINE = "IT資格対策";
/** 対応ベンダーの列挙（説明文・免責文で使う）。 */
export const SUPPORTED_VENDORS_TEXT =
  "Salesforce・AWS・Azure・Google Cloud・OutSystemsなど";
/** サービス説明文（meta description・manifest・JSON-LD の既定値）。 */
export const APP_DESCRIPTION = `オリジナル問題、模試、復習、学習分析で、${SUPPORTED_VENDORS_TEXT}のIT資格学習を支援する非公式サービスです。各資格の提供元とは関係ありません。`;
/** Pro プランの表示名。 */
export const PRO_PLAN_NAME = `${APP_NAME} Pro`;
