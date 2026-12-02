# Library editing, deletion and fallback

Open **Library**, then select an asset. The **Asset actions** section appears in the inspector on the right (below the list on smaller screens).

## Edit an asset

Select an asset, expand **Edit asset**, then change its title, description, asset type or presentation and click **Save asset**. Video files support Video, Ad, Promo and Fallback; audio and image files show compatible types. Choosing Fallback selects the silent loop; changing it to another type clears that asset's fallback assignment. The server checks readiness before selecting fallback and rejects an edit if the asset changed since the inspector loaded.

Duration, codec, source file and verification status remain detected technical fields. Editing an asset does not move scheduled blocks. Review existing uses before changing its editorial classification.

## Delete an asset

Click **Delete asset**, review the confirmation, then choose **Confirm delete**. **Cancel** leaves the asset unchanged. Deletion removes the library record and its uploaded file; remote source files are not deleted from their provider.

A selected fallback must be removed from fallback first. Assets referenced by schedule blocks/layers, a day fallback, active output override, guest or saved fallback sequence are blocked. Remove those references before trying again. The panel never offers force deletion. The server rechecks usage, requires an authenticated operator and CSRF token, and records the deletion in the audit trail.

## Use a video as fallback

1. Select a Ready video file or HLS video with a playable URL. Rejected, expired or failed media must be verified first.
2. Click **Use as fallback video**. The library marks it **Fallback** and replaces the previously selected video loop.
3. Verify the output before relying on it during a broadcast. Existing scheduled blocks are not moved.
4. Choose **Remove from fallback** to clear the selection before deleting it or choosing another continuity approach.

This reuses the existing **silent, looping video** fallback. It appears when the playout has no supported scheduled content. It does not automatically fill schedule gaps with new editorial blocks, interrupt a valid scheduled block or start an RTMPS stream.

For images, slides or a sequence with sound, follow **Build a fallback sequence with images, slides or sound** to the existing Loop Builder on the slides page. A selected fallback video takes priority over the fallback sequence; remove the video selection to use the sequence.

## Verification

Private release **20261202T201015Z-ba1547f-dirty-980401** passed the public HTTPS browser check with the `dubai-producer` operator: upload a synthetic clip, edit title/description/type to Ad, reload and verify persistence, cancel deletion and verify the file remains, then confirm deletion and verify the media endpoint returns 404. Scheduled-asset deletion was rejected. The existing fallback, clock and schedule were preserved. Run `scripts/rehearsal-library-edit-test.mjs` on the prepared rehearsal host for this focused flow; it cleans up only its own synthetic asset.

**94 focused tests passed**, plus TypeScript, production build and authentication/audit/schema guards. See `docs/evidence/dubai-2026-12-02/library-actions.json`. The separate H.264 compatibility copy decoded frames in Chromium; this is not an OBS receiver test.

Focused tests cover confirmation/cancel behavior, readiness, protected references, the absence of force deletion, authentication/CSRF, field preservation and clearing legacy fallback designations. Existing media mutation regression tests also pass.

The private browser acceptance script is `scripts/rehearsal-library-test.mjs`. It uses a synthetic uploaded video and the named operator account, never resets the schedule, protects scheduled media, renders the selected video through the existing output with a no-active-block preview, then removes fallback and deletes only its own uploaded file. If a fallback is already selected, the test preserves it and verifies its playback without selecting or removing it; otherwise it exercises selection and removal using its own uploaded video. Browser receiver/OBS acceptance remains separate.

## Media compatibility

“Ready” means the server inspected the file; verify actual decoding on the browser used for capture. MP4 is a container and can contain different codecs. The existing rehearsal fallback is HEVC/H.265 at 4K and did not decode in the test Chromium environment. Its selection and original file were preserved. A separate H.264/AAC, 1080p copy was prepared for browser verification and manual operator selection; the conversion does not change which asset is on output.

## Rollback

This change adds no database migration. The rehearsal release uses the existing deployment process. Roll back only to a verified previous release with `bash scripts/deploy_rehearsal.sh rollback`; this removes the new library controls but does not reverse operator media deletions or fallback configuration. Permanent file deletion requires backups for recovery.
