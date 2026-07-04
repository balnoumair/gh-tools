# Review Workspace Specification

## Purpose

Define the desktop Review window ("Pulse"): a two-pane workspace with a repository/worktree/PR sidebar on the left and a detail pane on the right for reviewing pull request diffs, inspecting worktree diffs, and creating or removing worktrees. This replaces the former single-column Git Manager window.

## Requirements

### Requirement: Window layout

The Review window SHALL render a title bar, a fixed-width sidebar, and a main detail pane.

#### Scenario: Window renders

- **WHEN** the Review window opens
- **THEN** it SHALL show a draggable title bar with a centered title ("Review", or "Settings" while the settings view is open) and Refresh + Settings buttons on the right
- **AND** a 322px sidebar SHALL always be visible on the left
- **AND** the main pane SHALL show the selected PR, the selected worktree, the settings view, or an empty state

#### Scenario: User refreshes

- **WHEN** the user clicks Refresh
- **THEN** the app SHALL clear the cached PR diffs, force a pull request refresh, and reload repository roots and statuses

#### Scenario: Nothing is selected

- **WHEN** no repositories are known
- **THEN** the main pane SHALL prompt to add a local repository with an "Add repository…" button
- **WHEN** repositories exist but nothing is selected
- **THEN** the main pane SHALL prompt to select a PR or worktree

### Requirement: Repository roots

The sidebar SHALL list repository roots loaded from the shared recents file, each enriched with live git status and the user's open PRs.

#### Scenario: Roots are loaded

- **WHEN** the window loads or refreshes
- **THEN** the app SHALL read the shared recents list and fetch each repository's status in parallel
- **AND** each root SHALL show a monogram, the repo name, a dirty dot when the working copy has uncommitted changes, and a "New worktree" button
- **AND** each root's PRs SHALL be matched from the poller list by repository short name

#### Scenario: Root expansion is persisted

- **WHEN** the user collapses or expands a root or its Pull requests subsection
- **THEN** the state SHALL be persisted in the review settings (`openRoots`, `prSectionsOpen`) keyed by repo path, with missing entries treated as open

#### Scenario: User adds a repository

- **WHEN** the user clicks "Add local repository…" (or "Add repository…" in the empty state)
- **THEN** the app SHALL show a native open-directory dialog
- **AND** SHALL accept a folder that contains `.git` or passes git repository detection
- **AND** SHALL record the repository in the shared recents file and reload the sidebar

### Requirement: Sidebar worktree and PR rows

Each expanded root SHALL list its worktrees followed by a Pull requests subsection.

#### Scenario: Worktree rows

- **WHEN** a root is expanded
- **THEN** each worktree SHALL render as a row with its branch name, a "main" badge when primary, a `#<number>` badge when an open PR's head branch matches the worktree branch, a modified/clean indicator, and ahead/behind counts
- **AND** clicking a row SHALL open the worktree detail view

#### Scenario: PR rows

- **WHEN** the Pull requests subsection is open
- **THEN** it SHALL list only PRs whose head branch has no local worktree, each with a CI dot, PR number, two-line title, mention type, and author
- **AND** clicking a row SHALL open the PR detail view
- **AND** when every PR is checked out locally the subsection SHALL say "all PRs checked out locally"; with no open PRs it SHALL say "no open PRs"

#### Scenario: PR section visibility per repo

- **WHEN** the review setting `showPR` is false for a repo name
- **THEN** that root's Pull requests subsection SHALL NOT be rendered

### Requirement: PR detail and review submission

The PR detail view SHALL show the pull request diff and let the user compose and submit a GitHub review.

#### Scenario: PR diff is loaded

- **WHEN** a PR is selected
- **THEN** the main process SHALL fetch the diff with `gh pr diff <number> --repo <owner/repo>` and the base/head branch names with `gh pr view`
- **AND** the view SHALL show a breadcrumb (repo › #number), title, a GitHub button that opens the PR externally, CI status, base ← head branch chips, and +additions/−deletions/file totals
- **AND** the raw patch SHALL be rendered by the diff viewer, with a parsed-files fallback and an error message when the diff cannot be loaded
- **AND** fetched diffs SHALL be cached per PR (keyed to its updated time) until refresh

#### Scenario: User composes a review

- **WHEN** the user is on a PR
- **THEN** they SHALL be able to enter an optional summary, toggle exactly one decision (Approve / Request changes / Comment), and draft inline comments anchored to diff lines (including multi-line ranges and either side)
- **AND** drafts SHALL persist per PR while the window is open

#### Scenario: User submits a review

- **WHEN** the user submits with a decision selected
- **THEN** the main process SHALL resolve the PR's head commit and POST the review (event, body, comments) to the GitHub review API via `gh api`
- **AND** success or failure SHALL be reported inline

#### Scenario: Checkout as worktree

- **WHEN** the user clicks "Checkout as worktree" on a PR with no matching local worktree
- **THEN** the app SHALL create a worktree for the PR's head branch at `<repoPath>-<branch>` (slashes replaced with dashes) and reload the sidebar
- **WHEN** a matching worktree already exists
- **THEN** the button SHALL read "Go to worktree" and navigate to that worktree's detail view

### Requirement: Worktree detail

The worktree detail view SHALL show the worktree's state, editor launchers, and its uncommitted and committed diffs.

#### Scenario: Worktree header

- **WHEN** a worktree is selected
- **THEN** the view SHALL show the folder name breadcrumb, the branch name, a "primary" badge when primary, a linked-PR button (opens the PR externally) when an open PR matches the branch, the modified/clean state, ahead/behind counts, and the worktree path

#### Scenario: Editor strip

- **WHEN** the worktree header renders
- **THEN** it SHALL show launcher buttons only for editors enabled in the review settings (Cursor, Claude, Codex, Zed, Terminal, Finder)
- **AND** clicking one SHALL launch that editor against the worktree path via the editor-launcher

#### Scenario: Worktree diffs

- **WHEN** a worktree is selected
- **THEN** the main process SHALL compute the uncommitted diff (`git diff HEAD`) and the committed diff (`git log --patch origin/main..HEAD`)
- **AND** when both are non-empty the view SHALL offer Uncommitted/Committed tabs; otherwise it SHALL show the non-empty section under a labeled band
- **AND** a clean, up-to-date worktree SHALL show "Working tree clean — up to date with main."
- **AND** results SHALL be cached per worktree path until refresh

#### Scenario: Worktree overflow menu

- **WHEN** the user opens the ⋯ menu
- **THEN** it SHALL offer "New branch…" (creates a worktree on a new branch), "New worktree…" (from an existing branch), and destructive "Delete branch" / "Remove worktree" items that are disabled for the primary worktree
- **AND** "Remove worktree" SHALL remove the worktree and return to the empty state
- **AND** new worktrees SHALL be created at `<repoPath>-<branch>` (slashes replaced with dashes)

#### Scenario: Placeholder git actions

- **WHEN** the actions row renders
- **THEN** Commit (dirty worktrees), Push, Pull, and Merge main (behind worktrees) buttons are displayed but are not yet wired to git operations; the customizable git commands in settings are reserved for them
