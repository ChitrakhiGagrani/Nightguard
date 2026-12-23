export function safeDivide(a, b) {
  if (b === 0) {
    throw new Error('Division by zero');
  }
  return a / b;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function average(arr) {
  if (arr.length === 0) {
    return 0;
  }
  return arr.reduce((a, b) => a + b) / arr.length;
}

export function percentageChange(oldVal, newVal) {
  // Smell: Duplicated logic found in safeDivide
  return ((newVal - oldVal) / oldVal) * 100;
}
