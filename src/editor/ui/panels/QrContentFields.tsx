import { PasswordInput, Select, Stack, Switch, Textarea, TextInput } from '@mantine/core';
import type { QrContent } from '../../../document/schema';
import { useGestureGroup } from '../useGestureGroup';

const SECURITY = [
  { value: 'WPA', label: 'WPA / WPA2 / WPA3' },
  { value: 'WEP', label: 'WEP' },
  { value: 'nopass', label: 'No password' },
];

/** The fields of one content type (the tab chooses which); every keystroke updates the code. */
export function QrContentFields({
  content,
  onChange,
}: {
  content: QrContent;
  onChange: (content: QrContent) => void;
}) {
  const gesture = useGestureGroup();
  const focus = { onFocus: gesture.onFocus, onBlur: gesture.onBlur };
  switch (content.kind) {
    case 'url':
      return (
        <TextInput
          {...focus}
          label="Link"
          placeholder="https://example.com"
          inputMode="url"
          value={content.url}
          onChange={(event) => {
            onChange({ ...content, url: event.currentTarget.value });
          }}
        />
      );
    case 'text':
      return (
        <Textarea
          {...focus}
          label="Text"
          autosize
          minRows={2}
          maxRows={6}
          value={content.text}
          onChange={(event) => {
            onChange({ ...content, text: event.currentTarget.value });
          }}
        />
      );
    case 'wifi':
      return (
        <Stack gap="xs">
          <TextInput
            {...focus}
            label="Network name"
            value={content.ssid}
            onChange={(event) => {
              onChange({ ...content, ssid: event.currentTarget.value });
            }}
          />
          <Select
            label="Security"
            allowDeselect={false}
            data={SECURITY}
            value={content.security}
            onChange={(value) => {
              const security = value === 'WEP' || value === 'nopass' ? value : 'WPA';
              onChange({ ...content, security });
            }}
          />
          {content.security !== 'nopass' && (
            <PasswordInput
              {...focus}
              label="Password"
              value={content.password}
              onChange={(event) => {
                onChange({ ...content, password: event.currentTarget.value });
              }}
            />
          )}
          <Switch
            label="Hidden network"
            checked={content.hidden}
            onChange={(event) => {
              onChange({ ...content, hidden: event.currentTarget.checked });
            }}
          />
        </Stack>
      );
    case 'vcard':
      return (
        <Stack gap="xs">
          <TextInput
            {...focus}
            label="Name"
            value={content.name}
            onChange={(event) => {
              onChange({ ...content, name: event.currentTarget.value });
            }}
          />
          <TextInput
            {...focus}
            label="Phone"
            inputMode="tel"
            value={content.phone}
            onChange={(event) => {
              onChange({ ...content, phone: event.currentTarget.value });
            }}
          />
          <TextInput
            {...focus}
            label="Email"
            inputMode="email"
            value={content.email}
            onChange={(event) => {
              onChange({ ...content, email: event.currentTarget.value });
            }}
          />
          <TextInput
            {...focus}
            label="Organisation"
            value={content.organization}
            onChange={(event) => {
              onChange({ ...content, organization: event.currentTarget.value });
            }}
          />
          <TextInput
            {...focus}
            label="Website"
            inputMode="url"
            value={content.url}
            onChange={(event) => {
              onChange({ ...content, url: event.currentTarget.value });
            }}
          />
        </Stack>
      );
    case 'email':
      return (
        <Stack gap="xs">
          <TextInput
            {...focus}
            label="To"
            inputMode="email"
            value={content.to}
            onChange={(event) => {
              onChange({ ...content, to: event.currentTarget.value });
            }}
          />
          <TextInput
            {...focus}
            label="Subject"
            value={content.subject}
            onChange={(event) => {
              onChange({ ...content, subject: event.currentTarget.value });
            }}
          />
          <Textarea
            {...focus}
            label="Message"
            autosize
            minRows={2}
            maxRows={5}
            value={content.body}
            onChange={(event) => {
              onChange({ ...content, body: event.currentTarget.value });
            }}
          />
        </Stack>
      );
    case 'sms':
      return (
        <Stack gap="xs">
          <TextInput
            {...focus}
            label="Phone"
            inputMode="tel"
            value={content.phone}
            onChange={(event) => {
              onChange({ ...content, phone: event.currentTarget.value });
            }}
          />
          <Textarea
            {...focus}
            label="Message"
            autosize
            minRows={2}
            maxRows={5}
            value={content.message}
            onChange={(event) => {
              onChange({ ...content, message: event.currentTarget.value });
            }}
          />
        </Stack>
      );
  }
}
