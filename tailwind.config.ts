import defaultTheme from 'tailwindcss/defaultTheme';

import type { Config } from 'tailwindcss';

// Carbon Precision & Cyan-Tally design tokens.
// Legacy semantic names (panel, surface, accent-positive, etc.) remain mapped to the
// new CSS variables so existing surfaces stay cohesive without breaking /output/* routes.
const config: Config = {
    content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['var(--font-sans)', ...defaultTheme.fontFamily.sans],
                display: ['var(--font-display)', ...defaultTheme.fontFamily.sans],
                mono: ['var(--font-jetbrains-mono)', ...defaultTheme.fontFamily.mono],
            },
            colors: {
                ink: 'var(--bp-text)',
                muted: 'var(--bp-text-muted)',
                subtle: 'var(--bp-text-subtle)',
                panel: 'var(--bp-floor)',
                'panel-soft': 'var(--bp-rail)',
                surface: 'var(--bp-surface)',
                'surface-high': 'var(--bp-elevated)',
                overlay: 'var(--bp-overlay)',
                line: 'var(--bp-line)',
                'line-strong': 'var(--bp-line-strong)',
                signal: 'var(--bp-primary)',
                warn: '#f59e0b',
                'warn-soft': 'rgba(245, 158, 11, 0.12)',
                'warn-line': 'rgba(245, 158, 11, 0.38)',
                'warn-strong': '#fcd34d',
                danger: '#dc2626',
                'danger-soft': 'rgba(220, 38, 38, 0.14)',
                'danger-line': 'rgba(239, 68, 68, 0.42)',
                'danger-strong': '#fca5a5',
                success: '#10b981',
                'success-soft': 'rgba(16, 185, 129, 0.12)',
                'success-line': 'rgba(16, 185, 129, 0.36)',
                'success-strong': '#6ee7b7',
                info: '#38bdf8',
                'info-soft': 'rgba(56, 189, 248, 0.12)',
                'info-line': 'rgba(56, 189, 248, 0.36)',
                'info-strong': '#7dd3fc',
                creative: '#a78bfa',
                'creative-soft': 'rgba(167, 139, 250, 0.12)',
                'creative-line': 'rgba(167, 139, 250, 0.36)',
                'creative-strong': '#c4b5fd',
                'surface-elevated-1': 'var(--bp-rail)',
                'surface-elevated-2': 'var(--bp-surface)',
                'surface-selected-positive': 'rgba(56, 189, 248, 0.14)',
                'accent-positive': 'var(--bp-primary)',
                'accent-positive-hover': 'var(--bp-primary-hover)',
                'accent-positive-glow': 'rgba(56, 189, 248, 0.22)',
                'accent-positive-glow-strong': 'rgba(56, 189, 248, 0.45)',
                'accent-live': '#dc2626',
                'accent-live-text': '#ffffff',
                'info-blue': '#38bdf8',
                'warn-amber': '#f59e0b',
                'info-violet': '#a78bfa',
                'negative-red': '#ef4444',
            },
            boxShadow: {
                'accent-positive-glow': '0 0 24px 0 rgba(56, 189, 248, 0.16)',
                'accent-positive-glow-strong': '0 0 10px 0 rgba(56, 189, 248, 0.42)',
                'tally-live': '0 0 18px 0 rgba(220, 38, 38, 0.32)',
                panel: 'inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
                elevated:
                    'inset 0 1px 0 0 rgba(255, 255, 255, 0.06), 0 12px 32px -8px rgba(0, 0, 0, 0.55)',
            },
        },
    },
    plugins: [],
};

export default config;
