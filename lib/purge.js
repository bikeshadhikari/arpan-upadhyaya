// After an admin save: drop the cached data and pages so visitors see the change now.
import { revalidatePath, revalidateTag } from 'next/cache';
import { SITE_TAG } from './view.js';

export function purgeSite() {
  try {
    revalidateTag(SITE_TAG, { expire: 0 });
    revalidatePath('/', 'layout');
  } catch {}
}
