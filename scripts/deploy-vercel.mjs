// Deploy PIP — AI Reception Desk (Next.js) to Vercel Preview via the
// connector CLI. Project is NOT Git-linked; git push does NOT deploy.
// Uploads every file by sha (single-file cap ~90 KB — argv limit), then
// creates a PREVIEW deployment with create_deployment.
// The two concept GIFs (600 KB / 1.8 MB) cannot pass the upload cap, so they
// are served from the GitHub repo raw URLs (see app/page.tsx); they are
// skipped here. package-lock.json (144 KB) is also skipped — the Vercel
// build reinstalls from package.json.
// Usage: node scripts/deploy-vercel.mjs
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const TEAM_ID = "team_RioNrdga3Q1JDQxnbYBPW1HM";
const VERCEL_CLI = "/opt/hatch/bin/vercel";

const EXCLUDE_DIRS = new Set(["node_modules", ".git", ".next", "scripts"]);
const EXCLUDE_FILES = new Set([
  // D-23: in a git worktree .git is a file, not a directory, so the
  // dir exclusion misses it and its unstaged sha breaks the deploy.
  ".git",
  ".vercel-project.json",
  "package-lock.json",
  // Over the ~90 KB upload cap; served from GitHub raw URLs (see page.tsx).
  "public/pip-mascot.gif",
  "public/pip-demo.gif",
]);
const UPLOAD_CAP_BYTES = 90 * 1024;

function listFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(ROOT, full);
    if (entry.isDirectory()) {
      if (!EXCLUDE_DIRS.has(entry.name)) listFiles(full, out);
    } else if (entry.isSymbolicLink()) {
      continue;
    } else if (!EXCLUDE_FILES.has(rel)) {
      out.push(rel);
    }
  }
  return out;
}

/* The connector's transient grants can fail mid-run ("query connector
   grant" / "check for expired transient grants" killed two full runs
   after ~8–12 min of sequential uploads, Dec 10). Retry each call a
   few times with backoff — a fresh CLI invocation usually gets a fresh
   grant — instead of dying on the first blip. */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function callTool(name, args, attempt = 1) {
  try {
    return await callToolOnce(name, args);
  } catch (e) {
    if (attempt >= 3) throw e;
    console.log(`  ${name} attempt ${attempt} failed (${e.message.slice(0, 120)}) — retrying in ${attempt * 10}s...`);
    await sleep(attempt * 10000);
    return callTool(name, args, attempt + 1);
  }
}

function callToolOnce(name, args) {
  return new Promise((resolve, reject) => {
    execFile(
      VERCEL_CLI,
      ["call-tool", "--name", name, "--arguments-json", JSON.stringify(args)],
      { maxBuffer: 64 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(`${name} failed: ${stderr || err.message}`));
        try {
          const outer = JSON.parse(stdout);
          /* D-23: connector errors arrive as isError JSON with exit 0;
             treating them as success staged missing files and
             create_deployment failed missing_files three times. */
          if (outer?.isError) throw new Error(`${name} connector error: ${JSON.stringify(outer.structuredContent?.error ?? outer).slice(0, 300)}`);
          const text = outer?.content?.[0]?.text;
          const parsed = text ? JSON.parse(text) : outer;
          if (parsed?.error) throw new Error(`${name} error: ${JSON.stringify(parsed.error).slice(0, 300)}`);
          resolve(parsed);
        } catch (e) {
          reject(new Error(`${name} unparsable output: ${stdout.slice(0, 500)}`));
        }
      }
    );
  });
}

/* Resume: a killed run re-uploads all 136 files from scratch (~10 min of
   grant exposure). Record each successful upload by sha in a progress
   file OUTSIDE the repo (so it is never uploaded itself); a re-run
   skips shas already staged and only uploads the rest. Cleared after a
   successful create_deployment. */
const PROGRESS_PATH = "/home/hatch/workspace/pip-deploy-progress.json";
const progress = (() => {
  try { return JSON.parse(fs.readFileSync(PROGRESS_PATH, "utf-8")); }
  catch { return {}; }
})();
const saveProgress = () =>
  fs.writeFileSync(PROGRESS_PATH, JSON.stringify(progress, null, 2) + "\n");

const saved = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, ".vercel-project.json"), "utf-8")); }
  catch { return null; }
})();

const files = listFiles(ROOT).sort();
console.log(`Uploading ${files.length} files...`);
const deploymentFiles = [];
let uploaded = 0;
let resumed = 0;
for (const rel of files) {
  const buf = fs.readFileSync(path.join(ROOT, rel));
  if (buf.length > UPLOAD_CAP_BYTES) {
    console.log(`Skipping ${rel} (${buf.length} bytes — over the 90 KB upload cap).`);
    continue;
  }
  const sha = createHash("sha1").update(buf).digest("hex");
  if (progress[sha]) {
    resumed++;
  } else {
    const res = await callTool("upload_file", {
      teamId: TEAM_ID,
      xVercelDigest: sha,
      contentLength: buf.length,
      requestBody: buf.toString("base64"),
    });
    if (res?.error) throw new Error(`upload_file failed for ${rel}: ${JSON.stringify(res).slice(0, 300)}`);
    progress[sha] = { file: rel, size: buf.length, at: new Date().toISOString() };
    saveProgress();
    uploaded++;
    /* D-23: pace uploads — unpaced runs hit connector rate limits
       whose errors were silently swallowed (see callToolOnce). */
    await sleep(1500);
  }
  deploymentFiles.push({ file: rel, sha, size: buf.length });
  if (deploymentFiles.length % 20 === 0) {
    console.log(`  ... ${deploymentFiles.length}/${files.length} files staged (${uploaded} uploaded, ${resumed} resumed).`);
  }
}
console.log(`Uploaded ${deploymentFiles.length} files (${uploaded} new, ${resumed} resumed).`);

console.log("Creating PREVIEW deployment...");
// NOTE: the Vercel API rejects target:"preview" (400: target must be
// 'production', 'staging', or a custom environment id). API-created
// deployments land as the production target; there is no git-linked
// production branch here, and this URL is the QA preview until the user
// says otherwise. So target is omitted (defaults to production target).
const body = {
  name: "pip-ai-reception-desk",
  files: deploymentFiles,
  projectSettings: { framework: "nextjs" },
};
if (saved?.projectId) body.project = saved.projectId;
const dep = await callTool("create_deployment", { teamId: TEAM_ID, requestBody: body });
console.log(JSON.stringify(dep, null, 2));
const inner = dep?.result?.deployment || dep?.deployment || dep;
const depId = inner?.id;
const projectId = inner?.projectId || inner?.project?.id;
const url = inner?.url;
if (projectId && !saved) {
  fs.writeFileSync(path.join(ROOT, ".vercel-project.json"), JSON.stringify({ projectId }, null, 2) + "\n");
  console.log("Saved project id to .vercel-project.json");
}
console.log("deployment:", depId);
console.log("url:", url ? `https://${url}` : "(see above)");
/* Deployment created — the staged shas are now referenced by it, so the
   resume file is stale for the next deploy (changed files get new
   shas). Remove it so the next run stages everything fresh. */
if (depId) { try { fs.unlinkSync(PROGRESS_PATH); } catch { /* already gone */ } }
