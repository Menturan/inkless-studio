import { notifications } from '@mantine/notifications';

/** Short toast for something that worked. */
export function showSuccess(message: string): void {
  notifications.show({ color: 'green', message });
}

/** Short toast for something that failed; `message` must already be friendly copy. */
export function showError(message: string): void {
  notifications.show({ color: 'red', title: 'That did not work', message });
}
