/**
 * The in-page anchor for a section heading: the slug a heading's own text
 * derives, the same form the approved copy's jump links target
 * ("…see [Mental math and dictation sprints](#mental-math-and-dictation-sprints)")
 * and QA's anchor probe checks for. The section keeps its content id; the
 * heading carries this one so a visitor's jump lands on the heading itself.
 */
export function headingSectionId(title: string): string {
  return title
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The heading id for a section: its title's slug, unless that is already the
 * section's own id (then the section carries it and the heading needs none).
 */
export function sectionHeadingId(section: {
  id: string;
  title: string;
  anchor?: string;
}): string | undefined {
  // An explicit anchor wins: the approved copy's frozen section ids are the
  // jump-link targets, and a title's slug need not spell the same id.
  const headingId = section.anchor ?? headingSectionId(section.title);
  return headingId && headingId !== section.id ? headingId : undefined;
}
