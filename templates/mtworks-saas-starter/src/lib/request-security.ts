export class RequestSecurityError extends Error {
  constructor() {
    super("REQUEST_NOT_ALLOWED");
  }
}

export function assertSameOrigin(
  request: Request,
  appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
) {
  const origin = request.headers.get("origin");
  if (process.env.NODE_ENV === "test" && !origin) return;
  if (!origin || new URL(origin).origin !== new URL(appUrl).origin) {
    throw new RequestSecurityError();
  }
}

export function assertSafeOutboundUrl(
  value: string,
  allowedHosts: ReadonlySet<string>,
) {
  const url = new URL(value);
  if (url.protocol !== "https:" || !allowedHosts.has(url.hostname)) {
    throw new RequestSecurityError();
  }
  return url;
}
