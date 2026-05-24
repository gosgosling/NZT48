export function isWeeklyCheckinComplete(
  reflection: string | null | undefined,
  mood: number | null | undefined,
): boolean {
  return (reflection?.trim().length ?? 0) > 0 || mood != null;
}
