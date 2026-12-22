import { Fragment } from 'react';
import { metaParts } from '../lib/view.js';

// Category, label and date, separated by middle dots.
export default function Meta({ w }) {
  return metaParts(w).map((p, i) => (
    <Fragment key={i}>{i > 0 && <> <i>·</i> </>}{p}</Fragment>
  ));
}

export const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const Back = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const PdfIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path d="M12 10v7M9 14l3 3 3-3" strokeLinecap="round" /></g></svg>
);
