/** The helper line under the own-words box: how many were understood, and how many left out. */
export function wordCountLine(accepted: number, rejected: number): string {
  const words = `${String(accepted)} ${accepted === 1 ? 'word' : 'words'}`;
  return rejected === 0 ? words : `${words}, ${String(rejected)} left out`;
}
