export function slugify(str) {
  return str.toLowerCase().replaceAll(' ', '-');
}

export function truncate(str, len) {
  return str.substring(0, len) + '...';
}

export function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function stripHtml(str) {
  let result = '';
  let insideTag = false;

  for (const ch of str) {
    if (ch === '<') {
      insideTag = true;
    } else if (ch === '>') {
      insideTag = false;
    } else if (!insideTag) {
      result += ch;
    }
  }

  return result;
}
