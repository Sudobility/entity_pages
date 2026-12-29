import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  client,
  failingMutation,
  mutation,
  org,
  personal,
  query,
} from './fixtures';

const useEntities = vi.fn();
const useCreateEntity = vi.fn();
vi.mock('@sudobility/entity_client', () => ({
  useEntities: (...a: unknown[]) => useEntities(...a),
  useCreateEntity: (...a: unknown[]) => useCreateEntity(...a),
}));

import { EntityListPage } from '../src/pages';

afterEach(cleanup);
beforeEach(() => {
  useEntities.mockReturnValue(query([personal, org]));
  useCreateEntity.mockReturnValue(mutation());
});

const dialog = () => screen.getByRole('dialog');

describe('EntityListPage', () => {
  it('renders the header', () => {
    render(<EntityListPage client={client} />);
    expect(screen.getByRole('heading', { name: 'Workspaces' })).toBeTruthy();
    expect(
      screen.getByText('Manage your personal and organization workspaces')
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Create new organization' })
    ).toBeTruthy();
  });

  it('shows the loading state, not the sections, while loading', () => {
    useEntities.mockReturnValue(query([], { isLoading: true }));
    render(<EntityListPage client={client} />);
    expect(screen.getByText('Loading workspaces...')).toBeTruthy();
    expect(screen.queryByText('Organizations')).toBeNull();
  });

  it('shows the error with its message, and retries', () => {
    const refetch = vi.fn();
    useEntities.mockReturnValue(
      query([], { isError: true, error: new Error('Network down'), refetch })
    );
    render(<EntityListPage client={client} />);
    expect(screen.getByRole('alert').textContent).toContain(
      'Failed to load workspaces'
    );
    expect(screen.getByText('Network down')).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry loading workspaces' })
    );
    expect(refetch).toHaveBeenCalled();
  });

  it('falls back to a generic error message', () => {
    useEntities.mockReturnValue(query([], { isError: true, error: null }));
    render(<EntityListPage client={client} />);
    expect(screen.getByText('An unexpected error occurred')).toBeTruthy();
  });

  it('shows both empty states when there are no entities', () => {
    useEntities.mockReturnValue(query([]));
    render(<EntityListPage client={client} />);
    expect(screen.getByText('No organizations yet')).toBeTruthy();
    expect(screen.getByText('No workspaces found')).toBeTruthy();
    expect(screen.queryByText('Personal Workspace')).toBeNull();
  });

  it('splits entities into the personal workspace and organizations', () => {
    render(<EntityListPage client={client} />);
    expect(
      screen.getByRole('heading', { name: 'Personal Workspace' })
    ).toBeTruthy();
    expect(screen.getByText('My Workspace')).toBeTruthy();
    expect(screen.getByText('Acme Corp')).toBeTruthy();
    expect(screen.queryByText('No organizations yet')).toBeNull();
  });

  it('omits the personal section when there is no personal workspace', () => {
    useEntities.mockReturnValue(query([org]));
    render(<EntityListPage client={client} />);
    expect(screen.queryByText('Personal Workspace')).toBeNull();
    expect(screen.getByText('Acme Corp')).toBeTruthy();
  });

  it('calls onSelectEntity with the entity a card is clicked for', () => {
    const onSelectEntity = vi.fn();
    render(<EntityListPage client={client} onSelectEntity={onSelectEntity} />);
    fireEvent.click(screen.getByText('Acme Corp'));
    expect(onSelectEntity).toHaveBeenCalledWith(org);
  });

  it('opens the create dialog from the header and from the empty state', () => {
    useEntities.mockReturnValue(query([personal]));
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    expect(within(dialog()).getByText('Create Organization')).toBeTruthy();
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: 'Create your first organization' })
    );
    expect(dialog()).toBeTruthy();
  });

  it('closes the dialog with Escape', () => {
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('requires a display name', async () => {
    const create = mutation();
    useCreateEntity.mockReturnValue(create);
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('Display name is required')).toBeTruthy();
    expect(create.mutateAsync).not.toHaveBeenCalled();
  });

  it('creates an organization with a trimmed name and description, then closes', async () => {
    const create = mutation();
    useCreateEntity.mockReturnValue(create);
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    fireEvent.change(screen.getByLabelText('Display Name'), {
      target: { value: '  New Org  ' },
    });
    fireEvent.change(
      screen.getByPlaceholderText('What is this organization for?'),
      { target: { value: '  Things  ' } }
    );
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
    await waitFor(() =>
      expect(create.mutateAsync).toHaveBeenCalledWith({
        displayName: 'New Org',
        description: 'Things',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('submits with Enter in the name field and omits an empty description', async () => {
    const create = mutation();
    useCreateEntity.mockReturnValue(create);
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    const name = screen.getByLabelText('Display Name');
    fireEvent.change(name, { target: { value: 'Org' } });
    fireEvent.keyDown(name, { key: 'Enter' });
    await waitFor(() =>
      expect(create.mutateAsync).toHaveBeenCalledWith({
        displayName: 'Org',
        description: undefined,
      })
    );
  });

  it('keeps the dialog open and shows the error when creating fails', async () => {
    useCreateEntity.mockReturnValue(failingMutation('Name taken'));
    render(<EntityListPage client={client} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Create new organization' })
    );
    fireEvent.change(screen.getByLabelText('Display Name'), {
      target: { value: 'Org' },
    });
    fireEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
    expect(await screen.findByText('Name taken')).toBeTruthy();
    expect(dialog()).toBeTruthy();
  });
});
