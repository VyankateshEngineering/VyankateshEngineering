import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // Standard Cloudflare Workers runtime configuration.
  // To enable R2 incremental ISR caching later, add an R2 bucket binding
  // in wrangler.jsonc and pass `incrementalCache: r2IncrementalCache` here.
});
