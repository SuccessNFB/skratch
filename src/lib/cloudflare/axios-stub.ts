/**
 * Cloudflare demo build only: axios is only used by the Unipile service,
 * which is stubbed in the demo build.
 */
function unavailable(): never {
  throw new Error("HTTP integration client is not available in the Cloudflare demo build.");
}

const callable = new Proxy(function axiosStub() {}, {
  get() {
    return callable;
  },
  apply() {
    unavailable();
  },
  construct() {
    unavailable();
  },
});

export default callable;
