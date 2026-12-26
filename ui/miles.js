// Mijlpalen: 100, 250, 500, 750, 1.000, 1.500, 2.000, 2.500, 5.000, 7.500, 10.000 en zo door.
const STEPS = [1, 1.5, 2, 2.5, 5, 7.5];
const all = [50, 100, 250, 500, 750, ...[1e3, 1e4, 1e5, 1e6].flatMap((b) => STEPS.map((s) => s * b))];
export const mile = (n) => all.filter((x) => x <= (n || 0)).at(-1) || 0;
export const nextMile = (n) => all.find((x) => x > (n || 0)) || null;
