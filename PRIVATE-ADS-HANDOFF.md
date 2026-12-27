# Codex handoff: private sponsor ads in Preppa

## Objective

Implement a small channel-based API for privately sold sponsor banners, initially for the `lier-ski` channel. Both the replacement iOS and Android apps will consume it. Serve static images from Preppa; no advertising SDK is required.

The owner approved the recommended initial scope:

- Public banner retrieval.
- Anonymous reporting of inappropriate ads.
- Campaign administration through documented SQL.
- No impression/click measurement, admin UI, or mobile implementation in this task.

Read applicable repository instructions and inspect the actual backend, database schema, and existing channel implementation before editing. Follow the session's authorization and deployment rules. This document is a proposed implementation contract, not proof of the current database structure.

## Context

Preppa is an ASP.NET Core / Entity Framework backend using SQL Server. Channel-based site selection has already been implemented and deployed:

```http
GET /api/channels/lier-ski/sites
```

Reuse its channel identity, enabled state, naming, and publication rules. A channel contains curated weather/webcam locations and independent preparation sites, including sites 14 and 15. Do not hard-code those IDs into the ad system.

On the Mac, backend source was previously found on `origin/birger64`, while `main` contained only a README. Inspect the PC checkout rather than assuming a branch. Relevant existing documentation included `API_ENDPOINTS.md` and `docs/api.md`.

The older apps obtained ads using `restservice.ashx?m=getrandomad&l=<level>`. Review existing ad storage/assets if available before designing a migration. Do not reuse old numeric levels as the new public placement contract without an explicit mapping.

## API 1: retrieve one eligible banner

```http
GET /api/channels/{channelKey}/ads?placement=home-banner
GET /api/channels/{channelKey}/ads?placement=trail-banner&siteId=15
```

Use an array containing zero or one banner to keep clients simple while allowing later extension.

```json
[
  {
    "id": 42,
    "advertiserName": "Example local sponsor",
    "label": "Annonse",
    "imageUrl": "https://www.preppa.net/ads/example.jpg",
    "targetUrl": "https://advertiser.example",
    "altText": "Sponsor message describing the offer",
    "width": 1200,
    "height": 300
  }
]
```

The numbers and URLs above are illustrative, not seed data. `id` identifies the ad creative, not its campaign. Width and height are the actual image dimensions, allowing clients to reserve layout space.

### Contract and eligibility

- Anonymous, read-only endpoint; use explicit DTOs, not EF entity serialization.
- Require a valid named placement. Initial supported placements: `home-banner`, `weather-banner`, `trail-banner`. Missing, malformed, or unsupported placement: `400`.
- Unknown or disabled channel: `404`.
- Optional `siteId` must be a positive integer. Invalid format/value: `400`.
- If supplied, the site must be an enabled, publicly eligible member of the requested channel, using the existing channel publication rules. Otherwise return `404`.
- Campaign, ad, and advertiser must be enabled.
- Campaign channel and placement must match.
- Use UTC and a half-open active interval: `StartsAtUtc <= now < EndsAtUtc`. Permit a null end for an ongoing campaign. Reject an end that is not later than its start.
- Without `siteId`, consider channel-wide campaigns only (`SiteId IS NULL`).
- With `siteId`, consider both channel-wide campaigns and campaigns targeting that exact site. No implicit geographic or preparation-area expansion.
- Select one eligible campaign by positive integer rotation weight. Equal weights give equal selection probability. Weight controls rotation, not guaranteed delivery or billing.
- Return `200 []` if nothing qualifies. Do not fall back to ads from another channel or placement.
- Do not return internal contact details, reports, campaign administration fields, or navigation properties.
- Initially send `Cache-Control: no-store` for ad selection. Image assets can use long caching with immutable/versioned filenames. Avoid shared caching that freezes rotation or serves expired campaigns.

## Proposed database model

Adapt names and key types to existing conventions. Prefer the repository's current SQL-first or migration approach; do not introduce a competing schema-management system.

### Advertiser

- `Id` primary key.
- `Name` required, bounded string.
- `IsEnabled` required.

### Ad

- `Id` primary key.
- `AdvertiserId` foreign key.
- `ImagePath` required, bounded path for a controlled asset on the Preppa origin.
- `TargetUrl` required, bounded absolute HTTPS URL.
- `AltText` required, bounded plain text.
- `Width`, `Height` positive integers matching the asset.
- `IsEnabled` required.

Construct `imageUrl` from a configured public origin, not an untrusted HTTP Host header. Store and serve static raster images (JPEG, PNG, or WebP); no arbitrary HTML, JavaScript, tracking pixels, or executable creative. Use approved assets and HTTPS destinations. Do not fetch destination URLs on the server.

### AdCampaign

- `Id` primary key.
- `AdId` foreign key.
- `ChannelId` foreign key to the existing channel table.
- `Placement` required bounded value from the supported placement set.
- `SiteId` nullable foreign key to Site; null means channel-wide.
- `StartsAtUtc` required UTC timestamp.
- `EndsAtUtc` nullable UTC timestamp.
- `Weight` positive integer, default 1.
- `IsEnabled` required.

Use database check constraints for supported placements, positive dimensions/weight, and valid start/end ordering where appropriate. Define foreign-key deletion behavior explicitly; retain creatives/campaigns needed by reports instead of cascading away report history. Add indexes justified by the channel/placement/active-campaign query. Revalidate site membership during retrieval even if configuration was valid when inserted.

### AdReport

- `Id` primary key.
- `ChannelId` foreign key.
- `AdId` foreign key.
- `Reason` bounded allowlisted value.
- `Comment` optional plain text, maximum 1000 characters.
- `CreatedAtUtc` server-assigned UTC timestamp.
- `Status` with default `new`, supporting SQL review/closure.

Do not collect device IDs, advertising IDs, user accounts, or contact details in this feature. Do not persist raw IP addresses in the reports table. Inspect infrastructure logging separately and document actual retention; do not claim that ordinary server logs contain no personal data.

## API 2: report an inappropriate ad

```http
POST /api/channels/{channelKey}/ads/{adId}/reports
Content-Type: application/json

{
  "reason": "inappropriate",
  "comment": "Optional explanation"
}
```

Contract:

- Anonymous; no user login required.
- Initial reasons: `inappropriate`, `misleading`, `broken-link`, `other`.
- Trim input; reject unknown reasons, oversized comments, invalid IDs, and malformed bodies with `400`. Bound total request size as well.
- Unknown channel/ad or an ad that has never been assigned to this channel: `404`.
- Accept a report for a previously assigned ad even after its campaign expires or is disabled: the user may still have that banner open. No need to prove an impression or expose an ad-history endpoint.
- Store the report with server-assigned time and initial status; return `202 Accepted` with no report contents or internal IDs.
- Rate-limit anonymously using the backend's established mechanism; return `429` on excess. Confirm reverse-proxy forwarding configuration before trusting client-IP headers. Do not trust arbitrary forwarded headers.
- Avoid logging comment bodies. Render comments as text wherever reviewed.
- Do not send external email or other notifications as part of this task. Provide a SQL query/workflow to review pending reports regularly and disable ads when necessary.

The app will expose a small information/report action beside each banner. The retrieval response's `id` and configured channel key are sufficient to submit a report.

## Privacy and presentation intent

- Clearly label banners `Annonse`.
- Select by channel, named placement, optionally the site the user chose, plus campaign scheduling/weight. No behavioral profiling or GPS-based targeting.
- No measurement endpoint, personalized identifiers, advertiser tracking SDKs, or unique user tokens appended to outgoing links.
- Open the validated advertiser URL on tap; do not add a redirect/tracking endpoint in this phase.
- Suggested in-app explanation: “Annonsen velges ut fra appen og eventuelt stedet du ser på, ikke en personlig annonseprofil.” Ensure wording matches the implementation.
- Mobile/store privacy declarations must later describe the complete app, including other SDKs, separately. This API alone does not establish store-policy compliance for the whole app.

## Implementation sequence

1. Inspect repository instructions, branch, working-tree state, deployed channel schema, model conventions, and existing ad data/assets. Preserve unrelated work.
2. Inspect database metadata with read-only queries. Never print credentials, connection strings, or unrelated personal data.
3. Prepare a reviewable repeatable schema script/migration with constraints and indexes, following repository conventions.
4. Implement explicit DTOs, eligibility queries, weighted selection, validation, reporting, and rate limiting. Keep selection testable using a controllable clock and random source.
5. Prepare separate sample/seed configuration using real channel and advertiser information only when confirmed. Keep placeholders disabled; do not publish fabricated sponsors or campaigns.
6. Document SQL maintenance: create advertiser/ad/campaign, target a site, change weight, schedule/expire campaigns, disable an ad, list pending reports, mark a report reviewed, and retain/delete reports under a documented retention policy. Agree the retention duration with the owner rather than silently choosing permanent retention.
7. Run meaningful backend tests and development-database verification. Apply/deploy according to existing session authorization and environment rules. Do not silently modify an unidentified production database.
8. Update `API_ENDPOINTS.md` / `docs/api.md` or current equivalents with examples, errors, UTC conventions, caching, and reporting behavior.
9. Report exact files/scripts changed, tests run, database changes actually applied, deployment state, and remaining configuration decisions.

## Acceptance checks

- Enabled channel + eligible campaign returns one correctly shaped banner.
- No eligible campaign returns `200 []`; unknown/disabled channel returns `404`.
- Campaigns never leak across channels or placements.
- With no site context, site-targeted ads are excluded.
- With valid site context, channel-wide and exact-site campaigns are eligible; other sites' campaigns are excluded.
- Private, disabled, or nonmember sites cannot select site-targeted ads.
- Disabled advertiser/ad/campaign and future/expired campaigns are excluded; UTC boundary behavior is correct.
- Positive-weight selection behaves correctly under deterministic tests. Avoid flaky probabilistic tests.
- Invalid placement, URL/configuration, request values, and oversized reports are rejected appropriately.
- Valid report is stored and returns `202`; expired but previously assigned ad can still be reported.
- Reporting an unrelated channel/ad pair returns `404`; rate limiting returns `429`.
- Existing site selection and website consumers remain unaffected.
- Responses contain no EF graphs, private advertiser details, or report contents.
- No impression/click endpoint, external notification, public administration endpoint, or mobile implementation is added.

## Deliverable to hand back

Provide the final API contract, repeatable database scripts, SQL operations examples, validation results, and any remaining owner decisions (real sponsor assets, campaign schedule, retention). Supply deployed endpoint examples if deployed. A later Mac task will integrate this API into the mobile app.
