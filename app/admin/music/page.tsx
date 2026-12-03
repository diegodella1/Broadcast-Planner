import { getTranslations as getUiTranslations } from 'next-intl/server';
import { useTranslations as useUiTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { MusicBulkUpload } from '@/components/media/music-bulk-upload';
import { EmptyState, Field, FormHeader, MetricTile, Notice } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { getAssets } from '@/lib/data';
import { updateMediaAsset } from '@/lib/mutations';

import type { MediaAsset } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function MusicPage({
    searchParams,
}: {
    searchParams: Promise<{ uploaded?: string }>;
}) {
    const uiText = await getUiTranslations('workspaceCopy');

    const params = await searchParams;
    const assets = await getAssets();
    const tracks = assets
        .filter((asset) => asset.assetType === 'music')
        .sort((a, b) => playlistOrder(a) - playlistOrder(b) || a.title.localeCompare(b.title));
    const readyTracks = tracks.filter((asset) => asset.status === 'ready' && asset.url);
    const totalDuration = tracks.reduce((total, asset) => total + (asset.durationSeconds ?? 0), 0);

    async function editTrack(formData: FormData) {
        'use server';
        const durationSeconds = Number(formData.get('duration_seconds') || 0) || undefined;
        const result = await updateMediaAsset({
            id: String(formData.get('id')),
            title: String(formData.get('title')),
            description: String(formData.get('description') || ''),
            sourceType: String(formData.get('source_type')),
            mediaKind: 'audio',
            assetType: 'music',
            url: String(formData.get('url') || ''),
            thumbnailUrl: '',
            ...(durationSeconds !== undefined ? { durationSeconds } : {}),
            status: String(formData.get('status')),
            orientation: 'auto',
            playlistOrder: Number(formData.get('playlist_order') || 0) || undefined,
            revalidatePaths: ['/output/live'],
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    return (
        <AdminShell
            title={uiText('music_bed')}
            description={uiText(
                'background_playlist_tracks_that_flow_across_slide_image_and_visual_fallback_blocks',
            )}
        >
            {params.uploaded ? (
                <Notice tone="ok">
                    {uiText('track_uploaded_and_added_to_the_background_playlist')}
                </Notice>
            ) : null}

            <section className="mb-5 grid gap-3 md:grid-cols-3">
                <MetricTile
                    label={uiText('tracks')}
                    value={String(tracks.length)}
                    detail={uiText('music_assets_in_library')}
                />
                <MetricTile
                    label={uiText('ready')}
                    value={String(readyTracks.length)}
                    detail={uiText('available_to_the_output_renderer')}
                    tone={readyTracks.length ? 'ok' : 'warn'}
                />
                <MetricTile
                    label={uiText('runtime')}
                    value={`${Math.round(totalDuration / 60)}m`}
                    detail={uiText('known_playlist_duration')}
                    tone="info"
                />
            </section>

            <section className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
                <MusicBulkUpload />

                <section className="surface-panel p-4">
                    <FormHeader
                        title={uiText('playback_rule')}
                        detail={uiText(
                            'music_plays_during_slide_image_and_visual_fallback_blocks_video_ad_promo_and_live_blo',
                        )}
                    />
                    <div className="mt-4 grid gap-2 text-xs leading-5">
                        <p className="rounded-md border border-line bg-panel-soft px-3 py-2.5 text-muted">
                            {uiText(
                                'video_blocks_lead_with_their_own_audio_and_automatically_suppress_the_playlist',
                            )}
                        </p>
                        <p className="rounded-md border border-line bg-panel-soft px-3 py-2.5 text-muted">
                            {uiText(
                                'tracks_rotate_automatically_in_order_a_single_ready_track_loops_continuously',
                            )}
                        </p>
                    </div>
                </section>
            </section>

            <div className="surface-panel overflow-hidden">
                <div className="border-b border-line bg-panel-soft px-4 py-3">
                    <h2 className="font-display text-base font-semibold text-ink">
                        {uiText('playlist_queue')}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                        {uiText('click_any_track_row_to_adjust_order_duration_or_readiness_status')}
                    </p>
                </div>
                {tracks.map((track) => (
                    <details key={track.id} className="group border-b border-line last:border-b-0">
                        <summary className="grid cursor-pointer list-none gap-3 px-4 py-3.5 transition-colors hover:bg-surface-high md:grid-cols-[minmax(0,1fr)_80px_110px_120px_96px] md:items-center marker:hidden">
                            <div className="min-w-0">
                                <p className="truncate font-semibold text-ink">{track.title}</p>
                                <p className="mt-0.5 truncate text-xs text-muted">
                                    {track.sourceType} · {musicCredit(track)} ·{' '}
                                    {track.url ? 'source linked' : 'missing source'}
                                </p>
                            </div>
                            <span className="font-technical text-xs text-muted">
                                #{playlistOrder(track)}
                            </span>
                            <span className="font-technical text-xs text-muted">
                                {track.durationSeconds
                                    ? `${track.durationSeconds}s`
                                    : 'No duration'}
                            </span>
                            <StatusPill
                                status={track.status === 'ready' && track.url ? 'ready' : 'review'}
                                label={
                                    track.status === 'ready' && track.url ? 'In playlist' : 'Review'
                                }
                            />
                            <span className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-xs font-semibold text-ink group-open:bg-surface-selected-positive group-open:text-info-strong">
                                {uiText('edit')}
                                <ChevronDown
                                    size={13}
                                    aria-hidden="true"
                                    className="transition-transform group-open:rotate-180"
                                />
                            </span>
                        </summary>
                        <div className="border-t border-line bg-panel-soft p-4">
                            <MusicEditForm track={track} action={editTrack} />
                        </div>
                    </details>
                ))}
                {tracks.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_music_tracks_yet')}>
                            {uiText(
                                'upload_an_mp3_above_to_create_the_first_background_playlist_track',
                            )}
                        </EmptyState>
                    </div>
                ) : null}
            </div>
        </AdminShell>
    );
}

function MusicEditForm({
    track,
    action,
}: {
    track: MediaAsset;
    action: (formData: FormData) => Promise<void>;
}) {
    const uiText = useUiTranslations('workspaceCopy');

    return (
        <form action={action} className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="id" value={track.id} />
            <Field label={uiText('track_title')} className="lg:col-span-2">
                <input
                    name="title"
                    required
                    defaultValue={track.title}
                    placeholder={uiText('track_title')}
                    className="px-3 py-2 text-sm font-normal"
                />
            </Field>
            <Field label={uiText('source')}>
                <select
                    name="source_type"
                    defaultValue={track.sourceType}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="uploaded">{uiText('uploaded_audio')}</option>
                </select>
            </Field>
            <Field label={uiText('status')}>
                <select
                    name="status"
                    defaultValue={track.status}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="draft">{uiText('draft')}</option>
                    <option value="ready">{uiText('ready')}</option>
                    <option value="failed">{uiText('failed')}</option>
                    <option value="archived">{uiText('archived')}</option>
                </select>
            </Field>
            <Field label={uiText('playlist_order')}>
                <input
                    name="playlist_order"
                    type="number"
                    min="1"
                    defaultValue={playlistOrder(track)}
                    placeholder="1"
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('duration_sec')}>
                <input
                    name="duration_seconds"
                    type="number"
                    min="1"
                    defaultValue={track.durationSeconds ?? ''}
                    placeholder="180"
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('audio_url')} className="lg:col-span-2">
                <input
                    name="url"
                    defaultValue={track.url ?? ''}
                    placeholder={uiText('audio_url')}
                    className="px-3 py-2 text-sm font-normal"
                />
            </Field>
            <Field label={uiText('notes')} className="md:col-span-2 lg:col-span-3">
                <input
                    name="description"
                    defaultValue={track.description ?? ''}
                    placeholder={uiText('optional_notes_or_attribution')}
                    className="px-3 py-2 text-sm font-normal"
                />
            </Field>
            <div className="flex items-end">
                <SubmitButton className="btn-primary w-full" pendingLabel={uiText('saving_track')}>
                    {uiText('save_track')}
                </SubmitButton>
            </div>
        </form>
    );
}

function playlistOrder(track: MediaAsset) {
    const value = Number(track.metadata?.playlist_order ?? 999);

    return Number.isFinite(value) ? value : 999;
}

function musicCredit(track: MediaAsset) {
    const music = track.metadata?.music;

    if (!music || typeof music !== 'object' || Array.isArray(music)) {
        return 'metadata pending';
    }
    const record = music as Record<string, unknown>;
    const artist =
        typeof record.artist === 'string' && record.artist.trim() ? record.artist.trim() : '';
    const album =
        typeof record.album === 'string' && record.album.trim() ? record.album.trim() : '';

    return [artist, album].filter(Boolean).join(' · ') || 'metadata pending';
}
