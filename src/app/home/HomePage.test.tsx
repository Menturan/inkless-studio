import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TEST_NOW } from '../../test/setup';
import { db, createProject, getProject, listProjects, updateSettings } from '../../storage';
import { makeContent } from '../../storage/testFixtures';
import { usePrinterStore } from '../printer/printerStore';
import { fakeClassicConnection, fakeConnection, renderScreen, setUpScreenTest } from '../testUtils';
import { HomePage } from './HomePage';

setUpScreenTest();

afterEach(() => {
  localStorage.clear();
});

beforeEach(() => {
  usePrinterStore.setState({ connection: null, status: null, state: 'idle', error: null });
});

async function seed(name: string, hoursAgo = 0) {
  vi.setSystemTime(new Date(TEST_NOW.getTime() - hoursAgo * 3_600_000));
  const created = await createProject(makeContent({ name }));
  vi.setSystemTime(TEST_NOW);
  return created;
}

describe('HomePage welcome card', () => {
  const heading = 'Labels and stickers from your pocket printer';

  it('shows with no designs, and stays closed after Close', async () => {
    const { unmount } = renderScreen(<HomePage />);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close welcome' }));
    expect(screen.queryByRole('heading', { name: heading })).not.toBeInTheDocument();
    unmount();
    renderScreen(<HomePage />);
    await screen.findByText(/Nothing here yet/);
    expect(screen.queryByRole('heading', { name: heading })).not.toBeInTheDocument();
  });

  it('is hidden once a design exists', async () => {
    await seed('Existing');
    renderScreen(<HomePage />);
    await screen.findByText('Existing');
    expect(screen.queryByRole('heading', { name: heading })).not.toBeInTheDocument();
  });
});

describe('HomePage', () => {
  it('shows the title, the empty state and the start actions', async () => {
    renderScreen(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Inkless Studio' })).toBeInTheDocument();
    expect(await screen.findByText(/Nothing here yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import .inkless' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Photo/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeInTheDocument();
  });

  it('opens the puzzle chooser from the Puzzles tile', async () => {
    const user = userEvent.setup();
    renderScreen(<HomePage />);
    await user.click(screen.getByRole('button', { name: /^Puzzles/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/puzzles');
  });

  it('lists the stored designs with format, size and relative time', async () => {
    await seed('Freezer labels', 2);
    await seed('Older note', 30);
    renderScreen(<HomePage />);
    const row = (await screen.findByText('Freezer labels')).closest('button');
    expect(row).not.toBeNull();
    await waitFor(() => {
      expect(row).toHaveTextContent('Strip 25 mm · edited 2 h ago');
    });
    expect(await screen.findByText(/edited yesterday/)).toBeInTheDocument();
  });

  it('opens a design when its row is clicked', async () => {
    const created = await seed('Open me');
    renderScreen(<HomePage />);
    await userEvent.click(await screen.findByText('Open me'));
    expect(screen.getByTestId('location')).toHaveTextContent(`/edit/${created.id}`);
  });

  it('creates a strip with a unique name and opens it', async () => {
    await seed('Strip');
    renderScreen(<HomePage />);
    await screen.findByText('Strip', { selector: 'p' });
    await userEvent.click(screen.getByRole('button', { name: /^Strip/ }));
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toMatch(/^\/edit\//);
    });
    const { projects } = await listProjects();
    expect(projects.map((project) => project.name).toSorted()).toEqual(['Strip', 'Strip 2']);
    const created = projects.find((project) => project.name === 'Strip 2');
    expect((await getProject(created?.id ?? '')).format).toEqual({
      kind: 'strip',
      lengthDots: 480,
    });
  });

  it('creates a banner of 300 mm', async () => {
    renderScreen(<HomePage />);
    await userEvent.click(screen.getByRole('button', { name: /^Banner/ }));
    await waitFor(async () => {
      expect((await listProjects()).projects).toHaveLength(1);
    });
    const [banner] = (await listProjects()).projects;
    expect((await getProject(banner?.id ?? '')).format).toEqual({
      kind: 'banner',
      lengthDots: 2400,
    });
  });

  it('asks for a roll before creating a label', async () => {
    renderScreen(<HomePage />);
    await userEvent.click(screen.getByRole('button', { name: /^Label/ }));
    await userEvent.click(await screen.findByRole('button', { name: /Sticker roll 57 × 30 mm/ }));
    await waitFor(async () => {
      expect((await listProjects()).projects).toHaveLength(1);
    });
    const [label] = (await listProjects()).projects;
    expect((await getProject(label?.id ?? '')).format).toMatchObject({
      kind: 'label',
      mediaProfileId: 'sticker-57x30',
    });
  });

  it('creates a design from a template and opens it', async () => {
    renderScreen(<HomePage />);
    const [first] = screen.getAllByRole('button', { name: /^Use template/ });
    if (first === undefined) throw new Error('No template cards');
    await userEvent.click(first);
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toMatch(/^\/edit\//);
    });
    expect((await listProjects()).projects).toHaveLength(1);
  });

  it('shows the first six templates and links to all of them', () => {
    renderScreen(<HomePage />);
    expect(screen.getAllByRole('button', { name: /^Use template/ })).toHaveLength(6);
    expect(screen.getByRole('link', { name: 'See all' })).toHaveAttribute('href', '/templates');
  });

  describe('deleting', () => {
    async function openDeleteDialog(name: string) {
      await userEvent.click(await screen.findByRole('button', { name: `Options for ${name}` }));
      await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }));
      return screen.findByRole('dialog', { name: 'Delete this design?' });
    }

    it('asks first and says it cannot be undone', async () => {
      await seed('Doomed');
      renderScreen(<HomePage />);
      const dialog = await openDeleteDialog('Doomed');
      expect(within(dialog).getByText(/can't be undone/)).toBeInTheDocument();
      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      expect(await screen.findByText('Doomed')).toBeInTheDocument();
      expect((await listProjects()).projects).toHaveLength(1);
    });

    it('deletes after confirmation', async () => {
      await seed('Doomed');
      renderScreen(<HomePage />);
      const dialog = await openDeleteDialog('Doomed');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
      await waitFor(() => {
        expect(screen.queryByText('Doomed')).not.toBeInTheDocument();
      });
      expect((await listProjects()).projects).toHaveLength(0);
    });
  });

  it('duplicates a design from the menu', async () => {
    await seed('Original');
    renderScreen(<HomePage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Original' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Duplicate' }));
    expect(await screen.findByText('Original copy')).toBeInTheDocument();
  });

  it('renames a design from the menu', async () => {
    await seed('Original');
    renderScreen(<HomePage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Options for Original' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
    const input = await screen.findByRole('textbox', { name: 'Name' });
    await userEvent.clear(input);
    await userEvent.type(input, 'Renamed');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Renamed')).toBeInTheDocument();
    expect(screen.queryByText('Original')).not.toBeInTheDocument();
  });

  it('shows an unreadable design as such and lets the user delete it', async () => {
    await db.table('projects').add({
      id: 'broken',
      name: 'Broken',
      updatedAt: TEST_NOW.toISOString(),
      document: { nonsense: true },
      thumbnail: null,
    });
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderScreen(<HomePage />);
    const row = await screen.findByTestId('corrupt-project');
    expect(row).toHaveTextContent("This design can't be opened");
    await userEvent.click(within(row).getByRole('button', { name: 'Delete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete this design?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(screen.queryByTestId('corrupt-project')).not.toBeInTheDocument();
    });
    expect(await db.table('projects').count()).toBe(0);
  });

  describe('printer card', () => {
    it('offers to connect and opens the connect dialog', async () => {
      renderScreen(<HomePage />);
      await userEvent.click(screen.getByRole('button', { name: /Connect printer/ }));
      const dialog = await screen.findByRole('dialog', { name: 'Connect a printer' });
      expect(
        within(dialog).getByRole('button', { name: /Demo printer \(no hardware\)/ }),
      ).toBeEnabled();
      expect(within(dialog).getByText(/Printing needs Chrome or Edge/)).toBeInTheDocument();
    });

    it('shows model, battery, temperature and the current roll when connected', async () => {
      await updateSettings({ lastMediaProfileId: 'sticker-57x25' });
      usePrinterStore.setState({
        connection: fakeConnection(),
        status: { activity: 'standby', batteryPercent: 82, temperatureC: 31, fault: null },
        state: 'connected',
      });
      renderScreen(<HomePage />);
      expect(await screen.findByText('MXW01 connected')).toBeInTheDocument();
      expect(
        await screen.findByText('Battery 82% · 31 °C · Sticker roll 57 × 25 mm'),
      ).toBeInTheDocument();
    });

    it('marks an untested printer as experimental', async () => {
      const connection = fakeClassicConnection();
      usePrinterStore.setState({ connection, status: connection.status, state: 'connected' });
      renderScreen(<HomePage />);
      expect(await screen.findByText(/GB02 connected/)).toBeInTheDocument();
      expect(screen.getByText('Experimental')).toBeInTheDocument();
    });

    it('does not mark the MXW01 as experimental', async () => {
      usePrinterStore.setState({ connection: fakeConnection(), state: 'connected' });
      renderScreen(<HomePage />);
      expect(await screen.findByText('MXW01 connected')).toBeInTheDocument();
      expect(screen.queryByText('Experimental')).not.toBeInTheDocument();
    });

    it('shows the last printer error when disconnected', () => {
      usePrinterStore.setState({ state: 'error', error: 'The printer disconnected.' });
      renderScreen(<HomePage />);
      expect(screen.getByText('The printer disconnected.')).toBeInTheDocument();
    });
  });
});
