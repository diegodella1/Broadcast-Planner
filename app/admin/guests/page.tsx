import { ChevronDown, Eye, Plus, UserPlus } from 'lucide-react';

import { AdminShell } from '@/components/admin/admin-shell';
import { ConfirmSubmitButton } from '@/components/forms/confirm-submit-button';
import { CsrfInput } from '@/components/forms/csrf-input';
import { CsrfRefreshingForm } from '@/components/forms/csrf-refreshing-form';
import { SubmitButton } from '@/components/forms/submit-button';
import { MediaFilePicker } from '@/components/media/media-file-picker';
import { EmptyState, Field, FormHeader, MetricTile } from '@/components/ui';
import { StatusPill } from '@/components/ui/status-pill';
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
            title="Guests"
            description="Editorial guest records and reusable Guest Lineup plates for on-air rotation."
        >
            <section className="mb-5 grid gap-3 md:grid-cols-3">
                <MetricTile
                    label="Ready guests"
                    value={String(readyGuests.length)}
                    detail="Eligible for lineup plates"
                    tone="ok"
                />
                <MetricTile
                    label="Total records"
                    value={String(guests.length)}
                    detail={`${guestPlates.length} lineup plate${guestPlates.length === 1 ? '' : 's'}`}
                    tone="info"
                />
                <MetricTile
                    label="Plate rotation"
                    value="9s"
                    detail="Per guest card on air"
                />
            </section>

            {/* Guest Lineup Plates — catalog first */}
            <section className="surface-panel mb-5 overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title="Guest Lineup plates"
                        detail="Create individual Guest Lineup plates. Each plate preserves its own selected guests and order."
                    />
                </div>
                <details className="group border-b border-line" open={guestPlates.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <Plus size={15} aria-hidden="true" />
                            New guest plate
                        </span>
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
                        <Field label="Plate title">
                            <input
                                name="title"
                                required
                                placeholder="Morning Show Lineup"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label="Duration (sec)">
                            <input
                                name="default_duration_seconds"
                                type="number"
                                min="1"
                                defaultValue="30"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label="Status">
                            <select
                                name="status"
                                defaultValue="ready"
                                className="px-3 py-2 text-sm font-normal"
                            >
                                <option value="ready">Ready</option>
                                <option value="draft">Draft</option>
                            </select>
                        </Field>
                        <GuestCheckboxes guests={readyGuests} />
                        <div className="lg:col-span-3">
                            <SubmitButton className="btn-primary" pendingLabel="Creating plate...">
                                Create guest plate
                            </SubmitButton>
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
                                <Field label="Plate title">
                                    <input
                                        name="title"
                                        required
                                        defaultValue={plate.title}
                                        className="px-3 py-2 text-sm font-normal"
                                    />
                                </Field>
                                <Field label="Duration (sec)">
                                    <input
                                        name="default_duration_seconds"
                                        type="number"
                                        min="1"
                                        defaultValue={plate.defaultDurationSeconds ?? 30}
                                        className="px-3 py-2 font-technical text-sm font-normal"
                                    />
                                </Field>
                                <Field label="Status">
                                    <select
                                        name="status"
                                        defaultValue={plate.status}
                                        className="px-3 py-2 text-sm font-normal"
                                    >
                                        <option value="ready">Ready</option>
                                        <option value="draft">Draft</option>
                                        <option value="archived">Archived</option>
                                    </select>
                                </Field>
                                <div className="flex items-end">
                                    <a
                                        className="btn-secondary w-full justify-center gap-1.5"
                                        href={slidePreviewHref(plate.id)}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <Eye size={14} aria-hidden="true" />
                                        Preview
                                    </a>
                                </div>
                                <GuestCheckboxes
                                    guests={selectableGuests}
                                    selectedIds={selectedIds}
                                />
                                <div className="flex flex-wrap gap-2 lg:col-span-4">
                                    <SubmitButton className="btn-primary" pendingLabel="Saving...">
                                        Save plate
                                    </SubmitButton>
                                    <ConfirmSubmitButton
                                        title={`Archive ${plate.title}?`}
                                        message="Archive this Guest Lineup plate? It will be hidden from normal scheduling."
                                        confirmLabel="Archive"
                                        formAction={removePlate}
                                        className="btn-danger"
                                    >
                                        Archive
                                    </ConfirmSubmitButton>
                                </div>
                            </form>
                        </div>
                    );
                })}
                {guestPlates.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title="No guest plates yet">
                            Create one plate per lineup above, then schedule it like any other
                            graphic.
                        </EmptyState>
                    </div>
                ) : null}
            </section>

            {/* Guest Directory — catalog first */}
            <section className="surface-panel overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title="Guest directory"
                        detail="Guests marked Ready appear in lineup pickers. Drafts stay out of playout."
                    />
                </div>
                <details className="group border-b border-line" open={guests.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <UserPlus size={15} aria-hidden="true" />
                            Add new guest
                        </span>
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
                            <SubmitButton className="btn-primary" pendingLabel="Adding guest...">
                                Add guest
                            </SubmitButton>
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
                                Edit
                                <ChevronDown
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
                                    <SubmitButton className="btn-primary" pendingLabel="Saving...">
                                        Save guest
                                    </SubmitButton>
                                    <ConfirmSubmitButton
                                        title={`Archive ${guest.name}?`}
                                        message="Archive this guest record? They will be removed from active lineup pickers."
                                        confirmLabel="Archive"
                                        formAction={removeGuest}
                                        className="btn-danger"
                                    >
                                        Archive
                                    </ConfirmSubmitButton>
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
                        <EmptyState title="No guests yet">
                            Add the first guest above, then create or schedule a Guest Lineup plate.
                        </EmptyState>
                    </div>
                ) : null}
            </section>
        </AdminShell>
    );
}

function GuestFields({ guest }: { guest?: Awaited<ReturnType<typeof getGuests>>[number] }) {
    return (
        <>
            <input type="hidden" name="photo_asset_id" value={guest?.photoAssetId ?? ''} />
            <input type="hidden" name="video_asset_id" value={guest?.videoAssetId ?? ''} />
            <Field label="Name">
                <input
                    name="name"
                    required
                    defaultValue={guest?.name ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="Guest name"
                />
            </Field>
            <Field label="Role">
                <input
                    name="role"
                    defaultValue={guest?.role ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="Founder, analyst, host..."
                />
            </Field>
            <Field label="Company">
                <input
                    name="company"
                    defaultValue={guest?.company ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="Company"
                />
            </Field>
            <Field label="Status">
                <select
                    name="status"
                    defaultValue={guest?.status ?? 'ready'}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="ready">Ready</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                </select>
            </Field>
            <Field label="Host">
                <input
                    name="host"
                    defaultValue={guest?.host ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="Broadcast Planner host"
                />
            </Field>
            <Field label="Program">
                <input
                    name="program"
                    defaultValue={guest?.program ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="Opening Bell"
                />
            </Field>
            <Field label="Category">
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
            <Field label="Appearance time" hint="24-hour clock from browser datetime picker.">
                <input
                    name="appearance_at"
                    type="datetime-local"
                    defaultValue={toLocalInputValue(guest?.appearanceAt)}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label="Photo URL" className="lg:col-span-2">
                <input
                    name="photo_url"
                    type="url"
                    defaultValue={guest?.photoUrl ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="https://... or upload below"
                />
            </Field>
            <Field label="Video URL" className="lg:col-span-2">
                <input
                    name="video_url"
                    type="url"
                    defaultValue={guest?.videoUrl ?? ''}
                    className="px-3 py-2 text-sm font-normal"
                    placeholder="https://... or upload below"
                />
            </Field>
            <Field label="Accent color">
                <input
                    name="color"
                    type="color"
                    defaultValue={safeColor(guest?.color)}
                    className="h-10 w-full cursor-pointer rounded-md border border-line-strong bg-surface px-1.5 py-1"
                />
            </Field>
            <Field label="Order">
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
    const selected = new Set(selectedIds);

    return (
        <div className="grid gap-2.5 rounded-lg border border-line bg-surface p-3.5 lg:col-span-full">
            <p className="technical-label text-[10px] text-muted">Guests in this plate</p>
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
                <p className="text-xs text-muted">No ready guests yet.</p>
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
