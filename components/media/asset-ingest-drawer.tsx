'use client';
import { useTranslations as useUiTranslations } from 'next-intl';

import { Link as LinkIcon, Plus, UploadCloud } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { SlideOverDrawer } from '@/components/ui/drawer';

export function AssetIngestDrawer({
    uploadForm,
    publicUrlForm,
}: {
    uploadForm: ReactNode;
    publicUrlForm: ReactNode;
}) {
    const uiText = useUiTranslations('workspaceCopy');

    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<'upload' | 'url'>('upload');

    return (
        <>
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
                <Plus size={15} aria-hidden="true" />
                {uiText('ingest_media')}
            </button>

            <SlideOverDrawer
                open={open}
                onClose={() => setOpen(false)}
                label={uiText('ingest_media')}
                eyebrow={uiText('asset_intake')}
                title={uiText('ingest_media_to_library')}
                subtitle={uiText(
                    'upload_local_video_image_or_audio_files_or_register_a_public_media_url_for_server_sid',
                )}
                widthClass="max-w-xl"
            >
                <div className="p-5">
                    <div
                        role="tablist"
                        aria-label={uiText('ingest_source')}
                        className="mb-4 grid grid-cols-2 rounded-md border border-line bg-panel-soft p-1"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab === 'upload'}
                            onClick={() => setTab('upload')}
                            className={[
                                'inline-flex min-h-9 items-center justify-center gap-2 rounded text-sm font-semibold transition-colors',
                                tab === 'upload'
                                    ? 'bg-surface-selected-positive text-info-strong'
                                    : 'text-muted hover:bg-surface-high hover:text-ink',
                            ].join(' ')}
                        >
                            <UploadCloud size={15} aria-hidden="true" />
                            {uiText('upload_file')}
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={tab === 'url'}
                            onClick={() => setTab('url')}
                            className={[
                                'inline-flex min-h-9 items-center justify-center gap-2 rounded text-sm font-semibold transition-colors',
                                tab === 'url'
                                    ? 'bg-surface-selected-positive text-info-strong'
                                    : 'text-muted hover:bg-surface-high hover:text-ink',
                            ].join(' ')}
                        >
                            <LinkIcon size={15} aria-hidden="true" />
                            {uiText('public_url')}
                        </button>
                    </div>

                    {tab === 'upload' ? uploadForm : publicUrlForm}
                </div>
            </SlideOverDrawer>
        </>
    );
}
