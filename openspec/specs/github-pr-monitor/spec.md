# GitHub Pull Request Monitor Specification

## Purpose

Define authentication, polling, notification, and popover-list behavior for monitoring GitHub pull requests that are relevant to the current user. All GitHub access goes through the `gh` CLI — no direct HTTP calls and no stored tokens.

## Requirements

### Requirement: GitHub CLI authentication

The system SHALL authenticate exclusively through the GitHub CLI.

#### Scenario: GitHub CLI is authenticated

- **WHEN** a token is available from `gh auth token`
- **THEN** the system SHALL report `authenticated: true` with source `gh-cli`
- **AND** SHALL fetch the username with `gh api user --jq .login`
- **AND** SHALL cache the token and username for subsequent calls

#### Scenario: GitHub CLI token is unavailable

- **WHEN** no GitHub CLI token can be obtained
- **THEN** the auth status SHALL report `authenticated: false`
- **AND** polling SHALL not start
- **AND** the popover SHALL show a "Connect GitHub" prompt telling the user to run `gh auth login` and retry, noting the required `repo` + `read:org` scopes

### Requirement: Pull request polling

The system SHALL poll GitHub for open pull requests relevant to the authenticated user, at the interval configured in the notifier settings.

#### Scenario: Polling starts

- **WHEN** the app is ready and a GitHub CLI token exists
- **THEN** the system SHALL immediately refresh pull requests
- **AND** SHALL continue refreshing on the configured interval

#### Scenario: Poll interval setting changes

- **WHEN** the notifier interval setting changes (`30s`, `1m`, `5m`, `15m`, `30m`)
- **THEN** active polling SHALL restart with the new interval
- **AND** intervals SHALL never be shorter than 30 seconds

#### Scenario: Manual interval

- **WHEN** the notifier interval is set to `manual`
- **THEN** background polling SHALL stop
- **AND** pull requests SHALL refresh only on explicit user refresh

### Requirement: Relevant pull request discovery

The system SHALL discover pull requests in a single `gh api graphql` request combining four search queries: `review-requested:@me` (first 50), `mentions:@me` (first 30), `assignee:@me` (first 30), and `author:@me` (first 50), all restricted to open PRs.

#### Scenario: Pull requests overlap across queries

- **WHEN** the same pull request appears in more than one query result
- **THEN** the system SHALL keep a single entry keyed by the PR's database id
- **AND** SHALL assign the mention type of the first query that returned it, in the order review_requested → mentioned → assigned → authored

#### Scenario: Pull request list is prepared

- **WHEN** query results have been merged
- **THEN** the system SHALL sort pull requests by `updatedAt` descending
- **AND** each entry SHALL include repository full name, PR number, title, URL, head branch name, author login and avatar URL, CI status, updated time, and mention type

#### Scenario: CI status is derived

- **WHEN** the PR's last commit has a status check rollup
- **THEN** `SUCCESS` SHALL map to `success`; `FAILURE`/`ERROR` to `failure`; `PENDING`/`EXPECTED` to `pending`; anything else (including no rollup) to `unknown`

### Requirement: Pull request refresh resilience

The system SHALL preserve the latest successful pull request list when a refresh fails.

#### Scenario: GitHub refresh fails

- **WHEN** a refresh throws an error (gh failure, GraphQL errors, or no data)
- **THEN** the system SHALL return the cached pull request list
- **AND** SHALL not clear previously displayed pull requests

### Requirement: New pull request notifications

The system SHALL show a native notification for pull requests not seen in a prior non-empty refresh, filtered by the notifier settings.

#### Scenario: New pull request appears after initial refresh

- **WHEN** a refresh returns a PR id absent from the previous non-empty id set
- **THEN** the system SHALL show a native notification titled by mention type ("Review requested", "You were mentioned", "Assigned to you")
- **AND** the subtitle SHALL be `<repo short name> · #<number>` and the body `<author> · <title>`
- **AND** the notification SHALL be silent unless the sound setting is enabled

#### Scenario: Notification is filtered by settings

- **WHEN** the PR's repository is muted or hidden in the notifier settings, or the per-type toggle (review / assigned / mentions) is off
- **THEN** no notification SHALL be shown

#### Scenario: Authored pull requests

- **WHEN** the new PR's mention type is `authored`
- **THEN** no notification SHALL be shown

#### Scenario: User clicks a notification

- **WHEN** the user clicks a pull request notification
- **THEN** the app SHALL open the pull request URL externally
- **AND** SHALL release the notification reference

### Requirement: Popover pull request list

The popover SHALL display the pull request list grouped by repository, with filter tabs, and SHALL exclude repositories hidden in the notifier settings.

#### Scenario: User is unauthenticated

- **WHEN** auth status is unauthenticated
- **THEN** the popover SHALL show the Connect GitHub prompt instead of the list

#### Scenario: Header

- **WHEN** the popover is visible
- **THEN** the header SHALL show a PR glyph, the "Pull requests" label, the count of listed PRs (after hidden-repo filtering), and a refresh button

#### Scenario: Filter tabs

- **WHEN** the list renders
- **THEN** tabs "All", "Review", and "Yours" SHALL be shown with their counts
- **AND** "Review" SHALL show only `review_requested` PRs, "Yours" only `authored` PRs, and "All" every listed PR (including mentioned and assigned)

#### Scenario: Repository groups and rows

- **WHEN** pull requests are listed
- **THEN** they SHALL be grouped by repository short name in the order produced by the poller, each group headed by a monogram, the repo name, and the group count
- **AND** each row SHALL show a CI status dot (green success / red failure / yellow pending / neutral unknown), the PR number, a two-line-clamped title, a colored mention-type label, the author login, and a relative age
- **AND** clicking a row SHALL open the pull request URL externally

#### Scenario: Hidden repositories

- **WHEN** a repository is flagged hidden in the notifier settings (matched by `owner/repo`, with legacy short-name entries also honored)
- **THEN** its PRs SHALL NOT appear in the popover and SHALL NOT count toward the header total

#### Scenario: List is empty after filtering

- **WHEN** no pull requests remain
- **THEN** the popover SHALL show an all-caught-up empty state

#### Scenario: Refresh fails in the renderer store

- **WHEN** fetching or refreshing pull requests fails
- **THEN** the popover SHALL show an error state with a retry action that forces a refresh

### Requirement: Push updates to the popover

The main process SHALL push refreshed pull request lists to the popover renderer.

#### Scenario: Poller receives updated pull requests

- **WHEN** the poller refreshes pull requests
- **THEN** the main process SHALL send the updated list over the prs-updated IPC channel if the popover exists
- **AND** the popover store SHALL replace its pull request list
