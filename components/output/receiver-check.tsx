import { CheckCircle2 } from 'lucide-react';
import { revalidatePath } from 'next/cache';
import { getTranslations } from 'next-intl/server';

import { SubmitButton } from '@/components/forms/submit-button';
import { StatusPill } from '@/components/ui/status-pill';
import { getRunbookState, getScheduleForDate } from '@/lib/data';
import { updateRunbookCheck } from '@/lib/mutations';

export async function ReceiverCheck({ date }: { date: string }) {
    const t = await getTranslations('linear');
    const schedule = await getScheduleForDate(date);

    if (!schedule.day) {
        return null;
    }
    const checks = await getRunbookState(schedule.day.id);
    const verified = checks.some(
        (check) =>
            check.section === 'preflight' && check.itemKey === 'audio-video-check' && check.checked,
    );

    async function save(form: FormData) {
        'use server';
        const current = await getScheduleForDate(date);

        if (!current.day) {
            throw new Error('Program day missing');
        }
        const result = await updateRunbookCheck({
            date,
            programDayId: current.day.id,
            section: 'preflight',
            itemKey: 'audio-video-check',
            checked: form.get('verified') === 'on',
            notes: 'Receiver picture and sound confirmed by operator.',
        });

        if (!result.success) {
            throw new Error(result.error);
        }
        revalidatePath('/admin');
        revalidatePath('/admin/output');
    }

    return (
        <form
            action={save}
            className="surface-panel mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
                        <input
                            name="verified"
                            type="checkbox"
                            defaultChecked={verified}
                            className="h-4 w-4 shrink-0"
                        />
                        <span>
                            {t('verify')} · <span className="font-technical">{date}</span>
                        </span>
                    </label>
                    <StatusPill
                        status={verified ? 'ready' : 'draft'}
                        label={verified ? t('ready') : t('pending')}
                    />
                </div>
                <p className="text-xs leading-5 text-muted">{t('manualCheck')}</p>
            </div>
            <SubmitButton className="btn-secondary shrink-0" pendingLabel={t('loading')}>
                <CheckCircle2 size={14} aria-hidden="true" />
                {t('saveCheck')}
            </SubmitButton>
        </form>
    );
}
