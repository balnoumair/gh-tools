import { describe, expect, it } from 'vitest';
import type { PullRequest } from '@shared/types';
import {
  filterNotifierPRs,
  filterPRs,
  getPRsByRepo,
} from '../src/renderer/components/tray/pr-visibility';

const makePR = (
  id: number,
  mentionType: PullRequest['mentionType'],
  repoFullName = 'org/repo',
): PullRequest => ({
  id,
  number: id,
  title: `PR ${id}`,
  url: `https://github.com/${repoFullName}/pull/${id}`,
  repoFullName,
  headRefName: 'feature-branch',
  author: { login: 'octocat', avatarUrl: 'https://example.com/avatar.png' },
  ciStatus: 'unknown',
  updatedAt: new Date().toISOString(),
  mentionType,
});

describe('filterNotifierPRs', () => {
  it('drops PRs from hidden repos, honoring legacy short-name entries', () => {
    const prs = [
      makePR(1, 'review_requested', 'org/alpha'),
      makePR(2, 'authored', 'org/beta'),
      makePR(3, 'mentioned', 'org/gamma'),
    ];

    const visible = filterNotifierPRs(prs, {
      hiddenRepos: { 'org/alpha': true, gamma: true },
    });

    expect(visible.map((pr) => pr.id)).toEqual([2]);
  });
});

describe('filterPRs', () => {
  const prs = [
    makePR(1, 'mentioned'),
    makePR(2, 'review_requested'),
    makePR(3, 'assigned'),
    makePR(4, 'authored'),
  ];

  it('keeps every PR on the all tab', () => {
    expect(filterPRs(prs, 'all').map((pr) => pr.id)).toEqual([1, 2, 3, 4]);
  });

  it('keeps only review requests on the review tab', () => {
    expect(filterPRs(prs, 'review').map((pr) => pr.id)).toEqual([2]);
  });

  it('keeps only authored PRs on the yours tab', () => {
    expect(filterPRs(prs, 'yours').map((pr) => pr.id)).toEqual([4]);
  });
});

describe('getPRsByRepo', () => {
  it('groups by repo short name preserving first-seen order', () => {
    const prs = [
      makePR(1, 'review_requested', 'org/alpha'),
      makePR(2, 'authored', 'org/beta'),
      makePR(3, 'authored', 'org/alpha'),
    ];

    const groups = getPRsByRepo(prs);

    expect(groups.map((g) => g.repo)).toEqual(['alpha', 'beta']);
    expect(groups[0].prs.map((pr) => pr.id)).toEqual([1, 3]);
    expect(groups[1].prs.map((pr) => pr.id)).toEqual([2]);
  });
});
