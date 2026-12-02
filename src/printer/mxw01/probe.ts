import { probeForReply } from '../probe';
import type { Transport } from '../types';
import { commands } from './commands';
import { PREAMBLE } from './constants';

/** True if the device answers an MXW01 status request in the MXW01 ("22 21") protocol. */
export function probeMXW01(transport: Transport): Promise<boolean> {
  return probeForReply(transport, commands.getStatus(), PREAMBLE);
}
