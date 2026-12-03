import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { FaqAccordion, type FaqItem } from '@/components/public/faq-accordion';
import { PublicShell } from '@/components/public/public-shell';

export const metadata: Metadata = {
    title: 'FAQ',
    description:
        'Frequently asked questions about Broadcast Planner: OBS/vMix capture, browser audio unlock, fallback behavior, scheduling rules, live overrides and security.',
};

const FAQ_ITEMS: readonly FaqItem[] = [
    {
        id: 'direct-output',
        category: 'Playout & OBS',
        question: 'Can I send the complete channel directly over RTMP or RTMPS?',
        answer: 'Yes, with a configured Linux encoder. In Broadcast, open RTMP / RTMPS, save the authorized server URL and stream key, then start transmission. The encoder captures the same browser composition, including video, plates and audio. One direct destination is supported; OBS/vMix remains available independently. Check picture and sound at a private receiver before using a public platform.',
    },

    {
        id: 'obs-vmix-capture',
        category: 'Playout & OBS',
        question: 'How do I connect Broadcast Planner to OBS or vMix?',
        answer: 'Open Output Control (/admin/output) and click "Copy OBS URL" to grab the tokenized /output/live route. Open it in a fullscreen Chromium browser window or a 1920×1080 Browser Source in OBS/vMix, click "Start Output" once to unlock browser audio autoplay, and capture the signal cleanly. Admin UI never renders on /output/*.',
    },
    {
        id: 'start-output-click',
        category: 'Playout & OBS',
        question: 'Why do I need to click "Start Output" once on the capture machine?',
        answer: 'Modern browsers enforce autoplay policies that mute unprompted video/audio playback until a single user gesture occurs. Clicking "Start Output" unlocks Web Audio and HTML5 video playback for the session so your shows and background music bed play with full sound.',
    },
    {
        id: 'clock-drift',
        category: 'Playout & OBS',
        question: 'How does the output stay synchronized with the schedule clock?',
        answer: 'The output renderer tracks server playout time rather than trusting an uncalibrated local PC clock. On reload or mid-block entry, videos seek directly to the expected offset within the block. You can verify drift (target < 2 seconds) anytime in Debug View.',
    },
    {
        id: 'bad-media-fallback',
        category: 'Live & Fallback',
        question: 'What happens if a video URL fails or stalls while on air?',
        answer: 'The renderer runs an explicit media state machine (loading, playing, waiting, stalled, errored, fallback). If media fails to start within timeout or errors mid-stream, Broadcast Planner automatically transitions to your active Fallback Carousel or fallback video and uses an emergency slate if no playable backup remains.',
    },
    {
        id: 'fallback-priority',
        category: 'Live & Fallback',
        question: 'Can I build a rotating loop of slides and promos as my fallback?',
        answer: 'Yes. In Graphics & Plates (/admin/slides) or the Schedule Loop Builder, you can build named Fallback Sets combining ready data plates, weather cards, YouTube slides and promo videos in any order with custom durations, then activate the set you want protecting air time.',
    },
    {
        id: 'live-override',
        category: 'Live & Fallback',
        question: 'How do breaking live overrides work without breaking my daily grid?',
        answer: 'Open Live Console (/live), paste a YouTube or HLS (.m3u8) URL, and choose Now or Later. Broadcast Planner previews any affected blocks before you confirm. While live is active, you can control the on-air Lower Third chyron. Clicking "End live" cleanly hands output back to your scheduled rundown.',
    },
    {
        id: 'conflict-resolution',
        category: 'Scheduling',
        question: 'How does Broadcast Planner prevent overlapping blocks?',
        answer: 'Overlaps are guarded at both the UI planner and database layers. When placing a block that collides with an existing slot, the Block Editor shows the downstream impact preview and lets you pick "Make room" (auto-shift later blocks), "Start after conflict", or "Replace overlap".',
    },
    {
        id: 'ad-duration-cap',
        category: 'Scheduling',
        question: 'Why are Ad blocks capped at 5 minutes?',
        answer: 'To prevent accidental misconfiguration where a full episode is tagged as an ad break, Ad blocks enforce a 5-minute (300s) maximum duration. For longer promotional or sponsored segments, simply choose Promo or Video as the block type.',
    },
    {
        id: 'timezone',
        category: 'Scheduling',
        question: 'What time format and timezone does the rundown use?',
        answer: 'All schedule blocks use unambiguous 24-hour clock time (e.g., 09:00 = 9 AM, 13:30 = 1:30 PM) anchored to the channel’s configured playout timezone (San Francisco / America/Los_Angeles by default) so multi-region operators always see the exact same broadcast clock.',
    },
    {
        id: 'media-formats',
        category: 'Media & Plates',
        question: 'Which media formats and sources are supported?',
        answer: 'You can upload local MP4, WebM, images (PNG/JPEG/WebP) and MP3 audio tracks up to 95 MB, or register remote Public Media URLs (direct video files, HLS .m3u8 streams, or embeds). Supported files are inspected server-side; remote sources also need a playback check on the capture machine.',
    },
    {
        id: 'background-music',
        category: 'Media & Plates',
        question: 'How does the background music playlist behave?',
        answer: 'Tracks uploaded in Music Bed (/admin/music) rotate automatically in playlist order during slide, image and visual fallback blocks. Whenever a video, ad, promo or live block takes air, the background playlist pauses automatically and resumes smoothly on the next visual block.',
    },
    {
        id: 'previously-recorded-bug',
        category: 'Media & Plates',
        question: 'Can I display a "Previously Recorded" bug on taped episodes?',
        answer: 'Yes. Inside the Block Editor drawer (or Advanced Settings) for any video block, expand "Previously Recorded bug overlay", enable it, and choose one of the four screen corners (top right, top left, bottom right, bottom left).',
    },
    {
        id: 'data-plates',
        category: 'Media & Plates',
        question:
            'What happens if an external data API is temporarily down for a Market or Weather plate?',
        answer: 'Built-in data plates fetch live upstream data with KV caching and safe fallback formatting. You can verify provider status and freshness before air from System Health (/admin/health) and preview every plate directly from Graphics & Plates.',
    },
    {
        id: 'languages',
        category: 'Security & Ops',
        question: 'Does the operator console support multiple languages?',
        answer: 'Yes. English is the default language, and operators can toggle instantly between English (EN) and Spanish (ES) from the topbar Language Switcher without losing their place.',
    },
    {
        id: 'audit-auth',
        category: 'Security & Ops',
        question: 'How is operator access secured and audited?',
        answer: 'All /admin/* and /live routes require authenticated operator sessions backed by hashed tokens, HTTP-only cookies, CSRF protection and rate limiting. Named operators can be created or rotated in Settings (/admin/settings), and every broadcast-critical mutation is recorded in Audit Trail (/admin/audit).',
    },
    {
        id: 'hardware',
        category: 'Security & Ops',
        question: 'What hardware do I need to run Broadcast Planner?',
        answer: 'The control room runs lightly on modest Linux hosts (including a Raspberry Pi or small VPS) with D1 + R2 bindings. Direct RTMP/RTMPS output requires a separate Linux encoder; validate its capacity before use. For the capture side, any reliable Windows, macOS or Linux machine capable of running Chrome + OBS or vMix at 1080p60 is sufficient.',
    },
];

export default function FaqPage() {
    return (
        <PublicShell>
            <section className="admin-grid border-b border-line py-16 sm:py-20">
                <div className="mx-auto max-w-4xl px-5 sm:px-6">
                    <p className="eyebrow text-accent-positive">Frequently Asked Questions</p>
                    <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
                        Answers for broadcast operators and engineers.
                    </h1>
                    <p className="mt-5 text-base leading-8 text-muted sm:text-lg">
                        Filter by topic or search directly for OBS/vMix capture, scheduling rules,
                        fallback behavior, media verification and security details.
                    </p>
                </div>
            </section>

            <section className="py-14">
                <div className="mx-auto max-w-4xl px-5 sm:px-6">
                    <FaqAccordion items={FAQ_ITEMS} />
                </div>
            </section>

            <section className="border-t border-line bg-panel-soft py-14">
                <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-6 px-5 sm:px-6">
                    <div>
                        <h2 className="font-display text-2xl font-bold text-ink">
                            Still looking for a technical detail?
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            Check the step-by-step How-To guide or open the internal Technical
                            Manual.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Link href="/manual" className="btn-secondary">
                            Technical Manual
                        </Link>
                        <Link href="/how-to" className="btn-primary">
                            How-To Playbook
                            <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                    </div>
                </div>
            </section>
        </PublicShell>
    );
}
