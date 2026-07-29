# Service Architecture

```mermaid
flowchart LR
  Browser["Browser"] --> App["Next.js App Router"]
  App --> Auth["Auth.js"]
  App --> Services["Server services"]
  Services --> Prisma["Prisma repositories"]
  Prisma --> DB["PostgreSQL"]
  Services --> Stripe["Stripe Sandbox"]
  Services --> AI["AI provider"]
  Stripe --> Webhook["Signed webhook"]
  Webhook --> Services
```

- `app`: routes、Server Components、Route Handlers
- `components`: presentationと共通state
- `features`: サービスごとの画面・actionを追加する境界
- `services`: 外部連携とtransaction
- `repositories`: DB query
- `lib`: config、security、permission、shared utilities

外部providerのSDKと秘密値はServer Component / Route Handler / serviceの内側に留めます。業務機能は`features`から追加し、汎用層へ特定ドメインの前提を持ち込みません。
