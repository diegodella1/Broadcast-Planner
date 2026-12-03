import { ScheduleContentLink } from '@/components/admin/schedule-content-link';
import { isoDateInTimezone, PLAYOUT_TIMEZONE } from '@/lib/helpers/time';
import { getTranslations as getUiTranslations } from 'next-intl/server';
import { useTranslations as useUiTranslations } from 'next-intl';
import { Archive, ChevronDown, CirclePlus, Eye, Plus, Youtube } from 'lucide-react';
import { eq, ne } from 'drizzle-orm';

import { AdminShell } from '@/components/admin/admin-shell';
import { ConfirmSubmitButton } from '@/components/forms/confirm-submit-button';
import { SubmitButton } from '@/components/forms/submit-button';
import { FallbackSetsPanel } from '@/components/slides/fallback-sets-panel';
import { EmptyState, Field, FormHeader, MetricTile } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { getAssets, getSlides } from '@/lib/data';
import { getDb } from '@/lib/db/client';
import { programBlocks, scheduledLayers } from '@/lib/db/schema';
import { getGlobalFallbackCarousel } from '@/lib/fallback-carousel';
import { slidePreviewHref } from '@/lib/helpers/slide-preview';
import {
    activateFallbackCarouselSet,
    archiveSlideAsset,
    createSlideAsset,
    createWeatherPlate,
    createYouTubeSlide,
    deleteFallbackCarouselSet,
    saveFallbackCarouselSet,
    updateWeatherPlate,
} from '@/lib/mutations';
import { SLIDE_TEMPLATES, type SlideTemplateEntry } from '@/lib/slides/registry';
import { getYouTubeSlideConfig, isYouTubeSlide } from '@/lib/slides/youtube';

import type { SlideAsset } from '@/lib/types';

export const dynamic = 'force-dynamic';

const DEPRECATED_TEMPLATE_IDS = new Set(['news', 'show', 'video']);

const TEMPLATE_GROUPS: ReadonlyArray<{
    title: string;
    detail: string;
    ids: ReadonlyArray<SlideTemplateEntry['id']>;
}> = [
    {
        title: 'Core broadcast plates',
        detail: 'The plates we are actively improving and scheduling.',
        ids: ['guest-lineup', 'weather', 'debt', 'strc', 'sata'],
    },
    {
        title: 'Market open plates',
        detail: 'Regional index boards with market-clock context.',
        ids: [
            'us-market-open',
            'japan-market-open',
            'uk-market-open',
            'china-market-open',
            'saudi-market-open',
        ],
    },
    {
        title: 'Market data plates',
        detail: 'BTC-relative markets, metals, oil and FX surfaces.',
        ids: ['metals', 'gold', 'silver', 'oil', 'fx'],
    },
];

const SYSTEM_SLIDE_PRESETS = SLIDE_TEMPLATES.map((template) => ({
    title: `${template.label} plate`,
    templateId: template.id,
    content: `System slide: ${template.label}. Uses live data when available and safe fallback data otherwise.`,
}));

export default async function SlidesPage() {
    const uiText = await getUiTranslations('workspaceCopy');

    const [slides, assets, fallbackCarousel] = await Promise.all([
        getSlides(),
        getAssets(),
        getGlobalFallbackCarousel(),
    ]);
    const activeSlides = slides.filter((slide) => slide.status !== 'archived');
    const archivedSlides = slides.filter((slide) => slide.status === 'archived');
    const currentTemplateIds = new Set(SLIDE_TEMPLATES.map((template) => template.id));
    const activeByTemplate = new Map(
        activeSlides
            .filter((slide) => slide.templateId)
            .map((slide) => [slide.templateId as string, slide]),
    );
    const missingPresets = SYSTEM_SLIDE_PRESETS.filter(
        (preset) => !activeByTemplate.has(preset.templateId),
    );
    const legacySlides = activeSlides.filter((slide) => isLegacySlide(slide, currentTemplateIds));
    const weatherPlates = activeSlides.filter((slide) => slide.templateId === 'weather');
    const youtubeSlides = activeSlides.filter(isYouTubeSlide);
    const customSlides = activeSlides.filter(
        (slide) =>
            !slide.templateId &&
            !isYouTubeSlide(slide) &&
            !isLegacySlide(slide, currentTemplateIds),
    );
    const scheduledSlideIds = await getScheduledSlideIds();

    async function addSlide(formData: FormData) {
        'use server';
        const slideType = String(formData.get('slide_type'));
        const defaultDurationSeconds =
            Number(formData.get('default_duration_seconds') || 0) || undefined;
        const templateId =
            slideType === 'template' ? String(formData.get('template_id') || '') : undefined;
        const result = await createSlideAsset({
            title: String(formData.get('title')),
            slideType,
            content: String(formData.get('content') || ''),
            imageUrl: String(formData.get('image_url') || ''),
            ...(defaultDurationSeconds !== undefined ? { defaultDurationSeconds } : {}),
            ...(templateId !== undefined && templateId !== '' ? { templateId } : {}),
            status: String(formData.get('status') || 'ready'),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function addSystemSlide(formData: FormData) {
        'use server';
        const templateId = String(formData.get('template_id'));
        const existing = await getSlides();

        if (
            existing.some((slide) => slide.templateId === templateId && slide.status !== 'archived')
        ) {
            return;
        }
        const result = await createSlideAsset({
            title: String(formData.get('title')),
            slideType: 'template',
            templateId,
            content: String(formData.get('content') || ''),
            defaultDurationSeconds: Number(formData.get('default_duration_seconds') || 30),
            status: 'ready',
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function addAllSystemSlides() {
        'use server';
        const existing = await getSlides();
        const existingTemplateIds = new Set(
            existing
                .filter((slide) => slide.status !== 'archived')
                .map((slide) => slide.templateId)
                .filter(Boolean),
        );

        for (const preset of SYSTEM_SLIDE_PRESETS) {
            if (existingTemplateIds.has(preset.templateId)) {
                continue;
            }
            const result = await createSlideAsset({
                title: preset.title,
                slideType: 'template',
                templateId: preset.templateId,
                content: preset.content,
                defaultDurationSeconds: 30,
                status: 'ready',
            });

            if (!result.success) {
                throw new Error(result.error);
            }
        }
    }

    async function archiveSlide(formData: FormData) {
        'use server';
        const result = await archiveSlideAsset(String(formData.get('slide_id')));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function addWeatherPlate(formData: FormData) {
        'use server';
        const result = await createWeatherPlate({
            title: String(formData.get('title') || ''),
            locationName: String(formData.get('location_name') || ''),
            lat: Number(formData.get('lat')),
            lon: Number(formData.get('lon')),
            defaultDurationSeconds: Number(formData.get('default_duration_seconds') || 30),
            status: String(formData.get('status') || 'ready'),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function addYouTubeSlide(formData: FormData) {
        'use server';
        const result = await createYouTubeSlide({
            title: String(formData.get('title') || ''),
            url: String(formData.get('youtube_url') || ''),
            zoom: String(formData.get('zoom') || '1'),
            muted: formData.get('muted') === 'on',
            loop: formData.get('loop') === 'on',
            startSeconds: Number(formData.get('start_seconds') || 0),
            defaultDurationSeconds: Number(formData.get('default_duration_seconds') || 30),
            status: String(formData.get('status') || 'ready'),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function updateWeatherPlateAction(formData: FormData) {
        'use server';
        const result = await updateWeatherPlate({
            slideId: String(formData.get('slide_id') || ''),
            title: String(formData.get('title') || ''),
            locationName: String(formData.get('location_name') || ''),
            lat: Number(formData.get('lat')),
            lon: Number(formData.get('lon')),
            defaultDurationSeconds: Number(formData.get('default_duration_seconds') || 30),
            status: String(formData.get('status') || 'ready'),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function archiveLegacySlides() {
        'use server';
        const existing = await getSlides();
        const currentIds = new Set(SLIDE_TEMPLATES.map((template) => template.id));

        for (const slide of existing) {
            if (slide.status === 'archived') {
                continue;
            }

            if (!isLegacySlide(slide, currentIds)) {
                continue;
            }
            const result = await archiveSlideAsset(slide.id);

            if (!result.success) {
                throw new Error(result.error);
            }
        }
    }

    async function saveFallbackSet(formData: FormData) {
        'use server';
        const result = await saveFallbackCarouselSet({
            setId: String(formData.get('set_id') || '') || undefined,
            name: String(formData.get('name') || ''),
            cards: formData.getAll('item_ids').map((itemId, index) => {
                const kind = String(formData.getAll('item_kinds')[index] || 'slide');

                return {
                    id: String(itemId),
                    kind,
                    durationSeconds: Number(formData.getAll('durations')[index] || 30),
                };
            }),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function activateFallbackSet(formData: FormData) {
        'use server';
        const result = await activateFallbackCarouselSet(String(formData.get('set_id') || ''));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function deleteFallbackSet(formData: FormData) {
        'use server';
        const result = await deleteFallbackCarouselSet(String(formData.get('set_id') || ''));

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    return (
        <AdminShell
            title={uiText('graphics_plates')}
            description={uiText(
                'broadcast_ready_data_plates_weather_cards_youtube_slides_and_fallback_carousels',
            )}
        >
            <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricTile
                    label={uiText('current_templates')}
                    value={String(SLIDE_TEMPLATES.length)}
                    detail={uiText('supported_system_plates')}
                    tone="info"
                />
                <MetricTile
                    label={uiText('ready_in_library')}
                    value={String(activeByTemplate.size)}
                    detail={uiText('initialized_templates')}
                    tone="ok"
                />
                <MetricTile
                    label={uiText('missing')}
                    value={String(missingPresets.length)}
                    detail={uiText('available_to_create')}
                    tone={missingPresets.length ? 'warn' : 'ok'}
                />
                <MetricTile
                    label={uiText('legacy_active')}
                    value={String(legacySlides.length)}
                    detail={uiText('outside_current_set')}
                    tone={legacySlides.length ? 'warn' : 'neutral'}
                />
            </section>

            <div id="fallback-sets">
                <FallbackSetsPanel
                    slides={activeSlides}
                    assets={assets}
                    carousel={fallbackCarousel}
                    saveSet={saveFallbackSet}
                    activateSet={activateFallbackSet}
                    deleteSet={deleteFallbackSet}
                />
            </div>

            <section className="surface-panel mb-5 p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <FormHeader
                        title={uiText('current_system_plates')}
                        detail={uiText(
                            'supported_plates_for_daily_scheduling_create_missing_plates_once_then_schedule_them_f',
                        )}
                    />
                    {missingPresets.length > 0 ? (
                        <form action={addAllSystemSlides}>
                            <SubmitButton className="btn-primary" pendingLabel={uiText('creating')}>
                                {uiText('create_missing_plates')}
                                {missingPresets.length})
                            </SubmitButton>
                        </form>
                    ) : null}
                </div>
                <div className="mt-5 grid gap-4">
                    {TEMPLATE_GROUPS.map((group) => (
                        <section
                            key={group.title}
                            className="rounded-lg border border-line bg-panel-soft p-3.5"
                        >
                            <div className="mb-3">
                                <h2 className="font-display text-sm font-semibold text-ink">
                                    {group.title}
                                </h2>
                                <p className="text-xs text-muted">{group.detail}</p>
                            </div>
                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                {group.ids.map((templateId) => {
                                    const template = SLIDE_TEMPLATES.find(
                                        (entry) => entry.id === templateId,
                                    );

                                    if (!template) {
                                        return null;
                                    }
                                    const slide = activeByTemplate.get(template.id);
                                    const preset = SYSTEM_SLIDE_PRESETS.find(
                                        (item) => item.templateId === template.id,
                                    );

                                    return (
                                        <SystemTemplateCard
                                            key={template.id}
                                            template={template}
                                            slide={slide}
                                            preset={preset}
                                            addSystemSlide={addSystemSlide}
                                            archiveSlide={archiveSlide}
                                        />
                                    );
                                })}
                            </div>
                        </section>
                    ))}
                </div>
            </section>

            {/* Weather plates — catalog-first with collapsible creator */}
            <section id="weather" className="surface-panel mb-5 overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('weather_plates')}
                        detail={uiText(
                            'city_specific_weather_cards_each_plate_stores_its_own_city_name_latitude_and_longitud',
                        )}
                    />
                </div>
                <details className="group border-b border-line" open={weatherPlates.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <Plus size={15} aria-hidden="true" />
                            {uiText('new_weather_plate')}
                        </span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <form
                        action={addWeatherPlate}
                        className="grid gap-3 border-t border-line bg-panel-soft p-4 md:grid-cols-2 lg:grid-cols-6"
                    >
                        <Field label={uiText('plate_title')} className="lg:col-span-2">
                            <input
                                name="title"
                                required
                                placeholder={uiText('buenos_aires_weather')}
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('city_label')}>
                            <input
                                name="location_name"
                                required
                                placeholder="Buenos Aires"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('latitude')}>
                            <input
                                name="lat"
                                required
                                type="number"
                                step="any"
                                min="-90"
                                max="90"
                                placeholder="-34.6037"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('longitude')}>
                            <input
                                name="lon"
                                required
                                type="number"
                                step="any"
                                min="-180"
                                max="180"
                                placeholder="-58.3816"
                                className="px-3 py-2 font-technical text-sm font-normal"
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
                            <select name="status" className="px-3 py-2 text-sm font-normal">
                                <option value="ready">{uiText('ready')}</option>
                                <option value="draft">{uiText('draft')}</option>
                            </select>
                        </Field>
                        <div className="flex items-end lg:col-span-5">
                            <SubmitButton className="btn-primary" pendingLabel={uiText('creating')}>
                                {uiText('create_weather_plate')}
                            </SubmitButton>
                        </div>
                    </form>
                </details>

                {weatherPlates.map((slide) => (
                    <WeatherPlateRow
                        key={slide.id}
                        slide={slide}
                        updateWeatherPlateAction={updateWeatherPlateAction}
                        archiveSlide={archiveSlide}
                    />
                ))}
                {weatherPlates.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_city_weather_plates')}>
                            {uiText('create_buenos_aires_miami_madrid_or_any_city_above')}
                        </EmptyState>
                    </div>
                ) : null}
            </section>

            {/* YouTube video slides */}
            <section className="surface-panel mb-5 overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('youtube_video_slides')}
                        detail={uiText(
                            'fullscreen_youtube_slides_for_fallback_loops_promos_or_scheduled_blocks_with_clean_co',
                        )}
                    />
                </div>
                <details className="group border-b border-line" open={youtubeSlides.length === 0}>
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <Youtube size={15} aria-hidden="true" />
                            {uiText('new_youtube_slide')}
                        </span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <form
                        action={addYouTubeSlide}
                        className="grid gap-3 border-t border-line bg-panel-soft p-4 md:grid-cols-2 lg:grid-cols-6"
                    >
                        <Field label={uiText('slide_title')} className="lg:col-span-2">
                            <input
                                name="title"
                                required
                                placeholder="Earthcam Times Square"
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('youtube_url_or_video_id')} className="lg:col-span-2">
                            <input
                                name="youtube_url"
                                required
                                placeholder="https://www.youtube.com/watch?v=..."
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('framing')}>
                            <select name="zoom" className="px-3 py-2 text-sm font-normal">
                                <option value="1">{uiText('fullscreen')}</option>
                                <option value="1.25">{uiText('zoom_1_25x')}</option>
                            </select>
                        </Field>
                        <Field label={uiText('status')}>
                            <select name="status" className="px-3 py-2 text-sm font-normal">
                                <option value="ready">{uiText('ready')}</option>
                                <option value="draft">{uiText('draft')}</option>
                            </select>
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
                        <Field label={uiText('start_offset_sec')}>
                            <input
                                name="start_seconds"
                                type="number"
                                min="0"
                                defaultValue="0"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <div className="flex flex-wrap items-end gap-4 pb-2 lg:col-span-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                <input name="muted" type="checkbox" defaultChecked />
                                {uiText('muted_autoplay')}
                            </label>
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                                <input name="loop" type="checkbox" defaultChecked />
                                {uiText('loop_video')}
                            </label>
                        </div>
                        <div className="flex items-end lg:col-span-2">
                            <SubmitButton
                                className="btn-primary w-full gap-2"
                                pendingLabel={uiText('creating')}
                            >
                                <Youtube size={15} aria-hidden="true" />
                                {uiText('create_youtube_slide')}
                            </SubmitButton>
                        </div>
                    </form>
                </details>
                {youtubeSlides.map((slide) => (
                    <SlideRow
                        key={slide.id}
                        slide={slide}
                        archiveSlide={archiveSlide}
                        scheduled={scheduledSlideIds.has(slide.id)}
                    />
                ))}
                {youtubeSlides.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_youtube_video_slides')}>
                            {uiText(
                                'add_a_youtube_link_above_then_include_it_in_any_fallback_set_or_scheduled_block',
                            )}
                        </EmptyState>
                    </div>
                ) : null}
            </section>

            {legacySlides.length > 0 ? (
                <section className="surface-panel mb-5 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <FormHeader
                            title={uiText('legacy_or_extra_plates')}
                            detail={uiText(
                                'active_graphics_outside_the_current_supported_template_set_archive_old_experiments_or',
                            )}
                        />
                        <form action={archiveLegacySlides}>
                            <ConfirmSubmitButton
                                title={uiText('archive_legacy_plates')}
                                message={`Archive all ${legacySlides.length} legacy plates? They will be hidden from normal scheduling.`}
                                confirmLabel="Archive legacy"
                                className="btn-danger"
                            >
                                {uiText('archive_legacy_plates_s7257beb88d')}
                            </ConfirmSubmitButton>
                        </form>
                    </div>
                    <div className="mt-4 divide-y divide-line overflow-hidden rounded-lg border border-line">
                        {legacySlides.map((slide) => (
                            <SlideRow key={slide.id} slide={slide} archiveSlide={archiveSlide} />
                        ))}
                    </div>
                </section>
            ) : null}

            {/* Custom & archived graphics */}
            <section className="surface-panel overflow-hidden">
                <div className="border-b border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('custom_and_archived_graphics')}
                        detail={uiText('one_off_images_custom_text_slates_and_archived_plates')}
                    />
                </div>
                <details className="group border-b border-line">
                    <summary className="flex cursor-pointer list-none items-center justify-between bg-surface px-4 py-3 text-sm font-semibold text-accent-positive hover:bg-surface-high marker:hidden">
                        <span className="inline-flex items-center gap-2">
                            <Plus size={15} aria-hidden="true" />
                            {uiText('create_custom_graphic')}
                        </span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </summary>
                    <form
                        action={addSlide}
                        className="grid gap-3 border-t border-line bg-panel-soft p-4 md:grid-cols-2 lg:grid-cols-4"
                    >
                        <Field label={uiText('title')} className="lg:col-span-2">
                            <input
                                name="title"
                                required
                                placeholder={uiText('graphic_title')}
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('slide_type')}>
                            <select name="slide_type" className="px-3 py-2 text-sm font-normal">
                                <option value="template">{uiText('template')}</option>
                                <option value="image">{uiText('image')}</option>
                            </select>
                        </Field>
                        <Field label={uiText('status')}>
                            <select name="status" className="px-3 py-2 text-sm font-normal">
                                <option value="ready">{uiText('ready')}</option>
                                <option value="draft">{uiText('draft')}</option>
                            </select>
                        </Field>
                        <Field label={uiText('duration_sec')}>
                            <input
                                name="default_duration_seconds"
                                type="number"
                                min="1"
                                placeholder="30"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('template_when_type_is_template')}>
                            <select name="template_id" className="px-3 py-2 text-sm font-normal">
                                <option value="">{uiText('choose_template')}</option>
                                {SLIDE_TEMPLATES.map((template) => (
                                    <option key={template.id} value={template.id}>
                                        {template.label}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <Field label={uiText('image_url')} className="lg:col-span-2">
                            <input
                                name="image_url"
                                placeholder="https://..."
                                className="px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <Field
                            label={uiText('visible_text')}
                            className="md:col-span-2 lg:col-span-4"
                        >
                            <textarea
                                name="content"
                                placeholder={uiText('on_screen_caption_or_body_copy')}
                                className="min-h-20 px-3 py-2 text-sm font-normal"
                            />
                        </Field>
                        <div className="md:col-span-2 lg:col-span-4">
                            <SubmitButton className="btn-primary" pendingLabel={uiText('creating')}>
                                {uiText('create_custom_graphic')}
                            </SubmitButton>
                        </div>
                    </form>
                </details>

                {customSlides.map((slide) => (
                    <SlideRow
                        key={slide.id}
                        slide={slide}
                        archiveSlide={archiveSlide}
                        scheduled={scheduledSlideIds.has(slide.id)}
                    />
                ))}
                {archivedSlides.map((slide) => (
                    <SlideRow key={slide.id} slide={slide} archiveSlide={archiveSlide} muted />
                ))}
                {customSlides.length === 0 && archivedSlides.length === 0 ? (
                    <div className="p-4">
                        <EmptyState title={uiText('no_custom_graphics')}>
                            {uiText(
                                'current_system_plates_are_managed_above_custom_one_offs_will_appear_here',
                            )}
                        </EmptyState>
                    </div>
                ) : null}
            </section>
        </AdminShell>
    );
}

function SystemTemplateCard({
    template,
    slide,
    preset,
    addSystemSlide,
    archiveSlide,
}: {
    template: SlideTemplateEntry;
    slide: SlideAsset | undefined;
    preset: (typeof SYSTEM_SLIDE_PRESETS)[number] | undefined;
    addSystemSlide: (formData: FormData) => Promise<void>;
    archiveSlide: (formData: FormData) => Promise<void>;
}) {
    const uiText = useUiTranslations('workspaceCopy');

    return (
        <div className="flex flex-col justify-between rounded-lg border border-line bg-surface p-3.5 transition-colors hover:border-line-strong">
            <div>
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="font-display font-semibold text-ink">{template.label}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">
                            {template.description}
                        </p>
                    </div>
                    <StatusPill status={slide ? slide.status : 'draft'} />
                </div>
                <p className="mt-2.5 truncate font-technical text-[11px] text-subtle">
                    {template.dataEndpoint ? template.dataEndpoint : 'Static template'}
                </p>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2 border-t border-line pt-3">
                {slide ? (
                    <>
                        <ScheduleContentLink
                            slideId={slide.id}
                            ready={slide.status === 'ready'}
                            defaultDate={isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE)}
                        />
                        <a
                            className="btn-secondary min-h-8 gap-1.5 px-2.5 text-xs"
                            href={slidePreviewHref(slide.id)}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <Eye size={14} aria-hidden="true" />
                            {uiText('preview')}
                        </a>
                        <form action={archiveSlide}>
                            <input type="hidden" name="slide_id" value={slide.id} />
                            <ConfirmSubmitButton
                                title={`Archive ${template.label}?`}
                                message={`Archive "${slide.title}"? It will no longer appear in normal scheduling pickers.`}
                                confirmLabel="Archive"
                                className="btn-danger min-h-8 gap-1.5 px-2.5 text-xs"
                            >
                                <Archive size={14} aria-hidden="true" />
                                {uiText('archive')}
                            </ConfirmSubmitButton>
                        </form>
                    </>
                ) : (
                    <form action={addSystemSlide}>
                        <input
                            type="hidden"
                            name="title"
                            value={preset?.title ?? `${template.label} plate`}
                        />
                        <input type="hidden" name="template_id" value={template.id} />
                        <input
                            type="hidden"
                            name="content"
                            value={preset?.content ?? `System slide: ${template.label}.`}
                        />
                        <input type="hidden" name="default_duration_seconds" value="30" />
                        <SubmitButton
                            className="btn-primary min-h-8 gap-1.5 px-2.5 text-xs"
                            pendingLabel={uiText('creating')}
                        >
                            <CirclePlus size={14} aria-hidden="true" />
                            {uiText('create_plate')}
                        </SubmitButton>
                    </form>
                )}
            </div>
        </div>
    );
}

function WeatherPlateRow({
    slide,
    updateWeatherPlateAction,
    archiveSlide,
}: {
    slide: SlideAsset;
    updateWeatherPlateAction: (formData: FormData) => Promise<void>;
    archiveSlide: (formData: FormData) => Promise<void>;
}) {
    const uiText = useUiTranslations('workspaceCopy');

    const weather = weatherMetadata(slide);

    return (
        <form
            action={updateWeatherPlateAction}
            className="grid gap-3 border-b border-line p-4 last:border-b-0 md:grid-cols-2 lg:grid-cols-6"
        >
            <input type="hidden" name="slide_id" value={slide.id} />
            <Field label={uiText('plate_title')} className="lg:col-span-2">
                <input
                    name="title"
                    required
                    defaultValue={slide.title}
                    className="px-3 py-2 text-sm font-normal"
                />
            </Field>
            <Field label={uiText('city_label')}>
                <input
                    name="location_name"
                    required
                    defaultValue={weather.locationName}
                    className="px-3 py-2 text-sm font-normal"
                />
            </Field>
            <Field label={uiText('lat')}>
                <input
                    name="lat"
                    required
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    defaultValue={weather.lat}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('lon')}>
                <input
                    name="lon"
                    required
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    defaultValue={weather.lon}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('duration_sec')}>
                <input
                    name="default_duration_seconds"
                    type="number"
                    min="1"
                    defaultValue={slide.defaultDurationSeconds ?? 30}
                    className="px-3 py-2 font-technical text-sm font-normal"
                />
            </Field>
            <Field label={uiText('status')}>
                <select
                    name="status"
                    defaultValue={slide.status}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="ready">{uiText('ready')}</option>
                    <option value="draft">{uiText('draft')}</option>
                    <option value="archived">{uiText('archived')}</option>
                </select>
            </Field>
            <div className="flex flex-wrap items-end gap-2 lg:col-span-5 lg:justify-end">
                <ScheduleContentLink
                    slideId={slide.id}
                    ready={slide.status === 'ready'}
                    defaultDate={isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE)}
                />
                <a
                    className="btn-secondary min-h-9 gap-1.5 text-xs"
                    href={slidePreviewHref(slide.id)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Eye size={14} aria-hidden="true" />
                    {uiText('preview')}
                </a>
                <SubmitButton
                    className="btn-primary min-h-9 text-xs"
                    pendingLabel={uiText('saving')}
                >
                    {uiText('save')}
                </SubmitButton>
                <ConfirmSubmitButton
                    title={`Archive ${slide.title}?`}
                    message="Archive this weather plate? It will be hidden from normal scheduling."
                    confirmLabel="Archive"
                    formAction={archiveSlide}
                    className="btn-danger min-h-9 text-xs"
                >
                    {uiText('archive')}
                </ConfirmSubmitButton>
            </div>
        </form>
    );
}

function SlideRow({
    slide,
    archiveSlide,
    muted = false,
    scheduled = false,
}: {
    slide: SlideAsset;
    archiveSlide: (formData: FormData) => Promise<void>;
    muted?: boolean;
    scheduled?: boolean;
}) {
    const uiText = useUiTranslations('workspaceCopy');

    const youtube = getYouTubeSlideConfig(slide);

    return (
        <div className="grid gap-3 border-b border-line p-4 last:border-b-0 md:grid-cols-[minmax(0,1fr)_100px_110px_190px] md:items-center">
            <div className={muted ? 'min-w-0 opacity-60' : 'min-w-0'}>
                <p className="truncate font-semibold text-ink">{slide.title}</p>
                <p className="mt-0.5 font-technical text-xs text-muted">
                    {youtube ? 'youtube' : slide.slideType}
                    {slide.templateId ? `/${slide.templateId}` : ''} ·{' '}
                    {slide.defaultDurationSeconds
                        ? `${slide.defaultDurationSeconds}s`
                        : 'No duration'}
                    {youtube ? ` · ${youtube.zoom === 1.25 ? 'zoom 1.25x' : 'fullscreen'}` : ''}
                </p>
                {slide.content ? (
                    <p className="mt-1 line-clamp-1 text-xs text-muted">{slide.content}</p>
                ) : null}
                {scheduled && !slide.templateId && !youtube ? (
                    <p className="mt-2 rounded-md border border-warn-line bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn-strong">
                        {uiText(
                            'static_custom_slide_is_scheduled_replace_with_a_current_template_before_archiving',
                        )}
                    </p>
                ) : null}
            </div>
            <span className="font-technical text-xs text-muted">
                {youtube ? 'YouTube' : slide.imageUrl ? 'Image' : 'Text'}
            </span>
            <StatusPill status={slide.status} />
            <div className="flex flex-wrap gap-2 md:justify-end">
                <ScheduleContentLink
                    slideId={slide.id}
                    ready={slide.status === 'ready'}
                    defaultDate={isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE)}
                />
                <a
                    className="btn-secondary min-h-8 gap-1.5 px-2.5 text-xs"
                    href={slidePreviewHref(slide.id)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Eye size={14} aria-hidden="true" />
                    {uiText('preview')}
                </a>
                {slide.status !== 'archived' ? (
                    <form action={archiveSlide}>
                        <input type="hidden" name="slide_id" value={slide.id} />
                        <ConfirmSubmitButton
                            title={`Archive ${slide.title}?`}
                            message="Archive this graphic? It will no longer appear in normal scheduling."
                            confirmLabel="Archive"
                            className="btn-danger min-h-8 gap-1.5 px-2.5 text-xs"
                        >
                            <Archive size={14} aria-hidden="true" />
                            {uiText('archive')}
                        </ConfirmSubmitButton>
                    </form>
                ) : null}
            </div>
        </div>
    );
}

function weatherMetadata(slide: SlideAsset) {
    return {
        locationName: stringMetadata(slide.metadata?.weatherLocationName, 'Buenos Aires'),
        lat: numberMetadata(slide.metadata?.weatherLat, -34.6037),
        lon: numberMetadata(slide.metadata?.weatherLon, -58.3816),
    };
}

function stringMetadata(value: unknown, fallback: string) {
    return typeof value === 'string' && value.trim() ? value : fallback;
}

function numberMetadata(value: unknown, fallback: number) {
    const parsed = Number(value);

    return Number.isFinite(parsed) ? parsed : fallback;
}

function isLegacySlide(slide: SlideAsset, currentTemplateIds: Set<string>) {
    if (slide.templateId) {
        return (
            !currentTemplateIds.has(slide.templateId) ||
            DEPRECATED_TEMPLATE_IDS.has(slide.templateId)
        );
    }
    const normalizedTitle = slide.title.toLowerCase();

    return ['news', 'show', 'video'].some((word) => normalizedTitle.includes(word));
}

async function getScheduledSlideIds() {
    try {
        const db = await getDb();
        const [blocks, layers] = await Promise.all([
            db
                .select({ slideId: programBlocks.slideId })
                .from(programBlocks)
                .where(ne(programBlocks.status, 'archived')),
            db
                .select({ slideId: scheduledLayers.slideId })
                .from(scheduledLayers)
                .where(eq(scheduledLayers.enabled, true)),
        ]);

        return new Set(
            [...blocks, ...layers]
                .map((row) => row.slideId)
                .filter((id): id is string => Boolean(id)),
        );
    } catch (error) {
        console.error('[app/admin/slides/page.tsx:getScheduledSlideIds]', error);

        return new Set<string>();
    }
}
