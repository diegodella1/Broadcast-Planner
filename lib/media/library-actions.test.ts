import { afterEach, expect, it, vi } from 'vitest';
import { fallbackEligibility, libraryAction } from './library-actions';
import type { MediaAsset } from '../types';
const mock = vi.hoisted(() => ({
    assets: vi.fn(),
    first: vi.fn(),
    remove: vi.fn(),
    update: vi.fn(),
}));
vi.mock('../data', () => ({ getAssets: mock.assets }));
vi.mock('../db/client', () => ({
    getAtomicDb: async () => ({ prepare: () => ({ bind: () => ({ first: mock.first }) }) }),
}));
vi.mock('../mutations/assets', () => ({
    deleteMediaAsset: mock.remove,
    updateMediaAsset: mock.update,
}));
const asset = {
    id: 'asset-1',
    title: 'Video',
    updatedAt: '2026-12-02T00:00:00Z',
    durationSeconds: 15,
    status: 'ready',
    mediaKind: 'video',
    playbackKind: 'video_file',
    assetType: 'video',
    url: '/api/media/assets/asset-1',
    sourceType: 'uploaded',
    metadata: {},
    lifecycleState: 'reviewed',
} as MediaAsset;
afterEach(() => vi.resetAllMocks());
it('only offers playable ready video; images explain Loop Builder', () => {
    expect(fallbackEligibility(asset)).toBeNull();
    expect(fallbackEligibility({ ...asset, lifecycleState: 'expired' })).toMatch(/verify/);
    expect(fallbackEligibility({ ...asset, status: 'needs_review' })).toMatch(/Ready/);
    expect(fallbackEligibility({ ...asset, mediaKind: 'image' })).toMatch(/Loop Builder/);
    expect(fallbackEligibility({ ...asset, url: null })).not.toBeNull();
});
it('protects selected fallback and referenced assets without touching storage', async () => {
    mock.assets.mockResolvedValue([{ ...asset, metadata: { fallback_loop: true } }]);
    await expect(libraryAction({ id: asset.id, action: 'delete' })).rejects.toThrow(
        /Remove.*fallback/,
    );
    mock.assets.mockResolvedValue([asset]);
    mock.first.mockResolvedValue({ used: 1 });
    await expect(libraryAction({ id: asset.id, action: 'delete' })).rejects.toThrow(/reference/);
    expect(mock.remove).not.toHaveBeenCalled();
});
it('never force-deletes scheduled assets and surfaces the existing guard', async () => {
    mock.assets.mockResolvedValue([asset]);
    mock.first.mockResolvedValue(null);
    mock.remove.mockResolvedValue({ success: false, error: 'Asset is scheduled in use.' });
    await expect(libraryAction({ id: asset.id, action: 'delete' })).rejects.toThrow(/schedule/);
    expect(mock.remove).toHaveBeenCalledWith({ id: asset.id });
});
it('uses existing deletion for an unreferenced asset', async () => {
    mock.assets.mockResolvedValue([asset]);
    mock.first.mockResolvedValue(null);
    mock.remove.mockResolvedValue({ success: true });
    await libraryAction({ id: asset.id, action: 'delete' });
    expect(mock.remove).toHaveBeenCalledWith({ id: asset.id });
});
it('keeps source fields and lifecycle while selecting fallback; clears legacy fallback type on removal', async () => {
    mock.assets.mockResolvedValue([asset]);
    mock.update.mockResolvedValue({ success: true });
    await libraryAction({ id: asset.id, action: 'set-fallback' });
    expect(mock.update).toHaveBeenLastCalledWith(
        expect.objectContaining({ url: asset.url, lifecycleState: 'reviewed', fallbackLoop: true }),
    );
    mock.assets.mockResolvedValue([{ ...asset, assetType: 'fallback' }]);
    await libraryAction({ id: asset.id, action: 'remove-fallback' });
    expect(mock.update).toHaveBeenLastCalledWith(
        expect.objectContaining({ assetType: 'video', fallbackLoop: false }),
    );
});

const edit = {
    id: asset.id,
    action: 'edit' as const,
    title: 'New title',
    description: 'New description',
    assetType: 'ad' as const,
    orientation: 'vertical' as const,
    updatedAt: asset.updatedAt,
};
it('edits fallback to ad without changing detected media fields', async () => {
    mock.assets.mockResolvedValue([
        { ...asset, assetType: 'fallback', metadata: { fallback_loop: true } },
    ]);
    mock.update.mockResolvedValue({ success: true });
    await libraryAction(edit);
    expect(mock.update).toHaveBeenCalledWith(
        expect.objectContaining({
            title: 'New title',
            description: 'New description',
            assetType: 'ad',
            orientation: 'vertical',
            fallbackLoop: false,
            durationSeconds: 15,
            status: 'ready',
            lifecycleState: 'reviewed',
            url: asset.url,
        }),
    );
});
it('validates fallback eligibility when editing the type', async () => {
    mock.assets.mockResolvedValue([{ ...asset, status: 'needs_review' }]);
    await expect(libraryAction({ ...edit, assetType: 'fallback' })).rejects.toThrow(/Ready/);
    expect(mock.update).not.toHaveBeenCalled();
    mock.assets.mockResolvedValue([asset]);
    mock.update.mockResolvedValue({ success: true });
    await libraryAction({ ...edit, assetType: 'fallback' });
    expect(mock.update).toHaveBeenCalledWith(
        expect.objectContaining({ assetType: 'fallback', fallbackLoop: true }),
    );
});
it('rejects stale edits and classifications incompatible with the file', async () => {
    mock.assets.mockResolvedValue([asset]);
    await expect(libraryAction({ ...edit, updatedAt: 'old' })).rejects.toThrow(/changed/);
    await expect(libraryAction({ ...edit, assetType: 'image' })).rejects.toThrow(/compatible/);
    expect(mock.update).not.toHaveBeenCalled();
});
