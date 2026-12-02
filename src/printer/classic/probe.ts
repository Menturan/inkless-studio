import { probeForReply } from '../probe';
import type { Transport } from '../types';
import { commands } from './commands';
import { PREAMBLE } from './constants';

/** True if the device answers a status request in the classic ("51 78") protocol. */
export function probeClassic(transport: Transport): Promise<boolean> {
  return probeForReply(transport, commands.getStatus(), PREAMBLE);
}
