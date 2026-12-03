import { ScheduleContentLink } from '@/components/admin/schedule-content-link';
import { isoDateInTimezone, PLAYOUT_TIMEZONE } from '@/lib/helpers/time';
import { getTranslations as getUiTranslations } from 'next-intl/server';
import { useTranslations as useUiTranslations } from 'next-intl';
import { ChevronDown, Eye, Plus, UserPlus } from 'lucide-react';

import { AdminShell } from '@/components/admin/admin-shell';
import { ConfirmSubmitButton } from '@/components/forms/confirm-submit-button';
import { CsrfInput } from '@/components/forms/csrf-input';
import { CsrfRefreshingForm } from '@/components/forms/csrf-refreshing-form';
import { SubmitButton } from '@/components/forms/submit-button';
import { MediaFilePicker } from '@/components/media/media-file-picker';
import { EmptyState, Field, FormHeader, MetricTile } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { getGuests, getSlides } from '@/lib/data';
import { slidePreviewHref } from '@/lib/helpers/slide-preview';
import {
    archiveGuest,
    archiveGuestPlate,
    createGuest,
    createGuestPlate,
    updateGuest,
    updateGuestPlate,
} from '@/lib/mutations';

import type { GuestStatus } from '@/lib/types';

export const dynamic = 'force-dynamic';

const CATEGORIES = ['bitcoin', 'macro', 'markets', 'policy', 'technology', 'culture'];

export default async function GuestsPage() {
    const uiText = await getUiTranslations('workspaceCopy');

    const [guests, slides] = await Promise.all([getGuests(), getSlides()]);
    const guestPlates = slides.filter((slide) => slide.templateId === 'guest-lineup');

    async function addGuest(formData: FormData) {
        'use server';
        const result = await createGuest(readGuestForm(formData));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function saveGuest(formData: FormData) {
        'use server';
        const result = await updateGuest({
            id: String(formData.get('id')),
            ...readGuestForm(formData),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function removeGuest(formData: FormData) {
        'use server';
        const result = await archiveGuest(String(formData.get('id')));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function addPlate(formData: FormData) {
        'use server';
        const result = await createGuestPlate(readPlateForm(formData));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function savePlate(formData: FormData) {
        'use server';
        const result = await updateGuestPlate({
            slideId: String(formData.get('slide_id')),
            ...readPlateForm(formData),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function removePlate(formData: FormData) {
        'use server';
        const result = await archiveGuestPlate(String(formData.get('slide_id')));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    const readyGuests = guests.filter((guest) => guest.status === 'ready');
    const selectableGuests = guests.filter((guest) => guest.status !== 'archived');

    return (
        <AdminShell
            title={uiText('guests')}
            description={uiText('editorial_guest_records_and_reusable_guest_lineup_plates_for_on_air_rotation')}
        >
            <section className="mb-5 grid gap-3 md:grid-cols-3">
                <MetricTile
                    label={uiText('ready_guests')}
                    value={String(readyGuests.length)}
                    detail={uiText('eligible_for_lineup_plates')}
                    tone="ok"
                />
                <MetricTile
                    label={uiText('total_records')}
                    value={String(guests.length)}
                    detail={`${guestPlates.length} lineup plate${guestPlates.length === 1 ? '' : 's'}`}
                    tone="info"
                />
                <MetricTile
                    label={uiText('plate_rotation')}
                    value="9s"
                    detail={uiText('per_guest_card_on_air')}
                />
            </section>

            {/* Guest Lineup Plates — catalog first */}
            <section className="surface-panel mb-5 overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('guest_lineup_plates')}
                        detail={uiText('create_individual_guest_lineup_plates_each_plate_preserves_its_own_selected_guests_an')}
                    />
                </div>
                <details className="group border-b border-line" open={guestPlates.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <Plus size={15} aria-hidden="true" />
                            {uiText('new_guest_plate')}</span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <form
                        action={addPlate}
                        className="grid gap-3 border-t border-line bg-panel-soft p-4 lg:grid-cols-[1fr_140px_140px]"
                    >
                        <Field label={uiText('plate_title')}>
                            <input
                                name="title"
                                required
                                placeholder={uiText('morning_show_lineup')}
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('duration_sec')}>
                            <input
                                name="default_duration_seconds"
                                type="number"
                                min="1"
                                defaultValue="30"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('status')}>
                            <select
                                name="status"
                                defaultValue="ready"
                                className="px-3 py-2 text-sm font-normal"
                            >
                                <option value="ready">{uiText('ready')}</option>
                                <option value="draft">{uiText('draft')}</option>
                            </select>
                        </Field>
                        <GuestCheckboxes guests={readyGuests} />
                        <div className="lg:col-span-3">
                            <SubmitButton className="btn-primary" pendingLabel={uiText('creating_plate')}>
                                {uiText('create_guest_plate')}</SubmitButton>
                        </div>
                    </form>
                </details>

                {guestPlates.map((plate) => {
                    const selectedIds = guestIdsFromMetadata(plate.metadata);

                    return (
                        <div key={plate.id} className="border-b border-line p-4 last:border-b-0">
                            <form
                                action={savePlate}
                                className="grid gap-3 lg:grid-cols-[1fr_140px_140px_auto]"
                            >
                                <input type="hidden" name="slide_id" value={plate.id} />
                                <Field label={uiText('plate_title')}>
                                    <input
                                        name="title"
                                        required
                                        defaultValue={plate.title}
                                        className="px-3 py-2 text-sm font-normal"
                                    />
                                </Field>
                                <Field label={uiText('duration_sec')}>
                                    <input
                                        name="default_duration_seconds"
                                        type="number"
                                        min="1"
                                        defaultValue={plate.defaultDurationSeconds ?? 30}
                                        className="px-3 py-2 font-technical text-sm font-normal"
                                    />
                                </Field>
                                <Field label={uiText('status')}>
                                    <select
                                        name="status"
                                        defaultValue={plate.status}
                                        className="px-3 py-2 text-sm font-normal"
                                    >
                                        <option value="ready">{uiText('ready')}</option>
                                        <option value="draft">{uiText('draft')}</option>
                                        <option value="archived">{uiText('archived')}</option>
                                    </select>
                                </Field>
                                <div className="flex items-end">
                                    <ScheduleContentLink slideId={plate.id} ready={plate.status === 'ready'} defaultDate={isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE)} />
<a
                                        className="btn-secondary w-full justify-center gap-1.5"
                                        href={slidePreviewHref(plate.id)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Eye size={14} aria-hidden="true" />
                                        {uiText('preview')}</a>
                                </div>
                                <GuestCheckboxes
                                    guests={selectableGuests}
                                    selectedIds={selectedIds}
                                />
                                <div className="flex flex-wrap gap-2 lg:col-span-4">
                                    <SubmitButton className="btn-primary" pendingLabel={uiText('saving')}>
                                        {uiText('save_plate')}</SubmitButton>
                                    <ConfirmSubmitButton
                                        title={`Archive ${plate.title}?`}
                                        message="Archive this Guest Lineup plate? It will be hidden from normal scheduling."
                                        confirmLabel="Archive"
                                        formAction={removePlate}
                                        className="btn-danger"
                                    >
                                        {uiText('archive')}</ConfirmSubmitButton>
                                </div>
                            </form>
                        </div>
                    );
                })}
                {guestPlates.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_guest_plates_yet')}>
                            {uiText('create_one_plate_per_lineup_above_then_schedule_it_like_any_other_graphic')}</EmptyState>
                    </div>
                ) : null}
            </section>

            {/* Guest Directory — catalog first */}
            <section className="surface-panel overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('guest_directory')}
                        detail={uiText('guests_marked_ready_appear_in_lineup_pickers_drafts_stay_out_of_playout')}
                    />
                </div>
                <details className="group border-b border-line" open={guests.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <UserPlus size={15} aria-hidden="true" />
                            {uiText('add_new_guest')}</span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <form
                        action={addGuest}
                        className="grid gap-3 border-t border-line bg-panel-soft p-4 lg:grid-cols-4"
                    >
                        <GuestFields />
                        <div className="lg:col-span-4">
                            <SubmitButton className="btn-primary" pendingLabel={uiText('adding_guest')}>
                                {uiText('add_guest')}</SubmitButton>
                        </div>
                    </form>
                </details>

                {guests.map((guest) => (
                    <details
                        key={guest.id}
                        className="group border-b border-line last:border-b-0"
                    >
                        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface-high marker:hidden">
                            <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md bg-panel-soft text-xs font-black text-ink"
                                style={{ border: `2px solid ${safeColor(guest.color)}` }}
                            >
                                {guest.photoUrl ? (
                                    <img
                                        src={guest.photoUrl}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    initialsFor(guest.name)
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-ink">{guest.name}</p>
                                <p className="truncate text-xs text-muted">
                                    {[guest.role, guest.company, guest.program]
                                        .filter(Boolean)
                                        .join(' · ') || 'No details'}
                                </p>
                            </div>
                            <StatusPill status={guest.status} />
                            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 text-xs font-semibold text-ink group-open:bg-surface-selected-positive group-open:text-info-strong">
                                {uiText('edit')}<ChevronDown
                                    size={13}
                                    aria-hidden="true"
                                    className="transition-transform group-open:rotate-180"
                                />
                            </span>
                        </summary>
                        <div className="border-t border-line bg-panel-soft p-4">
                            <form action={saveGuest} className="grid gap-3 lg:grid-cols-4">
                                <input type="hidden" name="id" value={guest.id} />
                                <GuestFields guest={guest} />
                                <div className="flex flex-wrap gap-2 lg:col-span-4">
                                    <SubmitButton className="btn-primary" pendingLabel={uiText('saving')}>
                                        {uiText('save_guest')}</SubmitButton>
                                    <ConfirmSubmitButton
                                        title={`Archive ${guest.name}?`}
                                        message="Archive this guest record? They will be removed from active lineup pickers."
                                        confirmLabel="Archive"
                                        formAction={removeGuest}
                                        className="btn-danger"
                                    >
                                        {uiText('archive')}</ConfirmSubmitButton>
                                </div>
                            </form>
                            <div className="mt-4 grid gap-3 lg:grid-cols-2">
                                <GuestMediaUploadForm
                                    guestId={guest.id}
                                    kind="photo"
                                    title={`${guest.name} photo`}
                                />
                                <GuestMediaUploadForm
                                    guestId={guest.id}
                                    kind="video"
                                    title={`${guest.name} video`}
                                />
                            </div>
                        </div>
                    </details>
                ))}
                {guests.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_guests_yet')}>
                            {uiText('add_the_first_guest_above_then_create_or_schedule_a_guest_lineup_plate')}</EmptyState>
                    </div>
                ) : null}
            </section>
        </AdminShell>
    );
}

function GuestFields({ guest }: { guest?: Awaited<ReturnType<typeof getGuests>>[number] }) {
    const uiText = useUiTranslations('workspaceCopy');

    return (
        <>
            <input type="hidden" name="photo_asset_id" value={guest?.photoAssetId ?? ''} />
            <input type="hidden" name="video_asset_id" value={guest?.videoAssetId ?? ''} />
            <Field label={uiText('name')}>
                <input
                    name="name"
                    required
                    defaultValue={guest?.name ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('guest_name')}
                />
            </Field>
            <Field label={uiText('role')}>
                <input
                    name="role"
                    defaultValue={guest?.role ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('founder_analyst_host')}
                />
            </Field>
            <Field label={uiText('company')}>
                <input
                    name="company"
                    defaultValue={guest?.company ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('company')}
                />
            </Field>
            <Field label={uiText('status')}>
                <select
                    name="status"
                    defaultValue={guest?.status ?? 'ready'}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="ready">{uiText('ready')}</option>
                    <option value="draft">{uiText('draft')}</option>
                    <option value="archived">{uiText('archived')}</option>
                </select>
            </Field>
            <Field label={uiText('host')}>
                <input
                    name="host"
                    defaultValue={guest?.host ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('broadcast_planner_host')}
                />
            </Field>
            <Field label={uiText('program')}>
                <input
                    name="program"
                    defaultValue={guest?.program ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('opening_bell')}
                />
            </Field>
            <Field label={uiText('category')}>
                <select
                    name="category"
                    defaultValue={guest?.category ?? 'markets'}
                    className="px-3 py-2 text-sm font-normal"
                >
                    {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                            {category}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label={uiText('appearance_time')} hint="24-hour clock from browser datetime picker.">
                <input
                    name="appearance_at"
                    type="datetime-local"
                    defaultValue={toLocalInputValue(guest?.appearanceAt)}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('photo_url')} className="lg:col-span-2">
                <input
                    name="photo_url"
                    type="url"
                    defaultValue={guest?.photoUrl ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('https_or_upload_below')}
                />
            </Field>
            <Field label={uiText('video_url')} className="lg:col-span-2">
                <input
                    name="video_url"
                    type="url"
                    defaultValue={guest?.videoUrl ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder={uiText('https_or_upload_below')}
                />
            </Field>
            <Field label={uiText('accent_color')}>
                <input
                    name="color"
                    type="color"
                    defaultValue={safeColor(guest?.color)}
                    className="h-10 w-full cursor-pointer rounded-md border border-line-strong bg-surface px-1.5 py-1"
                />
            </Field>
            <Field label={uiText('order')}>
                <input
                    name="sort_order"
                    type="number"
                    defaultValue={guest?.sortOrder ?? 0}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
        </>
    );
}

function GuestCheckboxes({
    guests,
    selectedIds = [],
}: {
    guests: Awaited<ReturnType<typeof getGuests>>;
    selectedIds?: string[];
}) {
    const uiText = useUiTranslations('workspaceCopy');

    const selected = new Set(selectedIds);

    return (
        <div className="grid gap-2.5 rounded-lg border border-line bg-surface p-3.5 lg:col-span-full">
            <p className="technical-label text-[10px] text-muted">{uiText('guests_in_this_plate')}</p>
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                {guests.map((guest) => (
                    <label
                        key={guest.id}
                        className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md border border-line bg-panel-soft px-2.5 py-2 text-sm hover:border-line-strong hover:bg-surface-high"
                    >
                        <input
                            type="checkbox"
                            name="guest_ids"
                            value={guest.id}
                            defaultChecked={selected.has(guest.id)}
                        />
                        <span className="min-w-0 truncate text-ink">
                            {guest.name}{' '}
                            <span className="text-xs text-muted">
                                {[
                                    guest.program,
                                    guest.category,
                                    guest.status !== 'ready' ? guest.status : '',
                                ]
                                    .filter(Boolean)
                                    .join(' · ')}
                            </span>
                        </span>
                    </label>
                ))}
            </div>
            {guests.length === 0 ? (
                <p className="text-xs text-muted">{uiText('no_ready_guests_yet')}</p>
            ) : null}
        </div>
    );
}

function GuestMediaUploadForm({
    guestId,
    kind,
    title,
}: {
    guestId: string;
    kind: 'photo' | 'video';
    title: string;
}) {
    return (
        <CsrfRefreshingForm
            action="/api/guests/upload"
            method="post"
            encType="multipart/form-data"
            className="rounded-lg border border-line bg-surface p-3.5"
        >
            <CsrfInput />
            <input type="hidden" name="guest_id" value={guestId} />
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="title" value={title} />
            <input type="hidden" name="return_to" value="/admin/guests?uploaded=1" />
            <input type="hidden" name="orientation" value="auto" />
            <FormHeader
                title={kind === 'photo' ? 'Upload photo' : 'Upload video'}
                detail={
                    kind === 'photo'
                        ? 'Image replaces the photo URL for this guest.'
                        : 'Short muted video becomes the hero media for this guest.'
                }
            />
            <div className="mt-3 grid gap-3">
                <MediaFilePicker includeAudio={false} compact />
                <button className="btn-secondary">
                    {kind === 'photo' ? 'Upload photo' : 'Upload video'}
                </button>
            </div>
        </CsrfRefreshingForm>
    );
}

function readGuestForm(formData: FormData) {
    return {
        name: String(formData.get('name') || '').trim(),
        role: String(formData.get('role') || '').trim(),
        company: String(formData.get('company') || '').trim(),
        host: String(formData.get('host') || '').trim(),
        program: String(formData.get('program') || '').trim(),
        category: String(formData.get('category') || 'markets').trim(),
        appearanceAt: datetimeLocalToIso(String(formData.get('appearance_at') || '')),
        photoUrl: String(formData.get('photo_url') || '').trim(),
        photoAssetId: String(formData.get('photo_asset_id') || '').trim(),
        videoUrl: String(formData.get('video_url') || '').trim(),
        videoAssetId: String(formData.get('video_asset_id') || '').trim(),
        color: safeColor(String(formData.get('color') || '')),
        sortOrder: Number(formData.get('sort_order') || 0) || 0,
        status: String(formData.get('status') || 'ready') as GuestStatus,
    };
}

function readPlateForm(formData: FormData) {
    return {
        title: String(formData.get('title') || '').trim(),
        guestIds: formData.getAll('guest_ids').map(String),
        defaultDurationSeconds: Number(formData.get('default_duration_seconds') || 30) || 30,
        status: String(formData.get('status') || 'ready'),
    };
}

function guestIdsFromMetadata(metadata: Record<string, unknown> | null | undefined) {
    const guestIds = metadata?.guestIds;

    return Array.isArray(guestIds) ? guestIds.map(String).filter(Boolean) : [];
}

function datetimeLocalToIso(value: string) {
    if (!value) {
        return '';
    }
    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function toLocalInputValue(value?: string | null) {
    if (!value) {
        return '';
    }
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }
    const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

    return offsetDate.toISOString().slice(0, 16);
}

function initialsFor(name: string) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('');
}

function safeColor(value?: string | null) {
    return /^#[0-9a-f]{6}$/i.test(value ?? '') ? value! : '#38bdf8';
}
