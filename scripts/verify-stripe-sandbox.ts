import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

async function main() {
  const [{ getStripeClient }, { getStripeSandboxConfig }, billing] =
    await Promise.all([
      import("../src/lib/stripe"),
      import("../src/lib/stripe-config"),
      import("../src/services/stripe-billing-service"),
    ]);
  const config = getStripeSandboxConfig();
  if (!config) {
    console.log(
      JSON.stringify({ configured: false, apiCalled: false, valid: false }),
    );
    return;
  }
  const price = await getStripeClient().prices.retrieve(config.priceId);
  console.log(
    JSON.stringify({
      configured: true,
      testMode: !price.livemode,
      valid: billing.isConfiguredSandboxPrice(price),
    }),
  );
}

void main();
