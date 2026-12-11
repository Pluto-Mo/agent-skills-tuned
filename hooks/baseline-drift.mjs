import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const baselineRef = 'refs/remotes/origin/main';
const deadline = performance.now() + 4800;
const gitEnv = {
  ...process.env,
  LC_ALL: 'C',
  GIT_NO_LAZY_FETCH: '1',
  GIT_OPTIONAL_LOCKS: '0',
  GIT_TERMINAL_PROMPT: '0',
  SSH_ASKPASS_REQUIRE: 'never',
};

// The payload selects the checkout. Inherited Git paths could also redirect
// writes from the temporary repository into the original one.
for (const key of [
  'GIT_DIR', 'GIT_COMMON_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_SHALLOW_FILE',
]) {
  delete gitEnv[key];
}

function readGit(cwd, args, isAbsent = () => false) {
  const result = spawnSync('git', args, {
    cwd,
    env: gitEnv,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: Math.max(1, Math.floor(deadline - performance.now())),
    killSignal: 'SIGKILL',
  });
  if (result.error) throw result.error;
  if (result.status === 0) return result.stdout.replace(/\r?\n$/, '');
  if (isAbsent(result.status, result.stderr)) return null;
  throw new Error(`git ${args.join(' ')} 失败（${result.status ?? result.signal}）`);
}

function fetchOriginMain(cwd, gitDir, origin, cachedBaseline) {
  const grouped = process.platform !== 'win32';
  return new Promise((resolve, reject) => {
    const child = spawn('git', [
      `--git-dir=${gitDir}`, '-c', `remote.origin.url=${origin}`,
      '-c', 'credential.interactive=never', 'fetch', 'origin', 'main', '--quiet',
      '--no-tags', '--no-auto-maintenance', '--no-recurse-submodules',
      `--negotiation-tip=${cachedBaseline}`,
    ], { cwd, env: gitEnv, detached: grouped, stdio: 'ignore' });

    const timer = setTimeout(() => {
      try {
        // Stop SSH and credential helpers along with Git on POSIX.
        if (grouped) process.kill(-child.pid, 'SIGKILL');
        else child.kill('SIGKILL');
      } catch (error) {
        if (error.code !== 'ESRCH') {
          child.unref();
          return reject(error);
        }
      }
      reject(new Error('git fetch origin main 超时'));
    }, Math.min(3900, Math.max(1, deadline - performance.now() - 500)));

    child.once('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once('exit', (status, signal) => {
      clearTimeout(timer);
      if (status === 0) resolve();
      else reject(new Error(`git fetch origin main 失败（${status ?? signal}）`));
    });
  });
}

function reminder({ branch, behind, ahead, agentsChanged, baselineHasAgents, baselineRefChanged, fetchFailed }) {
  const refresh = fetchFailed ? '（未能刷新远端，使用本地记录）' : '';
  const status = `当前检出（${branch}）落后 origin/main ${behind} 个提交，领先 ${ahead} 个提交${refresh}。`;
  if (!agentsChanged) {
    const worktree = baselineRefChanged ? '刷新本地 origin/main 后从它开工作树。' : '从 origin/main 开工作树。';
    return status + worktree;
  }
  if (!baselineHasAgents) return status + 'AGENTS.md 与基线不同，基线上没有此文件。';

  const refreshRef = baselineRefChanged ? '请先刷新本地 origin/main，再' : '请';
  return status + `AGENTS.md 与基线不同，${refreshRef}用 \`git show origin/main:AGENTS.md\` 查看基线版本。`;
}

async function check(cwd) {
  const root = readGit(cwd, ['rev-parse', '--show-toplevel'], (status, stderr) =>
    status === 128 && /^fatal: (not a git repository|this operation must be run in a work tree)/.test(stderr));
  if (!root) return null;

  const origin = readGit(root, ['remote', 'get-url', 'origin'], (status) => status === 2);
  if (!origin) return null;
  const cachedBaseline = readGit(root, ['rev-parse', '--verify', '--quiet', `${baselineRef}^{commit}`],
    (status) => status === 1);
  if (!cachedBaseline) return null;

  const head = readGit(root, ['rev-parse', '--verify', 'HEAD^{commit}']);
  const gitDir = mkdtempSync(join(tmpdir(), 'baseline-drift-'));
  try {
    let baseline = cachedBaseline;
    let view = root;
    let fetchFailed = false;
    try {
      const [objects, shallow, format] = readGit(root, [
        'rev-parse', '--path-format=absolute', '--git-path', 'objects', '--git-path', 'shallow', '--show-object-format',
      ]).split('\n');
      readGit(gitDir, ['init', '--quiet', '--bare', '--template=', `--object-format=${format}`]);
      writeFileSync(join(gitDir, 'objects', 'info', 'alternates'), `${objects}\n`);
      if (statSync(shallow, { throwIfNoEntry: false })) copyFileSync(shallow, join(gitDir, 'shallow'));

      await fetchOriginMain(root, gitDir, origin, cachedBaseline);
      baseline = readGit(gitDir, ['rev-parse', '--verify', 'FETCH_HEAD^{commit}']);
      view = gitDir;
    } catch (error) {
      fetchFailed = true;
      logError(error);
    }

    const [ahead, behind] = readGit(view, ['rev-list', '--left-right', '--count', `${head}...${baseline}`])
      .split(/\s+/).map(Number);
    const agentsFile = 'AGENTS.md';
    let baselineBlob;
    let agentsChanged = false;
    if (statSync(join(root, agentsFile), { throwIfNoEntry: false })?.isFile()) {
      const entry = readGit(view, ['ls-tree', baseline, '--', agentsFile]);
      baselineBlob = /^\d+ blob ([0-9a-f]+)\t/.exec(entry)?.[1];
      agentsChanged = readGit(root, ['hash-object', '--no-filters', '--', agentsFile]) !== baselineBlob;
    }
    if (behind === 0 && !agentsChanged) return null;

    const branch = readGit(root, ['symbolic-ref', '--quiet', '--short', 'HEAD'], (status) => status === 1);
    return reminder({
      branch: branch ? `分支 ${branch}` : '游离 HEAD',
      behind, ahead, agentsChanged, baselineHasAgents: Boolean(baselineBlob),
      baselineRefChanged: baseline !== cachedBaseline, fetchFailed,
    });
  } finally {
    rmSync(gitDir, { recursive: true, force: true });
  }
}

function logError(error) {
  console.error(`baseline-drift: ${error.message.replace(/[\r\n]+/g, ' ')}`);
}

try {
  let input;
  try {
    input = JSON.parse(readFileSync(0, 'utf8'));
  } catch {
    throw new Error('无法读取 SessionStart JSON');
  }
  if (typeof input?.cwd !== 'string' || !input.cwd) throw new Error('SessionStart JSON 缺少 cwd');

  const additionalContext = await check(input.cwd);
  if (additionalContext) {
    const output = { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } };
    writeSync(1, `${JSON.stringify(output)}\n`);
  }
} catch (error) {
  logError(error);
}
