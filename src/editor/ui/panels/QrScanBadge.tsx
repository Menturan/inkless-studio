import { Group, Text } from '@mantine/core';
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconInfoCircle,
} from '@tabler/icons-react';
import type { ReactNode } from 'react';
import type { QrElement } from '../../../document/schema';
import { qrScanInfo } from './qrScan';

interface Look {
  background: string;
  color: string;
  icon: ReactNode;
  text: string;
}

function lookFor(element: QrElement): Look {
  const info = qrScanInfo(element);
  if (info.state === 'empty') {
    return {
      background: '#F1EFEA',
      color: '#3F3C37',
      icon: <IconInfoCircle size={18} />,
      text: 'Add content to check that the code scans.',
    };
  }
  if (info.state === 'too-long') {
    return {
      background: '#FDEDEE',
      color: '#8A1C21',
      icon: <IconCircleX size={18} />,
      text: 'That is too much content for a QR code. Shorten it.',
    };
  }
  const dots = info.dotsPerModule.toFixed(1);
  switch (info.verdict) {
    case 'good':
      return {
        background: '#EEF7F1',
        color: '#1B5E36',
        icon: <IconCircleCheck size={18} />,
        text: `Scans at this size: ${dots} dots per module`,
      };
    case 'risky':
      return {
        background: '#FFF6E0',
        color: '#7A5200',
        icon: <IconAlertTriangle size={18} />,
        text: `May be hard to scan: ${dots} dots per module. Make it bigger or shorten the content.`,
      };
    case 'too-small':
      return {
        background: '#FDEDEE',
        color: '#8A1C21',
        icon: <IconCircleX size={18} />,
        text: `Too small to scan: ${dots} dots per module. Make it bigger or shorten the content.`,
      };
  }
}

/** Tells in plain words whether the code is big enough for a phone to read. */
export function QrScanBadge({ element }: { element: QrElement }) {
  const look = lookFor(element);
  return (
    <Group
      role="status"
      gap={8}
      wrap="nowrap"
      align="flex-start"
      p="10px 12px"
      style={{ background: look.background, color: look.color, borderRadius: 12 }}
    >
      {look.icon}
      <Text fz={12} c="inherit" style={{ flex: 1 }}>
        {look.text}
      </Text>
    </Group>
  );
}
