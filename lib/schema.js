import { PLACES } from './valley.js';
const VALLEY_OPTIONS = PLACES.map((p, i) => [p.id, `${i + 1}. ${p.name}`]);
// Describes each home section's editable fields. The admin builds its forms from this.
const T = (key, label, extra = {}) => ({ key, label, type: 'text', ...extra });
const A = (key, label, extra = {}) => ({ key, label, type: 'textarea', ...extra });

import { PALETTES, PALETTE_OPTIONS, footerArtKey } from './palettes.js';

export const SECTION_SCHEMA = {
  hero: { label: 'Hero', help: 'The first screen, with the growing banyan tree.', fields: [
    T('line1', 'Headline, line 1'), T('line2', 'Headline, line 2'), A('lede', 'Introduction'),
    T('primaryLabel', 'First button text'), T('primaryHref', 'First button link'),
    T('secondaryLabel', 'Second button text'), T('secondaryHref', 'Second button link'),
    T('footLine', 'Line at the bottom of the hero')] },
  question: { label: 'The question', help: 'Belief statement. Words in [square brackets] are highlighted and move into the three circles (up to six).', fields: [
    A('statement', 'Statement', { rows: 4 }), T('hint', 'Hint under the circles'),
    A('familyText', 'Family circle: what it means', { rows: 2 }), A('ownershipText', 'Ownership circle: what it means', { rows: 2 }),
    A('businessText', 'Business circle: what it means', { rows: 2 }),
    T('centre', 'Label at the centre of the circles'), A('centreText', 'Centre: what it means', { rows: 2 })] },
  research: { label: 'Research areas', help: 'The root network: research areas and their lines of inquiry.', fields: [
    T('title', 'Title'), A('intro', 'Introduction'),
    { key: 'areas', label: 'Research areas', type: 'list', itemLabel: 'name', max: 4, fields: [
      T('name', 'Area name'),
      { key: 'topics', label: 'Lines of inquiry', type: 'list', itemLabel: 'title', max: 4, fields: [T('title', 'Title'), A('text', 'Short description', { rows: 2 })] }] }] },
  study: { label: 'Doctoral study', help: 'The research questions, then the Kathmandu Valley map of family businesses.', fields: [
    T('title', 'Title'), A('intro', 'Introduction', { rows: 2 }),
    T('mapTitle', 'Map: heading'), A('mapIntro', 'Map: introduction', { rows: 2 }),
    { key: 'mapDefault', label: 'Map: place shown first', type: 'select', options: VALLEY_OPTIONS },
    { key: 'questions', label: 'Questions', type: 'list', itemLabel: 'title', max: 8, fields: [T('title', 'Question'), A('text', 'Explanation', { rows: 2 })] }] },
  readiness: { label: 'Readiness Lens', help: 'The interactive tree with four sliders.', fields: [
    T('title', 'Title'), A('intro', 'Introduction'), T('note', 'Small note under the tool')] },
  practice: { label: 'About: researcher and principal', help: 'Portrait, the two roles and the career rings.', fields: [
    { key: 'portrait', label: 'Portrait photo', type: 'image' },
    T('researcherTitle', 'Researcher: heading'), A('researcherText', 'Researcher: text'),
    T('principalTitle', 'Principal: heading'), A('principalText', 'Principal: text'),
    { key: 'roles', label: 'Roles', type: 'list', itemLabel: 'title', max: 6, fields: [T('title', 'Role'), T('text', 'Description')] },
    { key: 'milestones', label: 'Career rings (outer ring first)', type: 'list', itemLabel: 'label', max: 6, fields: [T('label', 'Label (for example Now, PhD)'), T('text', 'Text'), { key: 'value', label: 'How full the ring is (0 to 100)', type: 'number', min: 0, max: 100 }] }] },
  writing: { label: 'Writing and research', help: 'Shows the four highest-priority published items. Manage the items under Writing and research.', fields: [
    T('title', 'Title'), A('intro', 'Introduction', { rows: 2 }), T('viewAllLabel', 'Button to view all')] },
  engage: { label: 'Ways to work together', help: 'The expanding panels.', fields: [
    T('title', 'Title'), T('intro', 'Introduction'),
    { key: 'routes', label: 'Panels', type: 'list', itemLabel: 'title', max: 4, fields: [
      T('title', 'Title'), A('text', 'Text', { rows: 3 }), A('points', 'Points (one per line)', { rows: 3 }), T('topic', 'Contact topic it preselects')] }] },
  contact: { label: 'Contact (summit)', help: 'The closing line and the contact form.', fields: [
    T('line1', 'Closing line 1'), T('line2', 'Closing line 2 (bold)'), A('intro', 'Introduction'),
    A('topics', 'Topics to choose from (one per line)', { rows: 5 }), A('success', 'Message shown after sending', { rows: 2 })] }
};

export const SETTINGS_SCHEMA = [
  { group: 'Identity', fields: [T('name', 'Name in the header'), T('fullName', 'Full name with title'), T('tagline', 'Line under the name')] },
  { group: 'Appearance', fields: [{ key: 'palette', label: 'Colour palette (changes the whole site)', type: 'select', options: PALETTE_OPTIONS }, { key: 'defaultTheme', label: 'Default theme for new visitors', type: 'select', options: [['light', 'Light'], ['dark', 'Dark'], ['system', 'Follow the visitor\'s device']] },
    ...Object.entries(PALETTES).flatMap(([id, p]) => ['light', 'dark'].map((t) => ({ key: footerArtKey(id, t), label: `Footer image: ${p.label.split(' (')[0]}, ${t} theme`, type: 'image', help: 'A wide landscape, about 3:1 (for example 2000 × 667). The top fades into the page and the bottom into the footer, so a plain sky works best.' })))] },
  { group: 'Contact', fields: [T('email', 'Public email (optional)'), T('location', 'Location')] },
  { group: 'Profiles', fields: [T('linkedin', 'LinkedIn URL'), T('scholar', 'Google Scholar URL'), T('orcid', 'ORCID URL'), T('researchgate', 'ResearchGate URL')] },
  { group: 'Search engines', fields: [T('seoTitle', 'Page title'), A('seoDescription', 'Description', { rows: 3 })] },
  { group: 'Footer', fields: [T('footerDevanagari', 'Nepali line'), T('footerLine', 'English line')] }
];
