export function formatDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error('Invalid Date input');
  }
  return date.toISOString().split('T')[0];
}

export function parseDate(dateStr) {
  if (typeof dateStr !== 'string' || dateStr.trim() === '') {
    throw new Error('Invalid input: expected a non-empty string');
  }
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime()) || date.toISOString().split('T')[0] !== dateStr.split('T')[0]) {
    throw new Error('Invalid Date string');
  }
  return date;
}

export function diffInDays(date1, date2) {
  if (
    !(date1 instanceof Date) || Number.isNaN(date1.getTime()) ||
    !(date2 instanceof Date) || Number.isNaN(date2.getTime())
  ) {
    throw new Error('Invalid Date inputs');
  }
  const timeDiff = Math.abs(date2 - date1);
  return Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
}
