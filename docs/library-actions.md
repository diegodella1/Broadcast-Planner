# Library deletion and fallback

Open **Library**, then select an asset. The **Asset actions** section appears in the inspector on the right (below the list on smaller screens).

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

Focused tests cover confirmation/cancel behavior, readiness, protected references, the absence of force deletion, authentication/CSRF, field preservation and clearing legacy fallback designations. Existing media mutation regression tests also pass.

The private browser acceptance script is `scripts/rehearsal-library-test.mjs`. It uses a synthetic uploaded video and the named operator account, never resets the schedule, protects scheduled media, renders the selected video through the existing output with a no-active-block preview, then removes fallback and deletes only its own uploaded file. A pre-existing selected fallback stops the test before mutation. Browser receiver/OBS acceptance remains separate.
