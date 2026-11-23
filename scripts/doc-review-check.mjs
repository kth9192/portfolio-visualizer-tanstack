#!/usr/bin/env node
// 완료 게이트. 내용 검토는 스킬이 맡고, 이 도구는 현재 파일과 검증 기록의 일치를 확인한다.
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] ?? "--snapshot";
const local = path.join(ROOT, ".doc-review");
const reportFile = path.join(local, "review.json");
const receiptFile = path.join(local, "receipt.json");
const touchFile = path.join(local, "touched.json");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const split = (value) => value.split("\0").filter(Boolean);
const relevant = (file) => !file.startsWith(".doc-review/") &&
  (/\.(md|mdx|[cm]?[jt]sx?|css|json|ya?ml|toml|prisma)$/.test(file) || file === ".gitignore");
const extras = [".agents/skills/doc-review/SKILL.md", ".codex/hooks.json", ".claude/settings.json"];

function git(args) {
  return execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 32 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
}

function snapshot(initialize = false) {
  const head = git(["rev-parse", "HEAD"]).trim();
  const baseFile = path.join(local, "baseline.json");
  mkdirSync(local, { recursive: true });
  if (!existsSync(baseFile)) {
    if (!initialize) throw new Error("초기 기준이 없습니다. 새 작업본에서는 편집·커밋 전에 --start로 기준을 기록하세요.");
    writeFileSync(baseFile, JSON.stringify({ head }));
  }
  const base = JSON.parse(readFileSync(existsSync(receiptFile) ? receiptFile : baseFile, "utf8")).head;
  if (!base) throw new Error("검증 기준 커밋이 없습니다.");
  // staged·unstaged·미추적을 합친다. 개명은 양쪽 경로, 삭제는 부재로 기록한다.
  const changed = [...new Set([
    ...split(git(["diff", "--name-only", "--no-renames", "-z", base, "--"])),
    ...split(git(["diff", "--cached", "--name-only", "--no-renames", "-z", "--"])),
    ...split(git(["ls-files", "--others", "--exclude-standard", "-z"])),
  ])].filter(relevant).sort();
  const files = [...new Set([
    ...split(git(["ls-files", "--cached", "--others", "--exclude-standard", "-z"])).filter(relevant),
    ...extras,
  ])].sort();
  const tree = files.map((file) => [file, existsSync(path.join(ROOT, file))
    ? hash(readFileSync(path.join(ROOT, file))) : null]);
  // 다른 참조 파일이 바뀌어도 이전 검증을 무효화한다.
  const index = git(["ls-files", "--stage", "-z"]);
  return { fingerprint: hash(JSON.stringify([head, index, tree])), head, changed };
}

function checkReport(state) {
  const raw = readFileSync(reportFile);
  const report = JSON.parse(raw);
  if (report.fingerprint !== state.fingerprint) throw new Error("검토 이후 파일이 바뀌었습니다. --snapshot부터 다시 검토하세요.");
  checkFields(report, state);
  return hash(raw);
}

// 검토 근거와 files 목록을 본다. 목록이 어긋나면 무엇을 고칠지 함께 알려 snapshot 재호출을 줄인다.
function checkFields(report, state) {
  for (const field of ["scope", "evidence", "authorization", "duplication", "limitations"]) {
    if (typeof report[field] !== "string" || !report[field].trim()) throw new Error(`검토 기록의 ${field} 근거가 필요합니다.`);
  }
  if (!Array.isArray(report.files)) throw new Error(`검토 기록의 files 배열이 필요합니다. 현재 변경: ${JSON.stringify(state.changed)}`);
  const files = new Set(report.files);
  const missing = state.changed.filter((file) => !files.has(file));
  const extra = [...files].filter((file) => !state.changed.includes(file));
  if (missing.length || extra.length) {
    throw new Error(`검토한 files가 현재 변경 파일 목록과 다릅니다. 빠짐: ${JSON.stringify(missing)} 남음: ${JSON.stringify(extra)}`);
  }
}

// 현재 내용이 이미 검증된 상태인지만 본다. 없거나 어긋나면 false, 판단은 호출부가 한다.
function verified(state) {
  if (!existsSync(receiptFile) || !existsSync(reportFile)) return false;
  const receipt = JSON.parse(readFileSync(receiptFile, "utf8"));
  return receipt.fingerprint === state.fingerprint && receipt.reportHash === hash(readFileSync(reportFile));
}

// 편집 훅 봉투에서 경로를 뽑는다. 하네스가 주는 모양이라 **포팅해도 그대로 쓴다**.
function envelopePaths(hook) {
  const raw = [];
  const single = hook?.tool_input?.file_path;
  if (typeof single === "string" && single) raw.push(single);

  const command = hook?.tool_input?.command;
  if (typeof command === "string") {
    const ENVELOPE = /^\*\*\* (?:Add File|Delete File|Update File|Move to): (.+)$/gm;
    for (const [, p] of command.matchAll(ENVELOPE)) raw.push(p.trim());
  }
  return raw;
}

function insideRoot(p) {
  const rel = path.relative(ROOT, path.resolve(ROOT, p));
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

// stdin이 TTY면 수동 실행이다 — 읽으려 들면 EOF를 기다리며 멈춘다.
async function readHook() {
  if (process.stdin.isTTY) return {};
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

// 이 저장소의 정적 검사. **포팅 시 여기만 채운다** — 비워 두면 게이트는 검토 기록만 본다.
// 없는 경로는 건너뛴다. 각 스크립트는 `--all`을 받고 위반 시 0이 아닌 코드로 끝나야 한다.
const CHECKS = ["scripts/design-check.mjs"];

function checks() {
  for (const script of CHECKS) {
    if (!existsSync(path.join(ROOT, script))) continue;
    const result = spawnSync(process.execPath, [path.join(ROOT, script), "--all"], {
      cwd: ROOT, encoding: "utf8", timeout: 60000, maxBuffer: 8 * 1024 * 1024,
    });
    if (result.error || result.status !== 0) throw new Error(`${script} 실패\n${result.error?.message ?? result.stderr ?? result.stdout}`);
  }
}

async function main() {
  if (!["--snapshot", "--verify", "--record", "--stop", "--start", "--touch"].includes(mode)) throw new Error("사용법: node scripts/doc-review-check.mjs --snapshot|--record|--verify|--stop|--start|--touch");
  if (mode === "--touch") {
    // 편집 훅이 남기는 표식. 이 표식이 있어야 Stop이 완료 게이트를 건다.
    //
    // ⚠️ **저장소 밖 편집에는 찍지 않는다**(2026-09-22에 실제로 겪음). 저장소 밖 파일을
    // 고쳤는데 표식이 생겼고, Stop이 **남이 남긴 미검증 변경으로 턴을 막았다**.
    //
    // 경로를 **뽑았는데** 전부 ROOT 밖인 것과, **못 뽑은** 것은 다르다. 앞은 이 저장소의
    // 일이 아니고, 뒤는 봉투 모양이 바뀐 것이라 표식을 찍어 게이트를 세운다(안전한 쪽).
    const paths = envelopePaths(await readHook());
    if (paths.length > 0 && !paths.some(insideRoot)) {
      console.log("{}");
      return;
    }
    mkdirSync(local, { recursive: true });
    writeFileSync(touchFile, JSON.stringify({ at: new Date().toISOString() }));
    console.log("{}");
    return;
  }
  if (mode === "--start") {
    snapshot(true); // 최초 기준 HEAD를 편집 전에 보존한다. 다른 세션의 기준을 덮지 않는다.
    console.log("{}");
    return;
  }
  if (mode === "--stop") {
    // stdin을 소비해 하네스 입력과 수동 실행을 구분한다. stop_hook_active도 우회로 쓰지 않는다.
    let raw = "";
    for await (const chunk of process.stdin) raw += chunk;
    const input = JSON.parse(raw || "{}");
    mkdirSync(local, { recursive: true });
    writeFileSync(path.join(local, "last-stop.json"), JSON.stringify({
      at: new Date().toISOString(), event: input.hook_event_name ?? null,
      session: input.session_id ?? null, turn: input.turn_id ?? null,
    }, null, 2));
    if (!existsSync(path.join(local, "baseline.json"))) throw new Error("초기 기준이 없습니다. 새 작업본에서는 편집·커밋 전에 --start로 기준을 기록해야 합니다. 이미 커밋했다면 이번 변경의 시작점을 먼저 확인하세요.");
  }
  // 검토 기록 작성 + verify를 한 번에. fingerprint는 기록 시점의 snapshot으로 채운다.
  // files는 호출자가 직접 적게 해, 변경 파일을 빠짐없이 검토했는지는 계속 목록 대조로 막는다.
  let record = null;
  if (mode === "--record") {
    if (process.stdin.isTTY) throw new Error("--record는 검토 기록 JSON을 표준 입력으로 받습니다.");
    let raw = "";
    for await (const chunk of process.stdin) raw += chunk;
    try {
      record = JSON.parse(raw);
    } catch (error) {
      throw new Error(`--record 입력이 JSON이 아닙니다: ${error.message}`);
    }
    if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("--record 입력은 JSON 객체여야 합니다.");
  }
  const state = snapshot();
  if (mode === "--snapshot") {
    console.log(JSON.stringify(state, null, 2));
    return;
  }
  if (mode === "--record") {
    const report = { ...record, fingerprint: state.fingerprint };
    checkFields(report, state);
    checks();
    if (snapshot().fingerprint !== state.fingerprint) throw new Error("검사 도중 파일이 바뀌었습니다. 다시 검토하세요.");
    mkdirSync(local, { recursive: true });
    const raw = JSON.stringify(report, null, 2);
    writeFileSync(reportFile, raw);
    writeFileSync(receiptFile, JSON.stringify({ fingerprint: state.fingerprint, head: state.head, reportHash: hash(raw), at: new Date().toISOString() }, null, 2));
    if (existsSync(touchFile)) rmSync(touchFile);
    console.log(`문서 검토 기록(${state.changed.length}건)과 정적 검사 통과. 이후 수정하면 재검증이 필요합니다.`);
    return;
  }
  if (mode === "--stop" && state.changed.length === 0) {
    console.log("{}");
    return;
  }
  if (mode === "--stop" && !existsSync(touchFile)) {
    // 이번 턴에 편집 훅이 돌지 않았다. 남이 작업 중인 변경으로 턴을 막지 않고 알리기만 한다.
    if (verified(state)) {
      console.log("{}");
      return;
    }
    const notice = `[문서 완료 게이트] 이번 턴 편집 없음. 미검증 변경 ${state.changed.length}건: ${state.changed.join(", ")}`;
    console.error(notice);
    console.log(JSON.stringify({ systemMessage: notice }));
    return;
  }
  // Stop도 직접 실행한다. 수동 실행을 잊어도 검사 실패는 완료를 막는다.
  checks();
  const reportHash = mode === "--verify" ? checkReport(state) : null;
  if (snapshot().fingerprint !== state.fingerprint) throw new Error("검사 도중 파일이 바뀌었습니다. 다시 검토하세요.");
  if (mode === "--verify") {
    mkdirSync(local, { recursive: true });
    writeFileSync(receiptFile, JSON.stringify({ fingerprint: state.fingerprint, head: state.head, reportHash, at: new Date().toISOString() }, null, 2));
    if (existsSync(touchFile)) rmSync(touchFile); // 검증했으므로 다음 편집 전까지 게이트를 내린다.
    console.log("문서 검토 기록과 정적 검사 통과. 이후 수정하면 재검증이 필요합니다.");
    return;
  }
  if (!verified(state)) throw new Error(`현재 변경에 대한 검증 기록이 없습니다. 현재 변경: ${JSON.stringify(state.changed)}`);
  console.log("{}");
}

main().catch((error) => {
  console.error(`[문서 완료 게이트] ${error.message}\n.agents/skills/doc-review/SKILL.md를 읽고 현재 diff를 검토한 뒤 검토 기록을 남기세요.\nnode scripts/doc-review-check.mjs --record < 검토 기록 JSON. 해결할 수 없는 실패는 숨기거나 훅을 끄지 말고 사용자에게 알려야 합니다.`);
  process.exitCode = 2;
});
