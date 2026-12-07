import 'fake-indexeddb/auto';

// Ensure Web Crypto is available (Node 18+ exposes globalThis.crypto).
if (!globalThis.crypto) {
  // @ts-expect-error node fallback
  globalThis.crypto = require('node:crypto').webcrypto;
}