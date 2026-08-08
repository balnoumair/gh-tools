import { promisify } from 'node:util';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const accessMock = vi.fn();
const spawnMock = vi.fn(() => ({ unref: vi.fn() }));
const execFileAsyncMock = vi.fn();
const execFileMock = vi.fn() as any;
execFileMock[promisify.custom] = (...args: unknown[]) => execFileAsyncMock(...args);

vi.mock('node:fs/promises', () => ({
  access: accessMock,
  default: {
    access: accessMock,
  },
}));

vi.mock('node:child_process', () => ({
  spawn: spawnMock,
  execFile: execFileMock,
  default: {
    spawn: spawnMock,
    execFile: execFileMock,
  },
}));

describe('editor-launcher', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    accessMock.mockResolvedValue(undefined);
    execFileAsyncMock.mockResolvedValue({ stdout: '/usr/local/bin/cursor\n' });
  });

  it('spawns an installed CLI target detached', async () => {
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('cursor', '/repo');

    expect(result).toEqual({ success: true, message: 'Opened in cursor' });
    expect(execFileAsyncMock).toHaveBeenCalledWith('which', ['cursor'], expect.any(Object));
    expect(spawnMock).toHaveBeenCalledWith('cursor', ['/repo'], expect.objectContaining({
      detached: true,
      stdio: 'ignore',
    }));
  });

  it('launches Codex Desktop with the app subcommand', async () => {
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('codex', '/repo');

    expect(result).toEqual({ success: true, message: 'Opened in Codex' });
    expect(spawnMock).toHaveBeenCalledWith('codex', ['app', '/repo'], expect.objectContaining({
      detached: true,
      stdio: 'ignore',
    }));
  });

  it('launches Claude Desktop with its folder URL', async () => {
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('claude', '/repo with spaces');

    expect(result).toEqual({ success: true, message: 'Opened in Claude Code' });
    expect(execFileAsyncMock).toHaveBeenNthCalledWith(1, 'which', ['open'], expect.any(Object));
    expect(execFileAsyncMock).toHaveBeenNthCalledWith(
      2,
      'open',
      ['claude://code/new?folder=%2Frepo%20with%20spaces'],
      expect.any(Object),
    );
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it('returns a clear error when Claude Desktop cannot handle the URL', async () => {
    execFileAsyncMock
      .mockResolvedValueOnce({ stdout: '/usr/bin/open\n' })
      .mockRejectedValueOnce(new Error('no handler'));
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('claude', '/repo');

    expect(result).toEqual({
      success: false,
      message: 'Claude.app is not installed or not registered with macOS',
    });
  });

  it('returns a clear error when the binary is missing', async () => {
    execFileAsyncMock.mockRejectedValueOnce(new Error('missing'));
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('zed', '/repo');

    expect(result.success).toBe(false);
    expect(result.message).toContain('zed');
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it('returns a clear error when the path does not exist', async () => {
    accessMock.mockRejectedValueOnce(new Error('missing path'));
    const { openInEditor } = await import('../../src/main/services/editor-launcher');

    const result = await openInEditor('cursor', '/missing');

    expect(result.success).toBe(false);
    expect(result.message).toContain('/missing');
    expect(spawnMock).not.toHaveBeenCalled();
  });
});
