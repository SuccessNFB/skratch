/**
 * Cloudflare demo build only: the real `googleapis` package is ~206 MB and
 * would push the Worker bundle far past Cloudflare's size limit. The public
 * demo is read-only and never calls Google APIs; any code path that tries
 * fails with a clear message instead of loading the package.
 */
function unavailable(): never {
  throw new Error("Google integrations are not available in the Cloudflare demo build.");
}

const callable = new Proxy(function googleApiStub() {}, {
  get(_target, prop) {
    if (prop === "then") return undefined;
    return callable;
  },
  apply() {
    unavailable();
  },
  construct() {
    unavailable();
  },
});

export const google = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === "then") return undefined;
      return callable;
    },
  },
);
