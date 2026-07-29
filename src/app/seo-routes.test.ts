import { afterEach, describe, expect, it } from "vitest";
import manifest from "./manifest";
import robots from "./robots";
import { PUBLIC_SITEMAP_PATHS } from "@/lib/seo";

const originalVercelEnv = process.env.VERCEL_ENV;

afterEach(() => {
  process.env.VERCEL_ENV = originalVercelEnv;
});

describe("SEO routes", () => {
  it("disallows all indexing outside production", () => {
    process.env.VERCEL_ENV = "preview";
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
  });

  it("allows public pages and blocks private routes in production", () => {
    process.env.VERCEL_ENV = "production";
    const value = robots();
    expect(value.sitemap).toContain("/sitemap.xml");
    expect(value.rules).toMatchObject({
      userAgent: "*",
      disallow: expect.arrayContaining(["/admin/", "/api/", "/account/"]),
    });
  });

  it("has unique sitemap paths and excludes private pages", () => {
    const paths = PUBLIC_SITEMAP_PATHS.map(([path]) => path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).not.toContain("/dashboard");
    expect(paths).not.toContain("/login");
  });

  it("provides a valid manifest without a service worker requirement", () => {
    const value = manifest();
    expect(value.start_url).toBe("/");
    expect(value.icons).toHaveLength(1);
    expect(value.display).toBe("standalone");
  });
});
