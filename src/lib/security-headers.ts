/**
 * HTTP セキュリティヘッダーの正本。next.config.ts の headers() から全ルートに付与する。
 *
 * CSP の方針（SECURITY.md「Pre-beta security review」参照）:
 * - 確実に安全な最小ポリシー（frame-ancestors / base-uri / object-src）は常に強制する。
 * - script-src などを含む完全なポリシーは、本番で GA4 / Clarity の動作確認が済むまで
 *   Content-Security-Policy-Report-Only で配信する。確認後は ENFORCE_FULL_CSP を true にする。
 * - Next.js の inline script（RSC payload / hydration）と GA4・Clarity の初期化 inline script のため、
 *   script-src は 'unsafe-inline' を許可する。nonce 方式は全ページを動的レンダリングにし
 *   静的生成・キャッシュを失うため現時点では採用しない。'unsafe-eval' は開発時のみ許可する。
 */

// 2026-12-02: 本番で Cookie 同意後の動作と Google ログインを確認のうえ強制に切り替え（SECURITY.md 参照）。
export const ENFORCE_FULL_CSP = true;

type HeaderEntry = { key: string; value: string };

const GOOGLE_ANALYTICS = [
  "https://www.googletagmanager.com",
  "https://*.google-analytics.com",
  "https://*.analytics.google.com",
];
const CLARITY = ["https://www.clarity.ms", "https://*.clarity.ms", "https://c.bing.com"];
const STRIPE_JS = "https://js.stripe.com";

export function buildContentSecurityPolicy({
  isDev = false,
}: { isDev?: boolean } = {}): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(isDev ? ["'unsafe-eval'"] : []),
      "https://www.googletagmanager.com",
      "https://www.clarity.ms",
      "https://*.clarity.ms",
      STRIPE_JS,
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": [
      "'self'",
      "data:",
      "blob:",
      ...GOOGLE_ANALYTICS,
      ...CLARITY,
      "https://*.stripe.com",
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...GOOGLE_ANALYTICS,
      ...CLARITY,
      "https://api.stripe.com",
      ...(isDev ? ["ws:", "wss:"] : []),
    ],
    "frame-src": [STRIPE_JS, "https://hooks.stripe.com"],
    "worker-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    // Google ログイン（JS 無効時のフォーム POST → 302）と Stripe の遷移を許可する。
    "form-action": [
      "'self'",
      "https://accounts.google.com",
      "https://checkout.stripe.com",
      "https://billing.stripe.com",
    ],
    "frame-ancestors": ["'self'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

/** Report-Only 期間中も強制する、互換性リスクのない最小ポリシー。 */
export const BASELINE_CSP =
  "frame-ancestors 'self'; base-uri 'self'; object-src 'none'";

export const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "autoplay=()",
  "bluetooth=()",
  "camera=()",
  "display-capture=()",
  "geolocation=()",
  "gyroscope=()",
  "hid=()",
  "magnetometer=()",
  "microphone=()",
  "midi=()",
  "payment=()",
  "serial=()",
  "usb=()",
].join(", ");

export function getSecurityHeaders({
  isDev = false,
  enforceFullCsp = ENFORCE_FULL_CSP,
}: { isDev?: boolean; enforceFullCsp?: boolean } = {}): HeaderEntry[] {
  const fullCsp = buildContentSecurityPolicy({ isDev });
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    enforceFullCsp
      ? { key: "Content-Security-Policy", value: fullCsp }
      : { key: "Content-Security-Policy", value: BASELINE_CSP },
    ...(enforceFullCsp
      ? []
      : [{ key: "Content-Security-Policy-Report-Only", value: fullCsp }]),
  ];
}
