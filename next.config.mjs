const workers = process.env.FURNITURE_WORKERS_BUILD === "1";

export default {
  ...(workers ? { output: "standalone" } : {}),
  env: { FURNITURE_WORKERS_BUILD: workers ? "1" : "0" },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  outputFileTracingExcludes: { "/*": ["./.store/**/*", "./.orders/**/*"] },
};
