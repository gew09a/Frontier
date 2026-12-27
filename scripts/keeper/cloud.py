#!/usr/bin/env python3
"""cloud: runs tests and scripts of the tree one stands in on GitHub's machines (4 fast cores each, up to 20 at once) and brings back what comes out.

  cloud tests                       every test there is, in pieces (about 5 to 8 minutes)
  cloud tests <file> [<file> ...]   these test files, one machine each (many files: spread over 16)
  cloud e2e [<spec> ...]            browser specs of tests/e2e, one machine each
  cloud run '<name>::<command>' ... any commands, one machine each, from the root of the tree
Options (before the words above):
  --with <path>    a file or folder of ours outside the tree that the commands need; it lies at the same path there. Repeat.
  --bring <path>   a file or folder (wildcards allowed) the commands write; it lies at the same path here afterwards. Repeat.
  --minutes <n>    limit for one command (default 15)
There, /home/claude/frontier and /tmp/w/<any name of ours> are this tree, `heavy` runs at once, PostgreSQL and Chromium are where they are here.
What is not committed is taken along. Results: /tmp/w-logs/cloud/<id>/<n>/log.txt. Exit code 0 if all commands ended well.
"""
import fcntl, glob, json, os, re, shutil, subprocess, sys, tarfile, tempfile, time
HOME, CLOUD, REMOTE = '/home/claude/ci', '/tmp/w-logs/cloud', 'https://github.com/gew09a/Frontier'
def sh(*a, env=None, cwd=None, check=True, quiet=False):
    r = subprocess.run(a, cwd=cwd, env={**os.environ, **(env or {})}, capture_output=True, text=True)
    if check and r.returncode: sys.exit(f'{" ".join(a[:4])}: {r.stderr.strip()[-600:]}')
    return r.stdout.strip() if check else r
class Line:
    """The proxy lets two at a time through to GitHub; one of us at a time is enough."""
    def __enter__(self): self.f = open('/tmp/locks/github', 'w'); fcntl.flock(self.f, fcntl.LOCK_EX)
    def __exit__(self, *_): self.f.close()
def git(tree, *a, **k): return sh('git', '-C', tree, *a, **k)
def net(tree, *a, tries=5):
    for i in range(tries):
        with Line(): r = subprocess.run(['git', '-C', tree, *a], capture_output=True, text=True)
        if r.returncode == 0: return r.stdout
        time.sleep(4 * (i + 1))
    print(f'cloud: git {a[0]} did not work: {r.stderr.strip()[-300:]}', file=sys.stderr); return None
SLOW = ['packages/server/test/finds.test.ts', 'packages/server/test/realm.test.ts', 'packages/client/test/aldermark.test.ts', 'packages/server/test/settlementLayouts.test.ts', 'packages/client/test/edges.test.ts', 'packages/client/test/feel.test.ts',
        'packages/server/test/aldermark.test.ts', 'packages/server/test/hubDay.test.ts', 'packages/server/test/valeBalance.test.ts', 'tests/integration/restart-world.test.ts', 'tests/integration/landSense.test.ts', 'tests/integration/sameEverywhere.test.ts']
VT = 'npx vitest run --testTimeout 300000 --hookTimeout 200000 '
def main():
    a, opt = sys.argv[1:], {'with': [], 'bring': [], 'minutes': 15}
    while a and a[0].startswith('--'):
        k = a[0][2:]
        if k == 'help' or k not in opt: sys.exit(__doc__)
        if k == 'minutes': opt[k] = int(a[1])
        else: opt[k].append(os.path.abspath(a[1]))
        a = a[2:]
    if not a or a[0] not in ('tests', 'e2e', 'run'): sys.exit(__doc__)
    tree = sh('git', 'rev-parse', '--show-toplevel'); what, words = a[0], a[1:]; jobs = []
    if what == 'run':
        for w in words:
            n, _, c = w.partition('::'); jobs.append({'name': n, 'cmd': c} if c else {'name': re.sub(r'\W+', '-', w)[:40], 'cmd': w})
    elif what == 'e2e':
        specs = words or sorted(os.path.basename(p)[:-8] for p in glob.glob(f'{tree}/tests/e2e/*.spec.ts'))
        jobs = [{'name': s, 'cmd': f'npx playwright test {s}'} for s in specs]; opt['minutes'] = max(opt['minutes'], 25); opt['bring'].append('/home/claude/frontier/test-results')
    else:
        files = [os.path.relpath(f, tree) for f in sorted(sum((glob.glob(f'{tree}/{p}') for p in ('packages/*/test/**/*.test.ts', 'packages/*/test/*.test.ts', 'tests/integration/**/*.test.ts')), []))]; files = sorted(set(files))
        if words: files = [os.path.relpath(os.path.abspath(w), tree) if os.path.exists(w) else w for w in words]
        rest = [f for f in files if f not in SLOW]; slow = [f for f in files if f in SLOW]
        jobs = [{'name': os.path.basename(f)[:-8], 'cmd': VT + f} for f in slow]
        room = max(1, min(len(rest), 19 - len(jobs))) if rest else 0
        for i in range(room): part = rest[i::room]; jobs.append({'name': os.path.basename(part[0])[:-8] + (f'+{len(part) - 1}' if len(part) > 1 else ''), 'cmd': VT + ' '.join(part)})
    if not jobs: sys.exit('cloud: nothing to do')
    if len(jobs) > 40: sys.exit('cloud: at most 40 commands at once')
    me = os.path.basename(tree); id = f'{me}-{time.strftime("%d-%H%M%S")}-{os.getpid() % 1000}'; here = f'{CLOUD}/{id}'; os.makedirs(here)
    # A commit of its own on top of this tree, seen by nobody but GitHub.
    ci = tempfile.mkdtemp(); request = {'id': id, 'jobs': jobs, 'bring': [b for b in opt['bring']], 'minutes': opt['minutes'], 'trees': sorted({me, 'big', *(os.path.basename(p) for p in glob.glob('/tmp/w/*'))})}
    open(f'{ci}/request.json', 'w').write(json.dumps(request)); shutil.copy(f'{HOME}/job.sh', f'{ci}/job.sh')
    if opt['with']:
        with tarfile.open(f'{ci}/files.tar.gz', 'w:gz') as t:
            for w in opt['with']:
                for f in glob.glob(w): t.add(f, recursive=True)
        if os.path.getsize(f'{ci}/files.tar.gz') > 45e6: sys.exit('cloud: more than 45 MB to take along')
    yml = open(f'{HOME}/ci.yml').read().replace('@LIST@', ', '.join(str(i) for i in range(len(jobs)))).replace('@MINUTES@', str(opt['minutes'] + 8)); open(f'{ci}/ci.yml', 'w').write(yml)
    idx = {'GIT_INDEX_FILE': f'{ci}/index'}
    git(tree, 'read-tree', 'HEAD', env=idx); git(tree, 'add', '-A', env=idx)
    for f, to in [('request.json', '.ci/request.json'), ('job.sh', '.ci/job.sh'), ('files.tar.gz', '.ci/files.tar.gz'), ('ci.yml', '.github/workflows/ci.yml')]:
        if os.path.exists(f'{ci}/{f}'): git(tree, 'update-index', '--add', '--cacheinfo', f'100644,{git(tree, "hash-object", "-w", f"{ci}/{f}")},{to}', env=idx)
    who = {'GIT_AUTHOR_NAME': 'Claude', 'GIT_AUTHOR_EMAIL': 'noreply@anthropic.com', 'GIT_COMMITTER_NAME': 'Claude', 'GIT_COMMITTER_EMAIL': 'noreply@anthropic.com'}
    made = git(tree, 'write-tree', env=idx); shutil.rmtree(ci); t0 = time.time(); tip = f'refs/cloud/sent/{me}'
    # Every tree of ours has one branch there, which only goes forward: what was sent before is a parent of what is sent now.
    with open(f'/tmp/locks/github-{me}', 'w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX); old = sh('git', '-C', tree, 'rev-parse', '-q', '--verify', tip, check=False).stdout.strip()
        commit = git(tree, 'commit-tree', made, '-p', 'HEAD', *(['-p', old] if old else []), '-m', f'ci {id}', env=who)
        if net(tree, 'push', '-q', REMOTE, f'{commit}:refs/heads/ci/{me}') is None: sys.exit(2)
        git(tree, 'update-ref', tip, commit)
    print(f'cloud {id}: {len(jobs)} on their way, from {git(tree, "log", "-1", "--format=%h")}{" and what is not committed" if git(tree, "status", "--short") else ""}', flush=True)
    done, bad = {}, 0; limit = (opt['minutes'] + 45) * 60 * (1 + len(jobs) // 20)
    while len(done) < len(jobs) and time.time() - t0 < limit:
        time.sleep(12); seen = 'refs/cloud/results'
        with open('/tmp/locks/github-results', 'w') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX); there = (net(tree, 'ls-remote', REMOTE, 'refs/heads/ci-results') or '').split('\t')[0]
            if there and there != sh('git', '-C', tree, 'rev-parse', '-q', '--verify', seen, check=False).stdout.strip(): net(tree, 'fetch', '-q', '--no-tags', REMOTE, f'refs/heads/ci-results:{seen}')
        if not there: continue
        came = {int(m.group(2)): m.group(1) for l in git(tree, 'log', '--format=%H %s', '-400', seen, check=False).stdout.splitlines() if (m := re.match(rf'(\S+) {re.escape(id)} (\d+) ', l))}
        new = [n for n in came if n not in done]
        for n in new:
            d = f'{here}/{n}'; os.makedirs(d, exist_ok=True); subprocess.run(f'git -C "{tree}" archive {came[n]} | tar -x -C "{d}"', shell=True)
            try: r = json.load(open(f'{d}/result.json'))
            except Exception: r = {'name': jobs[n]['name'], 'code': 99, 'seconds': 0}
            done[n] = r; bad += r['code'] != 0; log = open(f'{d}/log.txt', errors='replace').read() if os.path.exists(f'{d}/log.txt') else ''
            if os.path.isdir(f'{d}/bring'): subprocess.run(['cp', '-r', f'{d}/bring/.', '/'])
            sums = [l.strip() for l in log.splitlines() if re.match(r'\s+(Tests )|\s+\d+ (passed|failed)', l)]; red = [l.strip()[:170] for l in log.splitlines() if re.match(r'\s+[×✘]', l)]
            print(f'{"ok  " if r["code"] == 0 else "RED "}{r["name"]}  {" ".join(sums[-3:])}  {r["seconds"]} s  {d}/log.txt', *(f'     {l}' for l in red[:12]), sep='\n', flush=True)
    for n in range(len(jobs)):
        if n not in done: print(f'LOST {jobs[n]["name"]}: no answer after {int((time.time() - t0) / 60)} minutes'); bad += 1
    print(f'cloud {id}: {len(done)} of {len(jobs)} back after {int((time.time() - t0) // 60)}:{int((time.time() - t0) % 60):02d}, {bad} red'); sys.exit(1 if bad else 0)
main()
