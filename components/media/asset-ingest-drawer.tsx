'use client';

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
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<'upload' | 'url'>('upload');

    return (
        <>
            <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
                <Plus size={15} aria-hidden="true" />
                Ingest media
            </button>

            <SlideOverDrawer
                open={open}
                onClose={() => setOpen(false)}
                label="Ingest media"
                eyebrow="Asset intake"
                title="Ingest media to library"
                subtitle="Upload local video, image or audio files, or register a public media URL for server-side verification."
                widthClass="max-w-xl"
            >
                <div className="p-5">
                    <div
                        role="tablist"
                        aria-label="Ingest source"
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
                            Upload file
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
                            Public URL
                        </button>
                    </div>

                    {tab === 'upload' ? uploadForm : publicUrlForm}
                </div>
            </SlideOverDrawer>
        </>
    );
}
