// The sections of the page, by the id a link points to, in the order they are drawn
export const SECTIONS = ['information', 'technologies', 'experience', 'projects', 'training', 'about'] as const;

// The ones the menu links to: all but the first, which is where the page starts
export const LINKED_SECTIONS = SECTIONS.filter((id) => id !== 'information');

export type SectionId = (typeof SECTIONS)[number];

// Every other section has a grey background, so it comes from the place in the list and a new
// section does not need the others to be changed. The first one has none.
export const hasGreyBackground = (id: SectionId): boolean => SECTIONS.indexOf(id) % 2 === 1;
