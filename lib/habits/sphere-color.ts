/** CSS-цвет полоски сферы (в БД хранится как «199 89% 48%»). */
export function habitSphereColorCss(color: string | null | undefined): string {
  const c = color?.trim();
  if (c) return `hsl(${c})`;
  return "hsl(var(--primary))";
}
