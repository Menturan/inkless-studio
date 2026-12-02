/**
 * GATT layout shared by both cat printer protocol families (MXW01-style "V5X" and the classic
 * "51 78" printers): one vendor service with a control, a notify and (on some models) a bulk
 * data characteristic.
 */

/** The print service. Some hosts (notably macOS) report it as 0xAF30. */
export const SERVICE_UUID = '0000ae30-0000-1000-8000-00805f9b34fb';
export const SERVICE_UUID_ALT = '0000af30-0000-1000-8000-00805f9b34fb';

/** Commands (write without response). */
export const CONTROL_CHAR_UUID = '0000ae01-0000-1000-8000-00805f9b34fb';
/** Replies, status and flow control (notify). */
export const NOTIFY_CHAR_UUID = '0000ae02-0000-1000-8000-00805f9b34fb';
/** Bulk raster data (write without response). The MXW01 needs it; classic printers don't. */
export const DATA_CHAR_UUID = '0000ae03-0000-1000-8000-00805f9b34fb';

/** "0000ae03-0000-1000-8000-00805f9b34fb" -> "ae03" */
export function shortUuid(uuid: string): string {
  return uuid.slice(4, 8).toLowerCase();
}
