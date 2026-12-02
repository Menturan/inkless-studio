import { crc8 } from '../mxw01/crc8';
import { PREAMBLE } from './constants';

/** Frame a command: 51 78 | cmd | 00 | len (LE16) | payload | crc8(payload) | FF */
export function encodePacket(command: number, payload: ArrayLike<number> = []): Uint8Array {
  const body = Uint8Array.from(payload);
  if (body.length > 0xffff) throw new RangeError('payload too large');
  const packet = new Uint8Array(8 + body.length);
  packet.set([
    PREAMBLE[0],
    PREAMBLE[1],
    command & 0xff,
    0x00,
    body.length & 0xff,
    body.length >> 8,
  ]);
  packet.set(body, 6);
  packet[6 + body.length] = crc8(body);
  packet[7 + body.length] = 0xff;
  return packet;
}

export interface Frame {
  command: number;
  payload: Uint8Array;
}

/**
 * Turns notifications into frames. A notification may hold part of a frame, several frames or
 * noise; anything that isn't a well-formed "51 78 … FF" frame is skipped.
 */
export class FrameDecoder {
  private buffer = new Uint8Array(0);

  push(data: Uint8Array): Frame[] {
    const joined = new Uint8Array(this.buffer.length + data.length);
    joined.set(this.buffer);
    joined.set(data, this.buffer.length);
    const frames: Frame[] = [];
    let index = 0;
    while (index < joined.length) {
      if (joined[index] !== PREAMBLE[0] || (joined[index + 1] ?? PREAMBLE[1]) !== PREAMBLE[1]) {
        index++;
        continue;
      }
      if (joined.length - index < 6) break;
      const length = (joined[index + 4] ?? 0) | ((joined[index + 5] ?? 0) << 8);
      const end = index + 8 + length;
      if (end > joined.length) break;
      if (joined[end - 1] === 0xff) {
        frames.push({
          command: joined[index + 2] ?? 0,
          payload: joined.slice(index + 6, index + 6 + length),
        });
        index = end;
      } else {
        index++;
      }
    }
    this.buffer = joined.slice(index);
    return frames;
  }

  reset(): void {
    this.buffer = new Uint8Array(0);
  }
}

export const toHex = (data: Uint8Array): string =>
  Array.from(data, (b) => b.toString(16).padStart(2, '0')).join('');
