// Default site content. The admin dashboard saves edits on top of this.
export const DEFAULT_CONTENT = {
  settings: {
    name: 'Arpan Upadhyaya',
    fullName: 'Dr. Arpan Upadhyaya',
    tagline: 'Family business research',
    palette: 'earth',
    // Footer art per colour palette and theme (Settings > Appearance)
    footerArt_earth_light: '/assets/art/foot/earth-light.webp',
    footerArt_earth_dark: '/assets/art/foot/earth-dark.webp',
    footerArt_indigo_light: '/assets/art/foot/indigo-light.webp',
    footerArt_indigo_dark: '/assets/art/foot/indigo-dark.webp',
    defaultTheme: 'light',
    phone: '',
    whatsapp: '',
    email: '',
    location: 'Kathmandu, Nepal',
    linkedin: '', scholar: '', orcid: '', researchgate: '',
    seoTitle: 'Dr. Arpan Upadhyaya | Family business succession research',
    seoDescription: 'Dr. Arpan Upadhyaya researches how family businesses hand on leadership, ownership and identity across generations. PhD in family business succession; Principal, Apollo International College, Kathmandu.',
    footerLine: 'From generation to generation.',
    footerDevanagari: 'पुस्तादेखि पुस्तासम्म'
  },

  menu: [
    { id: 'research', label: 'Research', href: '/#research', enabled: true },
    { id: 'readiness', label: 'Readiness Lens', href: '/#readiness', enabled: true },
    { id: 'about', label: 'About', href: '/#practice', enabled: true },
    { id: 'writing', label: 'Writing', href: '/writing', enabled: true },
    { id: 'engage', label: 'Engage', href: '/#engage', enabled: true },
    { id: 'contact', label: 'Start a conversation', href: '/#contact', enabled: true, button: true }
  ],

  order: ['hero', 'question', 'research', 'study', 'readiness', 'practice', 'writing', 'engage', 'contact'],

  sections: {
    hero: {
      enabled: true,
      line1: 'Some roots',
      line2: 'become trunks.',
      lede: 'Dr. Arpan Upadhyaya studies how family businesses hand on leadership, ownership and identity, so that the next generation can stand on its own.',
      primaryLabel: 'Explore the research', primaryHref: '#research',
      secondaryLabel: 'Try the Readiness Lens', secondaryHref: '#readiness',
      footLine: 'PhD in family business succession. Principal, Apollo International College, Kathmandu'
    },
    question: {
      enabled: true,
      statement: 'Family businesses are not simply economic organisations. They are complex systems in which [family relationships], [ownership], [leadership], [identity], [values] and [business decisions] intersect.',
      centre: 'where succession happens',
      hint: 'Hover over a circle to see what it holds.',
      familyText: 'Relationships, values and identity: who belongs, what is owed, and what is passed on.',
      ownershipText: 'Who holds the shares and the votes, and how ownership moves from one generation to the next.',
      businessText: 'Strategy, management and performance: how the firm competes, earns and grows.',
      centreText: 'Succession is decided where all three overlap. Family, ownership and business have to move together, or the handover stalls.'
    },
    research: {
      enabled: true,
      title: 'Research that grows from one question',
      intro: 'How do family businesses carry leadership, ownership and identity across generations? Four roots, ten lines of inquiry. Hover or tap any of them.',
      areas: [
        { name: 'Succession', topics: [
          { title: 'Succession planning', text: 'Whether, when and how families plan the transfer of leadership and ownership, and what makes a plan hold.' },
          { title: 'Succession readiness', text: 'When is a successor ready, and who decides? The signals families, boards and employees read before a handover.' },
          { title: 'Intergenerational transition', text: 'The years around a handover, when two generations share the business.' }] },
        { name: 'Next-generation leadership', topics: [
          { title: 'Founder and successor relationships', text: 'Trust, mentoring and letting go between the generation that built the business and the one that inherits it.' },
          { title: 'Next-generation leadership', text: 'How successors build legitimacy, competence and commitment of their own.' }] },
        { name: 'Governance', topics: [
          { title: 'Family business governance', text: 'Boards, family councils, shareholder agreements and decision rights that keep family and business in balance.' },
          { title: 'Family and business dynamics', text: 'How relationships, values and identity shape business decisions, and the reverse.' }] },
        { name: 'Continuity and context', topics: [
          { title: 'Family business sustainability', text: 'What lets a family business last beyond one generation: strategy, renewal and stewardship.' },
          { title: 'Family businesses in Nepal', text: 'Family firms in trade, manufacturing, hospitality, education and services: a large and little-studied part of the economy.' },
          { title: 'South Asia and emerging economies', text: 'Succession in cultural and institutional settings that most family business research has not yet covered.' }] }
      ]
    },
    study: {
      enabled: true,
      title: 'The doctoral study, in four questions',
      intro: 'Succession management in family businesses in Nepal.',
      mapTitle: 'Where the valley’s family firms took root',
      mapDefault: 'asan', mapIntro: 'Eight places in the Kathmandu Valley where a trade, a craft or a factory passes from one generation to the next, and where the questions above are lived every day.',
      questions: [
        { title: 'What makes succession hard in family businesses?', text: 'Founder attachment, unclear successors, family tension and the absence of formal plans.' },
        { title: 'Which factors shape whether a family plans its succession?', text: 'Individual, family, organisational and cultural factors, and how they interact in Nepal\'s family businesses.' },
        { title: 'How does culture shape who counts as a legitimate successor?', text: 'Kinship norms, seniority and social expectation, and how they meet professional standards.' },
        { title: 'What helps a handover hold?', text: 'The governance, preparation and timing that let a business outlast one leader.' }
      ]
    },
    readiness: {
      enabled: true,
      title: 'How ready is your family business?',
      intro: 'Move the four sliders. The tree shows the result: roots for governance, a new trunk for the successor, the canopy for the current leader, seeds for continuity.',
      note: 'An indicative self-check, not a diagnosis. Nothing you enter leaves this page.'
    },
    practice: {
      enabled: true,
      portrait: '/assets/img/portrait.webp',
      researcherTitle: 'He studies what families pass on.',
      researcherText: 'His doctoral research examined succession planning and management in family businesses in Nepal. He works on succession, next-generation leadership and governance in family businesses, in South Asia and beyond.',
      principalTitle: 'He practises what he studies.',
      principalText: 'More than ten years in academic leadership, now as Principal of Apollo International College in Kathmandu. Strategy, governance and people are his daily work, not only research topics.',
      roles: [
        { title: 'Researcher', text: 'Succession, next-generation leadership, governance' },
        { title: 'Educator', text: 'Management, leadership and family business' },
        { title: 'Management strategist', text: 'Direction and positioning for organisations' },
        { title: 'Operational strategist and planner', text: 'Turning strategy into systems and people' }
      ],
      milestones: [
        { label: 'Throughout', text: 'Teaching management and leadership', value: 100 },
        { label: '10+ years', text: 'Leadership in academic institutions', value: 82 },
        { label: 'PhD', text: 'Succession management in family businesses, completed after a decade in leadership', value: 58 },
        { label: 'Now', text: 'Principal, Apollo International College', value: 34 }
      ]
    },
    writing: {
      enabled: true,
      title: 'Writing and research',
      intro: 'Research papers, essays and notes on succession and family business.',
      viewAllLabel: 'View all writing and research'
    },
    engage: {
      enabled: true,
      title: 'Four ways to work together',
      intro: 'Choose a route to see what it involves.',
      routes: [
        { title: 'Family business advisory', text: 'Succession planning, governance design and support for founders and successors in family businesses of every size and sector.', points: 'Readiness review\nSuccession and governance plan\nSuccessor development', topic: 'Advisory' },
        { title: 'Research collaboration', text: 'Joint studies on succession, next-generation leadership and governance, including comparative and cross-cultural work across South Asia.', points: 'Co-authored studies\nComparative research\nField access in Nepal', topic: 'Research collaboration' },
        { title: 'Speaking', text: 'Keynotes, panels and workshops on succession, family business and leadership.', points: 'Conferences and forums\nBusiness associations\nUniversity lectures', topic: 'Speaking' },
        { title: 'Executive education', text: 'Programmes for owners, successors and boards of family businesses.', points: 'Successor programmes\nBoard and family workshops\nLeadership development', topic: 'Executive education' }
      ]
    },
    contact: {
      enabled: true,
      line1: 'Let\'s design',
      line2: 'what lasts.',
      intro: 'For advisory, research, speaking or teaching. Messages go straight to Dr. Upadhyaya.',
      topics: 'Advisory\nResearch collaboration\nSpeaking\nExecutive education\nMedia',
      success: 'Thank you. Your message has been received, and Dr. Upadhyaya will reply soon.'
    }
  }
};

// Starting entries for Writing and research. Edit or delete them in the admin.
export const DEFAULT_WRITINGS = [
  {
    id: 'w-doctoral', slug: 'succession-management-in-family-businesses-in-nepal',
    title: 'Succession planning and management in family businesses in Nepal',
    category: 'research', label: 'Doctoral research', priority: 1, published: true, date: '',
    excerpt: 'The core study: how family businesses plan for, and manage, the transfer of leadership between generations, and which individual, family, organisational and cultural factors shape it.',
    body: 'This doctoral study examines how family businesses in Nepal plan for, and manage, the transfer of leadership and ownership from one generation to the next.\n\n## Questions\n\n1. What makes succession hard in family businesses?\n2. Which factors shape whether a family plans its succession?\n3. How does culture shape who counts as a legitimate successor?\n4. What helps a handover hold?',
    pdf: '', pdfName: '', cover: ''
  },
  { id: 'w-factors', slug: 'factors-influencing-succession-planning', title: 'Factors influencing succession planning', category: 'research', label: 'Research stream', priority: 2, published: true, date: '',
    excerpt: 'Individual, family, organisational and cultural factors that make families plan, or postpone, succession.', body: 'Individual, family, organisational and cultural factors that make families plan, or postpone, succession.', pdf: '', pdfName: '', cover: '' },
  { id: 'w-legitimacy', slug: 'successor-readiness-and-legitimacy', title: 'Successor readiness and legitimacy', category: 'research', label: 'Research stream', priority: 3, published: true, date: '',
    excerpt: 'How successors earn acceptance from family, employees and partners, and how readiness is judged.', body: 'How successors earn acceptance from family, employees and partners, and how readiness is judged.', pdf: '', pdfName: '', cover: '' },
  { id: 'w-governance', slug: 'governance-in-family-businesses', title: 'Governance in family businesses', category: 'research', label: 'Research stream', priority: 4, published: true, date: '',
    excerpt: 'Family councils, boards and decision rights that keep family and business in balance.', body: 'Family councils, boards and decision rights that keep family and business in balance.', pdf: '', pdfName: '', cover: '' },
  { id: 'w-crosscultural', slug: 'cross-cultural-views-of-leadership-succession', title: 'Cross-cultural views of leadership succession', category: 'research', label: 'Open to collaboration', priority: null, published: true, date: '',
    excerpt: 'Comparing succession norms across South Asia and other emerging economies.', body: 'Comparing succession norms across South Asia and other emerging economies. Researchers interested in collaboration are welcome to get in touch.', pdf: '', pdfName: '', cover: '' }
];
