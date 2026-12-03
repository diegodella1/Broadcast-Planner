import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { getScheduleForDate } from '@/lib/data';
import { getCsrfToken } from '@/lib/auth/csrf';
import { operationalNow, nextBroadcastDate } from '@/lib/rehearsal/clock';
import { PLAYOUT_TIMEZONE } from '@/lib/helpers/time';
import { buildTomorrowPlan } from '@/lib/scheduling/tomorrow';
import { PrepareTomorrow } from '@/components/schedule/prepare-tomorrow';

export async function TomorrowPanel() {
    const date = nextBroadcastDate(await operationalNow(), PLAYOUT_TIMEZONE);
    const t = await getTranslations('linear');

    if (process.env.PLANNER_TOMORROW_ENABLED !== 'true') {
        return (
            <Link className="btn-secondary mb-5" href={`/admin/schedule/${date}`}>
                {t('nextDay')} · {date}
            </Link>
        );
    }
    const schedule = await getScheduleForDate(date);

    return (
        <PrepareTomorrow
            initial={{ ...buildTomorrowPlan(schedule), date }}
            csrf={await getCsrfToken()}
            rehearsal={process.env.REHEARSAL_MODE === 'true'}
        />
    );
}
