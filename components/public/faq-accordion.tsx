'use client';

import { ChevronDown, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

export type FaqItem = {
    id: string;
    category: string;
    question: string;
    answer: string;
};

export function FaqAccordion({ items }: { items: readonly FaqItem[] }) {
    const categories = useMemo(
        () => ['All', ...Array.from(new Set(items.map((item) => item.category)))],
        [items],
    );
    const [activeCategory, setActiveCategory] = useState('All');
    const [query, setQuery] = useState('');
    const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

    const filtered = useMemo(() => {
        const needle = query.trim().toLowerCase();

        return items.filter((item) => {
            if (activeCategory !== 'All' && item.category !== activeCategory) {
                return false;
            }

            if (!needle) {
                return true;
            }

            return (
                item.question.toLowerCase().includes(needle) ||
                item.answer.toLowerCase().includes(needle) ||
                item.category.toLowerCase().includes(needle)
            );
        });
    }, [activeCategory, items, query]);

    return (
        <div className="grid gap-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="FAQ categories">
                    {categories.map((category) => {
                        const active = activeCategory === category;

                        return (
                            <button
                                key={category}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setActiveCategory(category)}
                                className={[
                                    active ? 'chip-active' : 'chip',
                                    'min-h-8 px-3 text-xs',
                                ].join(' ')}
                            >
                                {category}
                            </button>
                        );
                    })}
                </div>
                <div className="relative w-full sm:w-72">
                    <Search
                        size={15}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                    />
                    <input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search questions..."
                        aria-label="Search FAQ"
                        className="w-full px-9 py-2 text-sm"
                    />
                </div>
            </div>

            <div className="surface-panel divide-y divide-line overflow-hidden">
                {filtered.map((item) => {
                    const isOpen = openId === item.id;

                    return (
                        <div key={item.id}>
                            <button
                                type="button"
                                aria-expanded={isOpen}
                                onClick={() => setOpenId(isOpen ? null : item.id)}
                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-high"
                            >
                                <div className="min-w-0">
                                    <span className="technical-label text-[10px] text-accent-positive">
                                        {item.category}
                                    </span>
                                    <p className="mt-1 font-display text-base font-semibold text-ink">
                                        {item.question}
                                    </p>
                                </div>
                                <ChevronDown
                                    size={17}
                                    aria-hidden="true"
                                    className={[
                                        'shrink-0 text-muted transition-transform',
                                        isOpen ? 'rotate-180 text-accent-positive' : '',
                                    ].join(' ')}
                                />
                            </button>
                            {isOpen ? (
                                <div className="border-t border-line bg-panel-soft px-5 py-4 text-sm leading-7 text-muted">
                                    {item.answer}
                                </div>
                            ) : null}
                        </div>
                    );
                })}

                {filtered.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-muted">
                        No questions matched &ldquo;{query}&rdquo;. Try another keyword or switch
                        back to All categories.
                    </div>
                ) : null}
            </div>
        </div>
    );
}
