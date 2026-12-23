export function slugify(str) {
  return str.toLowerCase().replace(/ /g, '-');
}

export function truncate(str, len) {
  return str.substring(0, len) + '...';
}

export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function stripHtml(str) {
  // Smell: Weak regex for HTML stripping
  return str.replace(/<[^>]*>/g, '');
}
