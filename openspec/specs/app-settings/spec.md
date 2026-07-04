# App Settings Specification

## Purpose

Define the persisted user settings shared by the notifier (menubar popover + notifications) and the Review window, their storage format, merge semantics, and the Settings view inside the Review window.

## Requirements

### Requirement: Settings persistence

The system SHALL persist settings as JSON in `~/.gh-tools` (version 1) with `notifier` and `review` sections.

#### Scenario: Settings are loaded

- **WHEN** the app starts (and whenever the renderer requests settings)
- **THEN** the main process SHALL read `~/.gh-tools` and deep-merge it over the defaults, so missing keys keep their default values
- **AND** a missing or unreadable file SHALL yield the defaults
- **AND** the notifier poll interval SHALL be applied to the GitHub poller after load

#### Scenario: Settings are saved

- **WHEN** the renderer sends a settings patch
- **THEN** the main process SHALL deep-merge the patch into the cached settings (record fields like `mutedRepos`, `hiddenRepos`, `editors`, `showPR`, `openRoots`, `prSectionsOpen`, and `commands` merge per key), write the result to `~/.gh-tools`, and return it
- **AND** notifier patches SHALL be applied to the poller immediately

### Requirement: Notifier settings

The notifier section SHALL hold the poll interval (`30s`, `1m`, `5m`, `15m`, `30m`, `manual`; default `5m`), per-event notification toggles (review requests, assigned, mentions, CI, sound, only-in-background), pause-on-battery, and per-repository `mutedRepos` / `hiddenRepos` maps keyed by `owner/repo`.

#### Scenario: Repo flags match legacy entries

- **WHEN** a muted/hidden lookup runs for `owner/repo`
- **THEN** an entry under the bare repo short name SHALL also count as flagged (legacy format)

#### Scenario: Stored-but-unenforced toggles

- **WHEN** `pauseOnBattery`, `notifyCI`, or `notifyOnlyInBackground` are set
- **THEN** they SHALL be persisted and shown in the Settings view, but no runtime behavior is attached to them yet (interval, per-type toggles, sound, mute, and hide are the enforced settings)

### Requirement: Review settings

The review section SHALL hold the enabled editors and default editor, per-repo PR-section visibility (`showPR`, keyed by repo name), sidebar expansion state (`openRoots`, `prSectionsOpen`, keyed by repo path), and per-command git command overrides.

#### Scenario: Git command defaults

- **WHEN** a git command is looked up by id (`push`, `pull`, `fetch`, `commit`, `merge`, `wadd`, `wremove`, `bdelete`)
- **THEN** the override from settings SHALL be used when present, otherwise the built-in default (e.g. `git push origin HEAD`, `git worktree add {path} {branch}`)

### Requirement: Settings view

The Review window SHALL include a Settings view with a Notifier tab and a Review app tab, toggled from the title bar.

#### Scenario: Notifier tab

- **WHEN** the Notifier tab is open
- **THEN** it SHALL offer the poll-interval segmented control, the pause-on-battery toggle, and the notification toggles
- **AND** it SHALL list the repositories from the current GitHub PR activity, each with Mute and Hide toggles; turning Hide on SHALL also set Mute, and the Mute toggle SHALL be disabled while hidden

#### Scenario: Review app tab

- **WHEN** the Review app tab is open
- **THEN** it SHALL list the editors (Cursor, Claude Code, Codex, Zed, Terminal, Finder) with an enable toggle and a default-editor radio; the default SHALL only be settable on an enabled editor, disabling the default SHALL move it to another enabled editor, and the last enabled editor SHALL NOT be disableable
- **AND** it SHALL list the local repositories from shared recents with a per-repo "Show PRs" toggle
- **AND** it SHALL show an editable command box per git command with a "customized" badge and a Reset action when the value differs from the default

#### Scenario: Settings changes are applied live

- **WHEN** the user changes a setting
- **THEN** the renderer SHALL patch the store optimistically and persist through the settings IPC
- **AND** closing the settings view SHALL flush pending writes
