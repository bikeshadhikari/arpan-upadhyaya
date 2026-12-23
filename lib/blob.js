// Vercel Blob, either kind of store:
//  - older stores give one key, BLOB_READ_WRITE_TOKEN;
//  - newer stores give a store id (named after the store, e.g. ARPAN_MEDIA_STORE_ID) and sign in
//    with the deployment's own Vercel login (OIDC), plus a key to check upload callbacks.
const env = () => globalThis.process?.env || {};
const find = (suffix, test) => {
  const e = env();
  if (e['BLOB' + suffix]) return e['BLOB' + suffix];
  const k = Object.keys(e).find((n) => n.endsWith(suffix) && test(e[n] || ''));
  return k ? e[k] : '';
};
export const blobStoreId = () => find('_STORE_ID', (v) => /^store_/.test(v));
export const blobWebhookKey = () => find('_WEBHOOK_PUBLIC_KEY', (v) => /PUBLIC KEY/.test(v));
// 'token' | 'oidc' | null
export const blobMode = () => (env().BLOB_READ_WRITE_TOKEN ? 'token' : blobStoreId() ? 'oidc' : null);
// options to pass to every server-side Blob call
export const blobOpts = () => (blobMode() === 'oidc' ? { storeId: blobStoreId() } : {});
