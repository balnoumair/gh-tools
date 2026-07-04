# Worktree Management Specification

## Purpose

Define the main-process git worktree operations used by the Review window: listing worktrees with status, creating and removing worktrees, and committing inside a worktree.

## Requirements

### Requirement: List worktrees for a repository

The system SHALL list all Git worktrees attached to a repository, including the primary working tree, with each entry's path, checked-out branch, primary flag, and dirty / ahead / behind status.

#### Scenario: Worktrees are listed

- **WHEN** the renderer requests repository status or the worktree list
- **THEN** the main process SHALL run `git worktree list --porcelain` against the repository
- **AND** SHALL return one entry per worktree with `path`, `branch`, `primary` (path equals the repo path, or the worktree's `.git` is a directory), `dirty` (true if `git status --porcelain` in that worktree returns any line), and `ahead`/`behind` counts against the branch's upstream

#### Scenario: Worktree branch is detached

- **WHEN** a worktree has a detached HEAD
- **THEN** the worktree SHALL still be returned
- **AND** its `branch` field SHALL be the 8-character short SHA prefixed with `(detached) `
- **AND** its `ahead` and `behind` counts SHALL be `0`

#### Scenario: Branch has no upstream

- **WHEN** a worktree's branch has no upstream tracking ref
- **THEN** its `ahead` and `behind` counts SHALL be `0`

### Requirement: Create a worktree

The system SHALL create a new Git worktree on a chosen branch at a chosen filesystem path.

#### Scenario: User adds a worktree on an existing branch

- **WHEN** the renderer invokes the create-worktree command with a branch name and a target path
- **THEN** the main process SHALL run `git worktree add <path> <branch>`
- **AND** SHALL return a `GitOperationResult` with the worktree's resolved path on success

#### Scenario: Target path already exists

- **WHEN** the requested target path already exists on disk
- **THEN** the operation SHALL fail with a non-success result whose message indicates the path conflict
- **AND** SHALL NOT modify the repository

### Requirement: Remove a worktree

The system SHALL remove a non-primary worktree.

#### Scenario: User removes a worktree

- **WHEN** the renderer invokes remove-worktree on a worktree path
- **THEN** the main process SHALL run `git worktree remove <path>`

#### Scenario: User attempts to remove the primary worktree

- **WHEN** the target is the repository's primary worktree (or the repo path itself)
- **THEN** the main process SHALL refuse with a non-success result stating the primary cannot be removed
- **AND** the Review window's worktree menu SHALL disable the Remove action for primary worktrees

#### Scenario: Worktree has uncommitted changes

- **WHEN** the force option is set
- **THEN** the main process SHALL run `git worktree remove --force <path>`

### Requirement: Commit inside a worktree

The system SHALL stage and commit all changes inside a worktree, optionally pushing afterwards.

#### Scenario: Commit worktree changes

- **WHEN** the renderer invokes commit-worktree with a message
- **THEN** the main process SHALL run `git add -A` followed by `git commit -m <message>` in that worktree
- **AND** SHALL push the worktree's branch afterwards when `alsoPush` is set
- **AND** SHALL return a non-success result with the git error message on failure
