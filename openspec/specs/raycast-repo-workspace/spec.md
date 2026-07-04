# Raycast Repo Workspace Specification

## Purpose

Define the per-repository workspace view pushed from the Raycast launcher: worktrees and branches for the selected repository, with per-row git and editor actions. The view is a pushed React component, not a standalone Raycast command.

## Requirements

### Requirement: Repo workspace view

The workspace SHALL list the repository's primary checkout, its linked worktrees, and local branches without a worktree.

#### Scenario: User opens the workspace for a repository

- **WHEN** the workspace view is pushed for a repository
- **THEN** it SHALL show three sections: "Repository" (the primary checkout, tagged "local"), "Worktrees" (non-primary worktrees), and "Local" (branches with no worktree, tagged "no worktree")
- **AND** worktree rows SHALL show the branch name (or `(detached @ <sha>)`), the folder short name, ahead/behind when available, and a dirty/clean tag
- **AND** branch rows SHALL show the branch name and short SHA
- **AND** opening the workspace SHALL record the repository in the shared recents file

#### Scenario: Repository cannot be read

- **WHEN** listing worktrees or branches fails
- **THEN** the extension SHALL show a failure toast including the git stderr

#### Scenario: User filters within the workspace

- **WHEN** the user types in the search field
- **THEN** rows SHALL be filtered by branch name or path across all sections

### Requirement: Worktree row actions

Primary and linked worktree rows SHALL expose a ⌘K panel with "Open in", "App", and "Git" sections.

#### Scenario: Open in actions

- **WHEN** the user opens the panel on a worktree row
- **THEN** the "Open in" section SHALL list, in order: Claude Code (default ⏎), Cursor (⌘↵), Codex, Zed, Terminal (⌘T), and Reveal in Finder (⌘F), each launching against the worktree path
- **AND** the "App" section SHALL offer "Open in gh-viewer" via the deep link

#### Scenario: Git actions

- **WHEN** the user opens the panel on a worktree row
- **THEN** the "Git" section SHALL offer: "Commit Changes…" (⌘C, pushes a form whose submit runs `git add -A && git commit -m <message>` in the worktree), Push (⌘U, `git push`), Pull (`git pull --ff-only`), and "Merge Main → Branch" (merges the repo's default branch, detected from `origin/HEAD` with main/master fallback)
- **AND** each operation SHALL show an animated toast that resolves to success or failure with the git stderr
- **AND** the primary row SHALL additionally offer "Create Worktree…" (⌘N) for its branch, and non-primary rows SHALL offer destructive "Remove Worktree" (⌘⌫)

#### Scenario: User removes a worktree

- **WHEN** the user picks "Remove Worktree"
- **THEN** the extension SHALL confirm, then run `git worktree remove <path>`
- **AND** if removal fails on a dirty worktree it SHALL offer a second force confirmation that runs `git worktree remove --force <path>`

### Requirement: Branch row actions

Branch-without-worktree rows SHALL expose branch-scoped actions; destructive worktree actions SHALL NOT appear.

#### Scenario: User opens the panel on a branch row

- **WHEN** the user opens ⌘K on a branch row
- **THEN** the "Branch" section SHALL offer: "Create Worktree…" (⌘N, pushes a form to choose a target path; creates the branch with `-b` if it does not exist), "Checkout in Repository" (checks the branch out in the primary worktree), "Delete Branch" (⌘⌫), and "Force Delete Branch" (⇧⌘⌫)
- **AND** the "Open in" actions SHALL target the primary repository path
- **AND** the "App" section SHALL offer "Open in gh-viewer"

#### Scenario: Branch is not fully merged

- **WHEN** a non-force delete fails
- **THEN** the extension SHALL offer a force-delete confirmation explaining that unmerged commits will be lost, and run `git branch -D` on confirm

### Requirement: Editor launch mechanisms

The extension SHALL launch each target with its own mechanism and surface failures as toasts.

#### Scenario: Editor launch paths

- **WHEN** an "Open in" action runs
- **THEN** Cursor and Zed SHALL spawn their PATH binaries detached; Codex SHALL run `codex app <path>`; Claude Code SHALL open the `claude://code/new?folder=<urlencoded>` URL scheme; Terminal SHALL run `open -a Terminal <path>`; Finder SHALL run `open <path>`

#### Scenario: Editor launch fails

- **WHEN** the binary is missing from PATH, or the URL scheme has no registered handler
- **THEN** the extension SHALL show a failure toast identifying the target and the failure mode (e.g. "Cursor CLI (`cursor`) not found on PATH.", "Claude.app is not installed or not registered with macOS.")
- **AND** SHALL NOT throw an unhandled error
