# Raycast Repo Launcher Specification

## Purpose

Define the Raycast "Open Repository" command: a searchable list of recent local repositories that pushes into the per-repo workspace view and shares its recents with the Electron app.

## Requirements

### Requirement: Repository launcher command

The Raycast extension SHALL expose an "Open Repository" command that lists recent repositories with live git metadata.

#### Scenario: User invokes Open Repository

- **WHEN** the user runs the "Open Repository" Raycast command
- **THEN** the extension SHALL render the recents list, most-recent-first
- **AND** each row SHALL show the repo name, its path as subtitle, and accessories: the current branch as a tag, the local branch count, a "dirty" tag when the working copy has uncommitted changes, and a "missing" tag when the repo cannot be read
- **AND** typing in the search field SHALL filter rows by name or path
- **AND** with no recents an empty view SHALL prompt to add a repository

#### Scenario: Default action

- **WHEN** the user presses ⏎ on a repository row
- **THEN** the extension SHALL push the repo workspace view for that repository

#### Scenario: Row action panel

- **WHEN** the user opens ⌘K on a repository row
- **THEN** the panel SHALL offer: Open Workspace (default), "Open in gh-viewer" (⌘G, App section), "Add Repository…" (⌘N, pushes a folder form), and destructive "Remove from Recents" (⌃X)

#### Scenario: Open in gh-viewer

- **WHEN** the user picks "Open in gh-viewer"
- **THEN** the extension SHALL open the `gh-viewer://repo?path=…&name=…` deep link
- **AND** on failure SHALL show a failure toast explaining that gh-viewer must be installed and run once to register the URL scheme

### Requirement: Shared recents storage

The launcher SHALL persist recents in the file shared with the Electron app: `~/Library/Application Support/gh-viewer/recents.json` (version 1, at most 20 entries).

#### Scenario: Recents are recorded

- **WHEN** a repository is added or its workspace is opened
- **THEN** the repo SHALL be written to the shared file with the current timestamp
- **AND** entries SHALL be deduplicated by resolved path, sorted most-recent-first, and capped at 20

#### Scenario: Legacy recents are migrated

- **WHEN** the shared file is empty but recents exist in the extension's legacy Raycast `LocalStorage`
- **THEN** the legacy entries SHALL be migrated into the shared file once and removed from `LocalStorage`
