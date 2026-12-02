import { getAssets } from '../data';
import { getAtomicDb } from '../db/client';
import { deleteMediaAsset, updateMediaAsset } from '../mutations/assets';
import type { MediaAsset } from '../types';

export function fallbackEligibility(asset: MediaAsset): string | null {
    if (
        ['rejected', 'expired'].includes(asset.lifecycleState ?? '') ||
        asset.playbackReadinessStatus === 'failed' ||
        asset.metadataStatus === 'failed'
    ) {
        return 'Refresh and verify this asset before using it as fallback.';
    }

    if (asset.status !== 'ready') {
        return 'This asset must be Ready before it can be used as fallback.';
    }

    if (
        asset.mediaKind !== 'video' ||
        !['video_file', 'hls'].includes(asset.playbackKind ?? '') ||
        !asset.url
    ) {
        return 'Choose a playable video file or HLS video. For images and slides, use Loop Builder.';
    }

    return null;
}
export function isLibraryFallback(asset: MediaAsset) {
    return asset.assetType === 'fallback' || asset.metadata?.fallback_loop === true;
}
export async function libraryAction(input: {
    id: string;
    action: 'delete' | 'set-fallback' | 'remove-fallback';
}) {
    const asset = (await getAssets()).find((item) => item.id === input.id);

    if (!asset) {
        throw new Error('Asset not found. Refresh the library.');
    }

    if (input.action === 'delete') {
        if (isLibraryFallback(asset)) {
            throw new Error('Remove this video from fallback before deleting it.');
        }
        const db = await getAtomicDb();
        const reference = await db
            .prepare(
                `SELECT 1 AS used FROM program_days WHERE fallback_asset_id=?
            UNION ALL SELECT 1 FROM output_overrides WHERE asset_id=? AND enabled=1
            UNION ALL SELECT 1 FROM guests WHERE photo_asset_id=? OR video_asset_id=?
            UNION ALL SELECT 1 FROM integration_settings, json_tree(integration_settings.public_config)
                WHERE provider='fallback_carousel' AND json_tree.value=? LIMIT 1`,
            )
            .bind(asset.id, asset.id, asset.id, asset.id, asset.id)
            .first();

        if (reference) {
            throw new Error(
                'This asset is used by a day fallback, output override, guest or saved loop. Remove that reference first.',
            );
        }
        const result = await deleteMediaAsset({ id: asset.id });

        if (!result.success) {
            throw new Error(
                result.error.includes('scheduled')
                    ? 'This asset is used in the schedule. Remove it from blocks and layers before deleting it.'
                    : result.error,
            );
        }

        return;
    }

    if (input.action === 'set-fallback') {
        const reason = fallbackEligibility(asset);

        if (reason) {
            throw new Error(reason);
        }
    }
    const result = await updateMediaAsset({
        id: asset.id,
        title: asset.title,
        description: asset.description ?? undefined,
        sourceType: asset.sourceType,
        mediaKind: asset.mediaKind,
        assetType:
            input.action === 'remove-fallback' && asset.assetType === 'fallback'
                ? 'video'
                : asset.assetType,
        url: asset.url ?? undefined,
        thumbnailUrl: asset.thumbnailUrl ?? undefined,
        durationSeconds: asset.durationSeconds ?? undefined,
        status: asset.status,
        lifecycleState: asset.lifecycleState,
        fallbackLoop: input.action === 'set-fallback',
        revalidatePaths: ['/admin/program', '/admin/operate'],
    });

    if (!result.success) {
        throw new Error(result.error);
    }
}
