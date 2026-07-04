export const IPC = {
  // GitHub
  GITHUB_GET_PRS: 'github:get-prs',
  GITHUB_FORCE_REFRESH: 'github:force-refresh',
  GITHUB_PRS_UPDATED: 'github:prs-updated',
  GITHUB_GET_AUTH_STATUS: 'github:get-auth-status',

  // App
  APP_OPEN_REPO: 'app:open-repo',
  APP_OPEN_EXTERNAL: 'app:open-external',

  // Git management
  GIT_LOAD_RECENTS: 'git:load-recents',
  GIT_TOUCH_RECENT: 'git:touch-recent',
  GIT_REMOVE_RECENT: 'git:remove-recent',
  GIT_SELECT_REPO: 'git:select-repo',
  GIT_GET_REPO_STATUS: 'git:get-repo-status',
  GIT_LIST_WORKTREES: 'git:list-worktrees',
  GIT_CREATE_WORKTREE: 'git:create-worktree',
  GIT_REMOVE_WORKTREE: 'git:remove-worktree',
  GIT_COMMIT_WORKTREE: 'git:commit-worktree',

  // Editor launchers
  EDITOR_OPEN: 'editor:open',

  // Diff
  GITHUB_GET_PR_DIFF: 'github:get-pr-diff',
  GITHUB_SUBMIT_PR_REVIEW: 'github:submit-pr-review',
  GIT_GET_WORKTREE_DIFF: 'git:get-worktree-diff',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',

} as const;
