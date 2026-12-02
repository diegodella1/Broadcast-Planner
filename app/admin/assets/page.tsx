import {
  Film,
  FolderOpen,
  Image as ImageIcon,
  Link as LinkIcon,
  Music,
  Search,
  UploadCloud,
} from "lucide-react";
import { LibraryAssetActions } from "@/components/media/library-asset-actions";
import {
  fallbackEligibility,
  isLibraryFallback,
} from "@/lib/media/library-actions";
import { getCsrfToken } from "@/lib/auth/csrf";
import Link from "next/link";

import { AdminShell } from "@/components/admin/admin-shell";
import { AssetIngestDrawer } from "@/components/media/asset-ingest-drawer";
import { MediaUploadForm } from "@/components/media/media-upload-form";
import {
  PublicUrlAssetForm,
  RefreshAssetButton,
} from "@/components/media/public-url-asset-form";
import { EmptyState, MetricTile, Notice } from "@/components/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { getAssets } from "@/lib/data";

import type { MediaAsset } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AssetsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    source?: string;
    kind?: string;
    asset?: string;
    uploaded?: string;
    deleted?: string;
  }>;
}) {
  const params = await searchParams;
  const assets = await getAssets();
  const csrf = await getCsrfToken();
  const query = params.q?.trim().toLowerCase() ?? "";
  const visibleAssets = assets.filter((asset) => {
    if (
      params.status &&
      params.status !== "all" &&
      asset.status !== params.status
    ) {
      return false;
    }

    if (
      params.source &&
      params.source !== "all" &&
      asset.sourceType !== params.source
    ) {
      return false;
    }

    if (
      params.kind &&
      params.kind !== "all" &&
      asset.mediaKind !== params.kind
    ) {
      return false;
    }

    return !query || searchableText(asset).includes(query);
  });
  const selectedAsset =
    visibleAssets.find((asset) => asset.id === params.asset) ??
    visibleAssets[0] ??
    null;
  const ready = assets.filter((asset) => asset.status === "ready").length;
  const review = assets.filter(
    (asset) => asset.status === "needs_review",
  ).length;
  const stale = assets.filter(
    (asset) => asset.metadataStatus === "stale",
  ).length;

  return (
    <AdminShell
      title="Asset library"
      description="Search, preview, verify and inspect every source before it reaches the rundown."
      actions={
        <AssetIngestDrawer
          uploadForm={
            <MediaUploadForm
              action="/api/assets/upload"
              title="Upload file"
              detail="Images, MP4/WebM and MP3 up to 95 MB. Media is verified server-side."
              submitLabel="Upload file"
              returnTo="/admin/assets?uploaded=1"
            />
          }
          publicUrlForm={<PublicUrlAssetForm />}
        />
      }
    >
      {params.deleted ? (
        <Notice tone="ok">Asset deleted from the library.</Notice>
      ) : null}
      {params.uploaded ? (
        <Notice tone="ok">File uploaded and server-verified.</Notice>
      ) : null}

      <section className="mb-5 grid gap-3 md:grid-cols-3">
        <MetricTile
          label="Ready"
          value={String(ready)}
          detail="Schedulable assets"
          tone="ok"
        />
        <MetricTile
          label="Needs review"
          value={String(review)}
          detail="Blocked from scheduling"
          tone={review ? "warn" : "ok"}
        />
        <MetricTile
          label="Stale metadata"
          value={String(stale)}
          detail="Last valid values preserved"
          tone={stale ? "warn" : "ok"}
        />
      </section>

      <section className="surface-panel grid min-h-[620px] overflow-hidden xl:grid-cols-[200px_minmax(0,1fr)_320px]">
        <aside className="border-b border-line bg-panel-soft xl:border-b-0 xl:border-r">
          <div className="border-b border-line px-4 py-3">
            <p className="technical-label text-[10px] text-muted">
              Library facets
            </p>
          </div>
          <FacetGroup title="Status">
            <FacetLink
              href={assetHref(params, { status: "all" })}
              active={!params.status || params.status === "all"}
              label="All assets"
              count={assets.length}
            />
            <FacetLink
              href={assetHref(params, { status: "ready" })}
              active={params.status === "ready"}
              label="Ready"
              count={ready}
            />
            <FacetLink
              href={assetHref(params, { status: "needs_review" })}
              active={params.status === "needs_review"}
              label="Needs review"
              count={review}
            />
          </FacetGroup>
          <FacetGroup title="Media">
            <FacetLink
              href={assetHref(params, { kind: "all" })}
              active={!params.kind || params.kind === "all"}
              label="All media"
            />
            <FacetLink
              href={assetHref(params, { kind: "video" })}
              active={params.kind === "video"}
              label="Video"
            />
            <FacetLink
              href={assetHref(params, { kind: "image" })}
              active={params.kind === "image"}
              label="Images"
            />
            <FacetLink
              href={assetHref(params, { kind: "audio" })}
              active={params.kind === "audio"}
              label="Audio"
            />
          </FacetGroup>
          <FacetGroup title="Source">
            <FacetLink
              href={assetHref(params, { source: "all" })}
              active={!params.source || params.source === "all"}
              label="All sources"
            />
            <FacetLink
              href={assetHref(params, { source: "uploaded" })}
              active={params.source === "uploaded"}
              label="Uploaded"
            />
            <FacetLink
              href={assetHref(params, { source: "public_url" })}
              active={params.source === "public_url"}
              label="Public URL"
            />
          </FacetGroup>
        </aside>

        <section className="min-w-0 border-b border-line xl:border-b-0 xl:border-r">
          <form
            className="flex gap-2 border-b border-line bg-panel-soft px-3.5 py-3"
            method="get"
          >
            <input type="hidden" name="status" value={params.status ?? "all"} />
            <input type="hidden" name="source" value={params.source ?? "all"} />
            <input type="hidden" name="kind" value={params.kind ?? "all"} />
            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                name="q"
                defaultValue={params.q}
                placeholder="Search filename, URL or metadata"
                className="w-full px-9 py-2 text-sm"
                aria-label="Search assets"
              />
            </div>
            <button className="btn-secondary">Search</button>
          </form>

          <div className="grid grid-cols-[36px_minmax(0,1fr)_84px_100px] border-b border-line bg-panel-soft px-3.5 py-2 text-muted sm:grid-cols-[36px_minmax(0,1fr)_84px_92px_108px]">
            <span />
            <span className="technical-label text-[10px]">Asset</span>
            <span className="technical-label text-[10px]">Duration</span>
            <span className="technical-label hidden text-[10px] sm:inline">
              Format
            </span>
            <span className="technical-label text-right text-[10px]">
              State
            </span>
          </div>

          {visibleAssets.length ? (
            <div className="divide-y divide-line">
              {visibleAssets.map((asset) => {
                const selected = selectedAsset?.id === asset.id;

                return (
                  <Link
                    key={asset.id}
                    href={assetHref(params, { asset: asset.id })}
                    className={[
                      "data-row grid min-h-16 grid-cols-[36px_minmax(0,1fr)_84px_100px] items-center gap-2 border-l-[3px] px-3.5 py-2.5 text-sm transition-colors sm:grid-cols-[36px_minmax(0,1fr)_84px_92px_108px]",
                      selected
                        ? "border-l-accent-positive bg-surface-selected-positive"
                        : "border-l-transparent hover:bg-surface-high",
                    ].join(" ")}
                  >
                    <span className="text-muted">
                      {asset.sourceType === "uploaded" ? (
                        <UploadCloud size={16} aria-hidden="true" />
                      ) : asset.sourceType === "public_url" ? (
                        <LinkIcon size={16} aria-hidden="true" />
                      ) : (
                        <Film size={16} aria-hidden="true" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">
                        {asset.title}
                      </span>
                      <span className="block truncate font-technical text-[11px] text-muted">
                        {asset.canonicalUrl ?? asset.url ?? "Stored file"}
                      </span>
                    </span>
                    <span className="font-technical text-xs text-ink/85">
                      {formatDuration(asset.durationSeconds)}
                    </span>
                    <span className="hidden truncate font-technical text-[11px] uppercase text-muted sm:inline">
                      {asset.playbackKind ?? asset.mediaKind}
                    </span>
                    <span className="flex justify-end">
                      <StatusPill status={asset.status} />
                      <span className="ml-1 text-xs text-muted">
                        {isLibraryFallback(asset)
                          ? "Fallback"
                          : asset.assetType}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="p-4">
              <EmptyState title="No matching assets">
                Adjust the active filters or ingest a new media source from the
                top right.
              </EmptyState>
            </div>
          )}
        </section>

        <aside className="bg-panel-soft">
          <div className="border-b border-line px-4 py-3">
            <p className="technical-label text-[10px] text-muted">
              Asset inspector
            </p>
          </div>
          {selectedAsset ? (
            <div className="p-4">
              <AssetPreview asset={selectedAsset} />
              <h2 className="mt-4 break-words font-display text-base font-semibold text-ink">
                {selectedAsset.title}
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <StatusPill status={selectedAsset.status} />
                <StatusPill
                  status={selectedAsset.metadataStatus ?? "pending"}
                  label={`Meta: ${(selectedAsset.metadataStatus ?? "pending").replaceAll("_", " ")}`}
                />
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-line bg-surface p-3 text-xs">
                <Metadata
                  label="Type"
                  value={selectedAsset.playbackKind ?? selectedAsset.mediaKind}
                />
                <Metadata
                  label="Duration"
                  value={formatDuration(selectedAsset.durationSeconds)}
                />
                <Metadata
                  label="Size"
                  value={formatBytes(selectedAsset.fileSizeBytes)}
                />
                <Metadata
                  label="Resolution"
                  value={formatResolution(selectedAsset)}
                />
                <Metadata label="Source" value={selectedAsset.sourceType} />
                <Metadata
                  label="Updated"
                  value={formatDate(
                    selectedAsset.metadataCheckedAt ?? selectedAsset.updatedAt,
                  )}
                />
                <Metadata
                  label="Use"
                  value={
                    isLibraryFallback(selectedAsset)
                      ? "fallback"
                      : selectedAsset.assetType
                  }
                />
                <Metadata
                  label="Video codec"
                  value={selectedAsset.videoCodec ?? "—"}
                />
              </dl>
              {selectedAsset.metadataError ? (
                <p className="mt-3 rounded-md border border-danger-line bg-danger-soft p-3 text-xs text-danger-strong">
                  {selectedAsset.metadataError}
                </p>
              ) : null}
              {durationChanged(selectedAsset) ? (
                <p className="mt-3 rounded-md border border-warn-line bg-warn-soft p-3 text-xs text-warn-strong">
                  Duration changed during metadata refresh. Scheduled blocks
                  were preserved.
                </p>
              ) : null}
              <LibraryAssetActions
                key={
                  selectedAsset.id +
                  selectedAsset.updatedAt +
                  String(isLibraryFallback(selectedAsset))
                }
                assetType={selectedAsset.assetType}
                description={selectedAsset.description ?? ""}
                orientation={String(
                  selectedAsset.metadata?.orientation ?? "auto",
                )}
                mediaKind={selectedAsset.mediaKind}
                updatedAt={selectedAsset.updatedAt}
                id={selectedAsset.id}
                title={selectedAsset.title}
                csrf={csrf}
                fallback={isLibraryFallback(selectedAsset)}
                fallbackReason={fallbackEligibility(selectedAsset)}
              />
              {selectedAsset.sourceType === "public_url" &&
              selectedAsset.status !== "archived" ? (
                <div className="mt-4">
                  <RefreshAssetButton assetId={selectedAsset.id} />
                </div>
              ) : null}
            </div>
          ) : (
            <div className="p-4 text-sm text-muted">
              Select an asset to inspect it.
            </div>
          )}
        </aside>
      </section>
    </AdminShell>
  );
}

function AssetPreview({ asset }: { asset: MediaAsset }) {
  const previewUrl = asset.url || asset.thumbnailUrl || null;

  if (asset.mediaKind === "image" && previewUrl) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg border border-line bg-panel">
        <img
          src={previewUrl}
          alt={asset.title}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  if (asset.mediaKind === "audio" && asset.url) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-lg border border-line bg-panel p-4">
        <span className="grid h-10 w-10 place-items-center rounded-full border border-info-line bg-info-soft text-accent-positive">
          <Music size={18} aria-hidden="true" />
        </span>
        <audio src={asset.url} controls preload="metadata" className="w-full">
          <track kind="captions" />
        </audio>
      </div>
    );
  }

  if (
    asset.mediaKind === "video" &&
    asset.url &&
    (asset.playbackKind === "video_file" ||
      /\.(mp4|webm|mov|m4v)(\?|$)/i.test(asset.url))
  ) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg border border-line bg-black">
        <video
          src={asset.url}
          poster={asset.thumbnailUrl ?? undefined}
          controls
          muted
          preload="metadata"
          className="h-full w-full object-contain"
        >
          <track kind="captions" />
        </video>
      </div>
    );
  }

  if (asset.thumbnailUrl) {
    return (
      <div className="aspect-video overflow-hidden rounded-lg border border-line bg-panel">
        <img
          src={asset.thumbnailUrl}
          alt={asset.title}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="grid aspect-video place-items-center rounded-lg border border-line bg-panel text-muted">
      <div className="flex flex-col items-center gap-1.5">
        {asset.mediaKind === "image" ? (
          <ImageIcon size={26} aria-hidden="true" />
        ) : asset.mediaKind === "audio" ? (
          <Music size={26} aria-hidden="true" />
        ) : (
          <Film size={26} aria-hidden="true" />
        )}
        <span className="technical-label text-[10px]">No direct preview</span>
      </div>
    </div>
  );
}

function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="technical-label text-[10px] text-muted">{label}</dt>
      <dd className="mt-0.5 truncate font-technical text-xs font-medium text-ink">
        {value}
      </dd>
    </div>
  );
}

function FacetGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line p-3 last:border-b-0">
      <p className="technical-label px-2 text-[10px] text-subtle">{title}</p>
      <div className="mt-1.5 grid gap-0.5">{children}</div>
    </section>
  );
}

function FacetLink({
  href,
  active,
  label,
  count,
}: {
  href: string;
  active: boolean;
  label: string;
  count?: number;
}) {
  return (
    <Link
      href={href}
      className={[
        "flex min-h-8 items-center gap-2 rounded-md px-2 text-xs font-medium transition-colors",
        active
          ? "bg-surface-selected-positive font-semibold text-info-strong"
          : "text-muted hover:bg-surface hover:text-ink",
      ].join(" ")}
    >
      <FolderOpen size={13} aria-hidden="true" />
      <span className="truncate">{label}</span>
      {typeof count === "number" ? (
        <span className="ml-auto font-technical text-[10px]">{count}</span>
      ) : null}
    </Link>
  );
}

function assetHref(
  current: {
    q?: string;
    status?: string;
    source?: string;
    kind?: string;
    asset?: string;
  },
  change: Partial<{
    q: string;
    status: string;
    source: string;
    kind: string;
    asset: string;
  }>,
) {
  const params = new URLSearchParams();
  const next = { ...current, ...change };

  for (const [key, value] of Object.entries(next)) {
    if (value && value !== "all" && key !== "uploaded" && key !== "deleted") {
      params.set(key, value);
    }
  }

  return `/admin/assets${params.size ? `?${params.toString()}` : ""}`;
}

function formatDuration(seconds?: number | null) {
  if (!seconds) {
    return "—";
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  return [hours, minutes, rest]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

function formatBytes(bytes?: number | null) {
  if (!bytes) {
    return "—";
  }

  if (bytes >= 1024 ** 2) {
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  }

  return `${Math.round(bytes / 1024)} KB`;
}

function formatResolution(asset: MediaAsset) {
  if (!asset.width || !asset.height) {
    return asset.qualityLabel ?? "—";
  }

  return `${asset.width}×${asset.height}${asset.qualityLabel ? ` · ${asset.qualityLabel}` : ""}`;
}

function formatDate(value?: string | null) {
  if (!value) {
    return "Never";
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function searchableText(asset: MediaAsset) {
  return [
    asset.title,
    asset.description,
    asset.sourceType,
    asset.playbackKind,
    asset.canonicalUrl,
    JSON.stringify(asset.metadata ?? {}),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function durationChanged(asset: MediaAsset) {
  const previous = asset.metadata?.previous_duration_seconds;

  return (
    typeof previous === "number" &&
    asset.durationSeconds !== null &&
    previous !== asset.durationSeconds
  );
}
