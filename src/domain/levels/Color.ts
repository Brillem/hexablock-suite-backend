export const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'] as const;

export type Color = (typeof COLORS)[number];

export function isColor(value: unknown): value is Color {
  return typeof value === 'string' && COLORS.some((color) => color === value);
}
