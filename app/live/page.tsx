import { getTranslations } from 'next-intl/server';

import { AdminShell } from '@/components/admin/admin-shell';
import { ButtonLink } from '@/components/ui';
import { liveOutputHref } from '@/lib/auth/output-auth';

import { LiveConsole } from './live-console';

export const dynamic = 'force-dynamic';

export default async function LivePage() {
    const [tNav, tShell] = await Promise.all([
        getTranslations('nav'),
        getTranslations('shell'),
    ]);

    return (
        <AdminShell
            title={tNav('liveConsole')}
            description="Trigger immediate live overrides, schedule live windows, and control on-air lower thirds."
            actions={
                <>
                    <ButtonLink href="/admin/output" variant="secondary">
                        {tNav('output')}
                    </ButtonLink>
                    <a
                        href={liveOutputHref(false)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-primary min-h-9 px-3.5 text-xs"
                    >
                        {tShell('openOutput')}
                    </a>
                </>
            }
        >
            <LiveConsole />
        </AdminShell>
    );
}
