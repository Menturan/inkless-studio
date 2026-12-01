import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderScreen, setUpScreenTest } from '../testUtils';
import { WelcomeCard } from './WelcomeCard';

setUpScreenTest();

describe('WelcomeCard', () => {
  it('with Bluetooth: facts, templates and the demo', async () => {
    renderScreen(<WelcomeCard support="bluetooth" onClose={vi.fn()} />);
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Labels and stickers from your pocket printer',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Your designs stay on this phone\./)).toBeInTheDocument();
    for (const fact of ['Free', 'No account', 'Works offline']) {
      expect(screen.getByText(fact)).toBeInTheDocument();
    }
    expect(screen.queryByText(/Safari can't talk/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'No printer yet? Try the demo' }));
    expect(await screen.findByText('Connect a printer')).toBeInTheDocument();
  });

  it('with Bluetooth: Pick a template goes to Templates', async () => {
    renderScreen(<WelcomeCard support="bluetooth" onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Pick a template' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/templates');
  });

  it('on iOS: a notice and the iPhone steps', async () => {
    renderScreen(<WelcomeCard support="ios" onClose={vi.fn()} />);
    expect(screen.getByText(/Safari can't talk to Bluetooth printers/)).toBeInTheDocument();
    expect(screen.queryByText('No account')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'How to print from iPhone' }));
    expect(await screen.findByText('Print from your iPhone')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Pick a template' }));
    expect(screen.getByTestId('location')).toHaveTextContent('/templates');
  });

  it('in another browser: a notice and the Chrome or Edge steps', async () => {
    renderScreen(<WelcomeCard support="other-browser" onClose={vi.fn()} />);
    expect(screen.getByText(/This browser can't talk to Bluetooth printers/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'How to print' }));
    expect(await screen.findByText('Print from Chrome or Edge')).toBeInTheDocument();
  });

  it('Close calls onClose', async () => {
    const onClose = vi.fn();
    renderScreen(<WelcomeCard support="bluetooth" onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Close welcome' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
