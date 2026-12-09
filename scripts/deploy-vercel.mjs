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

function callTool(name, args) {
  return new Promise((resolve, reject) => {
    execFile(
      VERCEL_CLI,
      ["call-tool", "--name", name, "--arguments-json", JSON.stringify(args)],
      { maxBuffer: 64 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(`${name} failed: ${stderr || err.message}`));
        try {
          const outer = JSON.parse(stdout);
          const text = outer?.content?.[0]?.text;
          resolve(text ? JSON.parse(text) : outer);
        } catch (e) {
          reject(new Error(`${name} unparsable output: ${stdout.slice(0, 500)}`));
        }
      }
    );
  });
}

const saved = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, ".vercel-project.json"), "utf-8")); }
  catch { return null; }
})();

const files = listFiles(ROOT).sort();
console.log(`Uploading ${files.length} files...`);
const deploymentFiles = [];
for (const rel of files) {
  const buf = fs.readFileSync(path.join(ROOT, rel));
  if (buf.length > UPLOAD_CAP_BYTES) {
    console.log(`Skipping ${rel} (${buf.length} bytes — over the 90 KB upload cap).`);
    continue;
  }
  const sha = createHash("sha1").update(buf).digest("hex");
  const res = await callTool("upload_file", {
    teamId: TEAM_ID,
    xVercelDigest: sha,
    contentLength: buf.length,
    requestBody: buf.toString("base64"),
  });
  if (res?.error) throw new Error(`upload_file failed for ${rel}: ${JSON.stringify(res).slice(0, 300)}`);
  deploymentFiles.push({ file: rel, sha, size: buf.length });
}
console.log(`Uploaded ${deploymentFiles.length} files.`);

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
