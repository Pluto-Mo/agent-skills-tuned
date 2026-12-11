import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const hook = fileURLToPath(new URL('./baseline-drift.mjs', import.meta.url));
const baseline = 'refs/remotes/origin/main';

function tempDir(t) {
  const dir = mkdtempSync(join(tmpdir(), 'test baseline drift-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function fixture(t) {
  const dir = tempDir(t);
  const env = { ...process.env, GIT_CONFIG_GLOBAL: join(dir, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, env, encoding: 'utf8', stdio: 'pipe' }).trim();
  const origin = join(dir, 'origin.git');
  const upstream = join(dir, 'upstream');
  const checkout = join(dir, 'checkout');

  git(dir, 'init', '--quiet', '--bare', '--initial-branch=main', origin);
  git(dir, 'init', '--quiet', '--initial-branch=main', upstream);
  git(upstream, 'remote', 'add', 'origin', origin);
  writeFileSync(join(upstream, 'AGENTS.md'), 'Initial instructions\n');

  function pushCommit(message) {
    git(upstream, 'add', '--all');
    git(upstream, '-c', 'user.name=Hook Test', '-c', 'user.email=hook@example.test',
      'commit', '--quiet', '--allow-empty', '-m', message);
    git(upstream, 'push', '--quiet', 'origin', 'main');
    return git(upstream, 'rev-parse', 'HEAD');
  }

  const initialCommit = pushCommit('initial');
  git(dir, 'clone', '--quiet', origin, checkout);
  git(checkout, 'remote', 'set-url', 'origin', '../origin.git');
  return { dir, env, git, upstream, checkout, initialCommit, pushCommit };
}

function runHook(cwd, env = process.env, input = JSON.stringify({ cwd })) {
  const result = spawnSync(process.execPath, [hook], {
    cwd: tmpdir(), env, input, encoding: 'utf8', timeout: 5000, killSignal: 'SIGKILL',
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  return result;
}

function context({ stdout }) {
  const output = JSON.parse(stdout);
  assert.deepEqual(Object.keys(output), ['hookSpecificOutput']);
  assert.equal(output.hookSpecificOutput.hookEventName, 'SessionStart');
  return output.hookSpecificOutput.additionalContext;
}

test('远端有新提交时按刷新后的基线提醒，重复运行保留原仓库', (t) => {
  const { env, git, upstream, checkout, initialCommit, pushCommit } = fixture(t);
  writeFileSync(join(upstream, 'AGENTS.md'), 'Updated instructions\n');
  const newCommit = pushCommit('update instructions');

  const first = runHook(checkout, env);
  const second = runHook(checkout, env);
  assert.equal(first.stderr + second.stderr, '');
  assert.equal(first.stdout, second.stdout);
  assert.match(context(first), /分支 main.*落后 origin\/main 1 个提交.*领先 0 个提交/);
  assert.match(context(first), /AGENTS\.md 与基线不同.*先刷新本地 origin\/main/);
  assert.equal(git(checkout, 'rev-parse', 'HEAD'), initialCommit);
  assert.equal(git(checkout, 'rev-parse', baseline), initialCommit);
  assert.equal(git(checkout, 'status', '--porcelain'), '');
  const gitDir = git(checkout, 'rev-parse', '--absolute-git-dir');
  assert.equal(existsSync(join(gitDir, 'FETCH_HEAD')), false);
  assert.throws(() => git(checkout, 'cat-file', '-e', newCommit));
});

test('与远端基线同步时静默', (t) => {
  const { env, checkout } = fixture(t);
  const { stdout, stderr } = runHook(checkout, env);
  assert.equal(stdout + stderr, '');
});

test('从子目录启动时检查工作区根的未提交 AGENTS.md', (t) => {
  const { env, checkout } = fixture(t);
  const subdir = join(checkout, 'nested');
  mkdirSync(subdir);
  writeFileSync(join(checkout, 'AGENTS.md'), 'Local instructions\n');

  const result = runHook(subdir, env);
  assert.equal(result.stderr, '');
  assert.match(context(result), /落后 origin\/main 0 个提交.*AGENTS\.md 与基线不同/);
  assert.match(context(result), /git show origin\/main:AGENTS\.md/);
});

test('独有提交按领先和落后的方向计数', (t) => {
  const { env, git, checkout, pushCommit } = fixture(t);
  git(checkout, '-c', 'user.name=Hook Test', '-c', 'user.email=hook@example.test',
    'commit', '--quiet', '--allow-empty', '-m', 'local change');
  const aheadOnly = runHook(checkout, env);
  assert.equal(aheadOnly.stdout + aheadOnly.stderr, '');

  pushCommit('upstream change');
  assert.match(context(runHook(checkout, env)), /落后 origin\/main 1 个提交.*领先 1 个提交/);
});

test('非 Git 目录静默', (t) => {
  const { stdout, stderr } = runHook(tempDir(t));
  assert.equal(stdout + stderr, '');
});

test('缺少本地基线或 origin 时静默', (t) => {
  const { env, git, checkout, initialCommit } = fixture(t);
  git(checkout, 'update-ref', '-d', baseline);
  const noBaseline = runHook(checkout, env);
  assert.equal(noBaseline.stdout + noBaseline.stderr, '');

  git(checkout, 'remote', 'remove', 'origin');
  git(checkout, 'update-ref', baseline, initialCommit);
  const noOrigin = runHook(checkout, env);
  assert.equal(noOrigin.stdout + noOrigin.stderr, '');
});

function cachedDrift(t) {
  const repo = fixture(t);
  repo.pushCommit('known upstream change');
  repo.git(repo.checkout, 'fetch', '--quiet', 'origin', 'main');
  return repo;
}

test('fetch 失败时使用本地引用并说明刷新失败', (t) => {
  const { dir, env, git, checkout } = cachedDrift(t);
  git(checkout, 'remote', 'set-url', 'origin', join(dir, 'unavailable.git'));

  const result = runHook(checkout, env);
  assert.match(context(result), /落后 origin\/main 1 个提交.*未能刷新远端/);
  assert.match(result.stderr, /^baseline-drift: [^\n]+\n$/);
});

test('远端阻塞时限时返回本地基线', { skip: process.platform === 'win32' }, (t) => {
  const { env, git, checkout } = cachedDrift(t);
  git(checkout, 'remote', 'set-url', 'origin', 'ssh://example.test/repo');

  const result = runHook(checkout, { ...env, GIT_SSH_COMMAND: 'sh -c "exec sleep 20"', GIT_SSH_VARIANT: 'ssh' });
  assert.match(context(result), /落后 origin\/main 1 个提交.*未能刷新远端/);
  assert.match(result.stderr, /git fetch origin main 超时/);
});

test('无效输入只输出一行诊断并退出 0', () => {
  const { stdout, stderr } = runHook(undefined, process.env, '{');
  assert.equal(stdout, '');
  assert.match(stderr, /^baseline-drift: [^\n]+\n$/);
});
