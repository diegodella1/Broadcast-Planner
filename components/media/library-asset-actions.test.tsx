import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LibraryAssetActions } from './library-asset-actions';
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
});
const props = {
    id: 'asset-1',
    title: 'Test video',
    csrf: 'csrf',
    fallback: false,
    fallbackReason: null,
    assetType: 'video',
    description: '',
    orientation: 'auto',
    mediaKind: 'video',
    updatedAt: '2026-12-02T00:00:00Z',
};
it('requires explicit deletion confirmation and allows cancel without a request', () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    render(<LibraryAssetActions {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete asset' }));
    expect(screen.getByRole('alert').textContent).toContain('cannot be undone');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(fetcher).not.toHaveBeenCalled();
});
it('shows the server usage error and keeps the asset visible', async () => {
    vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
            ok: false,
            json: async () => ({ error: 'Asset is used in the schedule.' }),
        }),
    );
    render(<LibraryAssetActions {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Delete asset' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await waitFor(() =>
        expect(screen.getByRole('status').textContent).toContain('used in the schedule'),
    );
    expect(router.replace).not.toHaveBeenCalled();
});
it('explains eligibility and protects the selected fallback from deletion', () => {
    const { rerender } = render(<LibraryAssetActions {...props} fallbackReason="Choose a video" />);
    expect(screen.getByRole('button', { name: 'Use as fallback video' })).toBeDisabled();
    rerender(<LibraryAssetActions {...props} fallback />);
    expect(screen.getByRole('button', { name: 'Delete asset' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Remove from fallback' })).toBeEnabled();
});

it('submits edited fields with revision and refreshes after saving', async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetcher);
    render(<LibraryAssetActions {...props} fallback />);
    fireEvent.click(screen.getByText('Edit asset'));
    expect(screen.getByLabelText('Asset type')).toHaveValue('fallback');
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Edited video' } });
    fireEvent.change(screen.getByLabelText('Asset type'), { target: { value: 'ad' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save asset' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Asset saved.'));
    expect(JSON.parse(fetcher.mock.calls[0]?.[1]?.body)).toEqual({
        id: props.id,
        action: 'edit',
        title: 'Edited video',
        description: '',
        assetType: 'ad',
        orientation: 'auto',
        updatedAt: props.updatedAt,
    });
    expect(router.refresh).toHaveBeenCalled();
});
