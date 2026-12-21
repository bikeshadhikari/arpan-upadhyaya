// Default settings, used until the admin saves their own values.
// The site starts under maintenance; turn it off from /admin.
export const DEFAULT_MAINTENANCE = {
  enabled: true,
  title: 'The site is now under maintenance.',
  message: 'We are preparing something new. Please check back soon.',
  note: 'Dr. Arpan Upadhyaya, Kathmandu, Nepal',
  updatedAt: null
};

export const LIMITS = { title: 140, message: 600, note: 160 };
