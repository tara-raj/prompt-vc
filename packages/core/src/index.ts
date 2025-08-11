import { createHash } from 'crypto';
import { promises as fs } from 'fs';
import { dirname, join, resolve } from 'path';
import { diffLines } from 'diff';

export type PromptObject = {
  id: string; // content hash id
  path: string; // working path relative to repo
  content: string;
  createdAt: string;
};

export type RepoPaths = {
  repoRoot: string;
  storeDir: string; // .promptvc/objects
  indexFile: string; // .promptvc/index.json
  historyFile: string; // .promptvc/history.json
  tagsFile: string; // .promptvc/tags.json
};

export async function resolveRepo(cwd: string = process.cwd()): Promise<RepoPaths> {
  const repoRoot = await findUpward(cwd, '.promptvc');
  if (!repoRoot) throw new Error('Not a prompt-vc repository (no .promptvc directory found)');
  const storeDir = join(repoRoot, '.promptvc', 'objects');
  const indexFile = join(repoRoot, '.promptvc', 'index.json');
  const historyFile = join(repoRoot, '.promptvc', 'history.json');
  const tagsFile = join(repoRoot, '.promptvc', 'tags.json');
  return { repoRoot, storeDir, indexFile, historyFile, tagsFile };
}

async function findUpward(startDir: string, folder: string): Promise<string | null> {
  let dir = resolve(startDir);
  while (true) {
    try {
      const target = join(dir, folder);
      const stat = await fs.stat(target);
      if (stat.isDirectory()) return dir;
    } catch {}
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export async function initRepo(cwd: string = process.cwd()): Promise<RepoPaths> {
  const repoRoot = resolve(cwd);
  const controlDir = join(repoRoot, '.promptvc');
  const storeDir = join(controlDir, 'objects');
  const indexFile = join(controlDir, 'index.json');
  const historyFile = join(controlDir, 'history.json');
  const tagsFile = join(controlDir, 'tags.json');
  await fs.mkdir(storeDir, { recursive: true });
  try {
    await fs.stat(indexFile);
  } catch {
    await fs.writeFile(indexFile, JSON.stringify({ prompts: [] }, null, 2), 'utf8');
  }
  try { await fs.stat(historyFile); } catch { await fs.writeFile(historyFile, JSON.stringify({ entries: [] }, null, 2), 'utf8'); }
  try { await fs.stat(tagsFile); } catch { await fs.writeFile(tagsFile, JSON.stringify({ tags: {} }, null, 2), 'utf8'); }
  return { repoRoot, storeDir, indexFile, historyFile, tagsFile };
}

export function contentHash(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

export async function loadIndex(paths: { indexFile: string }): Promise<{ prompts: PromptObject[] }> {
  try {
    const raw = await fs.readFile(paths.indexFile, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { prompts: [] };
  }
}

export async function saveIndex(paths: { indexFile: string }, index: { prompts: PromptObject[] }) {
  await fs.writeFile(paths.indexFile, JSON.stringify(index, null, 2), 'utf8');
}

export async function addPrompt(filePath: string, cwd: string = process.cwd()): Promise<PromptObject> {
  const { repoRoot, storeDir, indexFile, historyFile } = await resolveRepo(cwd);
  const abs = resolve(cwd, filePath);
  const rel = abs.startsWith(repoRoot) ? abs.slice(repoRoot.length + 1) : filePath;
  const content = await fs.readFile(abs, 'utf8');
  const id = contentHash(content);
  const objectPath = join(storeDir, id);
  try { await fs.stat(objectPath); } catch { await fs.writeFile(objectPath, content, 'utf8'); }
  const index = await loadIndex({ indexFile });
  const createdAt = new Date().toISOString();
  const entry: PromptObject = { id, path: rel, content, createdAt };
  index.prompts = index.prompts.filter((p: PromptObject) => p.path !== rel);
  index.prompts.push(entry);
  await saveIndex({ indexFile }, index);
  await appendHistory({ repoRoot, storeDir, indexFile, historyFile, tagsFile: join(repoRoot, '.promptvc', 'tags.json') }, { id, path: rel, createdAt });
  return entry;
}

export async function listPrompts(cwd: string = process.cwd()) {
  const paths = await resolveRepo(cwd);
  const index = await loadIndex(paths);
  return index.prompts.sort((a,b)=>a.path.localeCompare(b.path));
}

export async function showPrompt(identifier: string, cwd: string = process.cwd()) {
  const paths = await resolveRepo(cwd);
  const index = await loadIndex(paths);
  const byPath = index.prompts.find(p => p.path === identifier);
  const byId = index.prompts.find(p => p.id.startsWith(identifier));
  const entry = byPath || byId;
  if (!entry) throw new Error('Prompt not found');
  const content = await fs.readFile(join(paths.storeDir, entry.id), 'utf8');
  return { ...entry, content };
}

export async function diffPrompts(aIdOrPath: string, bIdOrPath: string, cwd: string = process.cwd()) {
  const a = await showPrompt(aIdOrPath, cwd);
  const b = await showPrompt(bIdOrPath, cwd);
  const parts = diffLines(a.content, b.content);
  return parts.map((p: { added?: boolean; removed?: boolean; value: string }) => ({ added: !!p.added, removed: !!p.removed, value: p.value }));
}

export async function checkoutPrompt(identifier: string, cwd: string = process.cwd()) {
  const paths = await resolveRepo(cwd);
  const entry = await showPrompt(identifier, cwd);
  const abs = join(paths.repoRoot, entry.path);
  await fs.mkdir(dirname(abs), { recursive: true });
  await fs.writeFile(abs, entry.content, 'utf8');
  return abs;
}

export async function abTestCreate(promptPathA: string, promptPathB: string, cwd: string = process.cwd()) {
  const paths = await resolveRepo(cwd);
  const a = await addPrompt(promptPathA, cwd);
  const b = await addPrompt(promptPathB, cwd);
  const abFile = join(paths.repoRoot, '.promptvc', 'abtests.json');
  let state: any = { tests: [] };
  try { state = JSON.parse(await fs.readFile(abFile, 'utf8')); } catch {}
  const testId = `${a.id.slice(0,8)}-${b.id.slice(0,8)}`;
  state.tests.push({ id: testId, a: a.id, b: b.id, createdAt: new Date().toISOString(), results: [] });
  await fs.writeFile(abFile, JSON.stringify(state, null, 2), 'utf8');
  return { id: testId, a: a.id, b: b.id };
}

export async function abTestRecord(testId: string, variant: 'a'|'b', outcome: number, cwd: string = process.cwd()) {
  const paths = await resolveRepo(cwd);
  const abFile = join(paths.repoRoot, '.promptvc', 'abtests.json');
  let state: any = { tests: [] };
  try { state = JSON.parse(await fs.readFile(abFile, 'utf8')); } catch {}
  const test = state.tests.find((t: any) => t.id === testId);
  if (!test) throw new Error('A/B test not found');
  test.results.push({ variant, outcome, at: new Date().toISOString() });
  await fs.writeFile(abFile, JSON.stringify(state, null, 2), 'utf8');
  return test;
}

// History and Tags
type HistoryEntry = { id: string; path: string; createdAt: string };

async function readJSON<T>(file: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(file, 'utf8')) as T; } catch { return fallback; }
}

export async function appendHistory(paths: RepoPaths, entry: HistoryEntry): Promise<void> {
  const state = await readJSON<{ entries: HistoryEntry[] }>(paths.historyFile, { entries: [] });
  state.entries.push(entry);
  await fs.writeFile(paths.historyFile, JSON.stringify(state, null, 2), 'utf8');
}

export async function getHistory(path?: string, cwd: string = process.cwd()): Promise<HistoryEntry[]> {
  const paths = await resolveRepo(cwd);
  const state = await readJSON<{ entries: HistoryEntry[] }>(paths.historyFile, { entries: [] });
  const list = path ? state.entries.filter(e => e.path === path) : state.entries;
  // newest first
  return list.sort((a,b)=> b.createdAt.localeCompare(a.createdAt));
}

export async function tagPrompt(tag: string, idOrPath: string, cwd: string = process.cwd()): Promise<{ tag: string; id: string }>{
  const paths = await resolveRepo(cwd);
  const entry = await showPrompt(idOrPath, cwd);
  const state = await readJSON<{ tags: Record<string,string> }>(paths.tagsFile, { tags: {} });
  state.tags[tag] = entry.id;
  await fs.writeFile(paths.tagsFile, JSON.stringify(state, null, 2), 'utf8');
  return { tag, id: entry.id };
}

export async function listTags(cwd: string = process.cwd()): Promise<Record<string,string>> {
  const paths = await resolveRepo(cwd);
  const state = await readJSON<{ tags: Record<string,string> }>(paths.tagsFile, { tags: {} });
  return state.tags;
}

async function resolveIdOrTag(idOrPathOrTag: string, cwd: string): Promise<string> {
  const paths = await resolveRepo(cwd);
  // Try tag
  const tags = await listTags(cwd);
  if (tags[idOrPathOrTag]) return tags[idOrPathOrTag];
  // Try showPrompt which resolves by path or id prefix
  const e = await showPrompt(idOrPathOrTag, cwd);
  return e.id;
}

export async function revertPrompt(path: string, target: string, cwd: string = process.cwd()): Promise<PromptObject> {
  const id = await resolveIdOrTag(target, cwd);
  const { repoRoot, storeDir, indexFile, historyFile } = await resolveRepo(cwd);
  const abs = join(repoRoot, path);
  const content = await fs.readFile(join(storeDir, id), 'utf8');
  await fs.mkdir(dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, 'utf8');
  // update index current pointer
  const index = await loadIndex({ indexFile });
  const createdAt = new Date().toISOString();
  const entry: PromptObject = { id, path, content, createdAt };
  index.prompts = index.prompts.filter((p: PromptObject) => p.path !== path);
  index.prompts.push(entry);
  await saveIndex({ indexFile }, index);
  // append history
  await appendHistory({ repoRoot, storeDir, indexFile, historyFile, tagsFile: join(repoRoot, '.promptvc', 'tags.json') }, { id, path, createdAt });
  return entry;
}
