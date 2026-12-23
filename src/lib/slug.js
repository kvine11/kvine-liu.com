// An entry's URL id, derived from its title: "Global Research & Consulting"
// becomes "global-research-and-consulting". Used by list ids and deep links.
export function slugify(title) {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
