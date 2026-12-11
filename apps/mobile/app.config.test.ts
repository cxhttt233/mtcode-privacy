import { DEFAULT_HOSTED_APP_URL } from "@t3tools/shared/connectAuth";
import { afterEach, expect, it, vi } from "vite-plus/test";

import appleAppSiteAssociation from "../web/public/.well-known/apple-app-site-association.json";
import assetLinks from "../web/public/.well-known/assetlinks.json";

// Keep config parsing independent of local env files and build credentials.
vi.mock("../../scripts/lib/public-config.ts", () => ({
  loadRepoEnv: () => ({
    APP_VARIANT: process.env.APP_VARIANT,
    T3CODE_APP_NAME: process.env.T3CODE_APP_NAME,
    T3CODE_APP_SLUG: process.env.T3CODE_APP_SLUG,
    T3CODE_APP_SCHEME: process.env.T3CODE_APP_SCHEME,
    T3CODE_ANDROID_PACKAGE: process.env.T3CODE_ANDROID_PACKAGE,
    T3CODE_MOBILE_UPDATES_ENABLED: process.env.T3CODE_MOBILE_UPDATES_ENABLED,
    T3CODE_EAS_PROJECT_ID: process.env.T3CODE_EAS_PROJECT_ID,
    T3CODE_RELAY_URL: process.env.T3CODE_RELAY_URL,
    T3CODE_EXPO_OWNER: process.env.T3CODE_EXPO_OWNER,
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_CLERK_JWT_TEMPLATE: process.env.EXPO_PUBLIC_CLERK_JWT_TEMPLATE,
    EXPO_PUBLIC_OTLP_TRACES_URL: process.env.EXPO_PUBLIC_OTLP_TRACES_URL,
    EXPO_PUBLIC_OTLP_TRACES_DATASET: process.env.EXPO_PUBLIC_OTLP_TRACES_DATASET,
    EXPO_PUBLIC_OTLP_TRACES_TOKEN: process.env.EXPO_PUBLIC_OTLP_TRACES_TOKEN,
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

const CONFIG_ENV_KEYS = [
  "MT_CODE_PRIVACY_BUILD",
  "T3CODE_APP_NAME",
  "T3CODE_APP_SLUG",
  "T3CODE_APP_SCHEME",
  "T3CODE_ANDROID_PACKAGE",
  "T3CODE_MOBILE_UPDATES_ENABLED",
  "T3CODE_EAS_PROJECT_ID",
  "T3CODE_RELAY_URL",
  "T3CODE_EXPO_OWNER",
  "T3CODE_HOSTED_APP_HOST",
  "T3CODE_IOS_BUNDLE_IDENTIFIER",
  "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "EXPO_PUBLIC_CLERK_JWT_TEMPLATE",
  "EXPO_PUBLIC_OTLP_TRACES_URL",
  "EXPO_PUBLIC_OTLP_TRACES_DATASET",
  "EXPO_PUBLIC_OTLP_TRACES_TOKEN",
] as const;

async function loadConfig(variant: string | undefined, env: Record<string, string> = {}) {
  vi.resetModules();
  vi.stubEnv("APP_VARIANT", variant);
  for (const key of CONFIG_ENV_KEYS) {
    vi.stubEnv(key, env[key]);
  }
  return (await import("./app.config.ts")).default;
}

it.each(["prod"])("rejects APP_VARIANT=%j before selecting production IDs", async (value) => {
  await expect(loadConfig(value)).rejects.toThrow(
    "APP_VARIANT must be development, preview, or production.",
  );
});

it.each([
  [undefined, "com.t3tools.t3code"],
  ["production", "com.t3tools.t3code"],
])("keeps the iOS and Android identifiers for APP_VARIANT=%j", async (value, identifier) => {
  const config = await loadConfig(value);
  expect(config.ios?.bundleIdentifier).toBe(identifier);
  expect(config.android?.package).toBe(identifier);
  // Copied thread links open this app only while app.t3.codes lists it.
  const host = new URL(DEFAULT_HOSTED_APP_URL).host;
  expect(config.ios?.associatedDomains).toContain(`applinks:${host}`);
  expect(appleAppSiteAssociation.applinks.details[0]?.appIDs).toContain(
    `${config.ios?.appleTeamId}.${identifier}`,
  );
  expect(config.android?.intentFilters?.[0]?.data).toEqual([
    { scheme: "https", host, pathPrefix: "/threads/" },
  ]);
  expect(assetLinks.map((link) => link.target.package_name)).toContain(identifier);
});


it("builds an independently identified Android privacy companion without T3 cloud services", async () => {
  const config = await loadConfig("production", {
    MT_CODE_PRIVACY_BUILD: "1",
    T3CODE_APP_NAME: "MT Code Privacy",
    T3CODE_APP_SLUG: "mt-code-privacy",
    T3CODE_APP_SCHEME: "mtcodeprivacy",
    T3CODE_ANDROID_PACKAGE: "com.munim.mtcode.privacy",
    T3CODE_MOBILE_UPDATES_ENABLED: "0",
  });

  expect(config.name).toBe("MT Code Privacy");
  expect(config.slug).toBe("mt-code-privacy");
  expect(config.scheme).toBe("mtcodeprivacy");
  expect(config.android?.package).toBe("com.munim.mtcode.privacy");
  expect(config.ios?.bundleIdentifier).toBe("com.munim.mtcode.privacy");
  expect(config.ios?.associatedDomains).toEqual([]);
  expect(config.android?.intentFilters).toBeUndefined();
  expect(config.updates?.enabled).toBe(false);
  expect(config.updates?.checkAutomatically).toBe("NEVER");
  expect(config.updates?.url).toBeUndefined();
  expect(config.owner).toBeUndefined();

  const extra = config.extra as {
    relay?: { url?: string | null };
    clerk?: { publishableKey?: string | null; jwtTemplate?: string | null };
    observability?: { tracesUrl?: string | null; tracesDataset?: string | null; tracesToken?: string | null };
    eas?: { projectId?: string; observe?: { endpointUrl?: string } };
    branding?: { connectProductName?: string; scheme?: string };
  };
  expect(extra.relay?.url).toBeNull();
  expect(extra.clerk?.publishableKey).toBeNull();
  expect(extra.clerk?.jwtTemplate).toBeNull();
  expect(extra.observability?.tracesUrl).toBe("https://observe.invalid");
  expect(extra.observability?.tracesDataset).toBeNull();
  expect(extra.observability?.tracesToken).toBeNull();
  expect(extra.eas?.projectId).toBeUndefined();
  expect(extra.eas?.observe?.endpointUrl).toBe("https://observe.invalid");
  expect(extra.branding?.connectProductName).toBe("Local pairing");
  expect(extra.branding?.scheme).toBe("mtcodeprivacy");
});
