#!/usr/bin/env node
// 디자인 검사 — `docs/research.md` 「스타일 시스템」 중 기계로 판정할 수 있는 것만 본다.
//
// 계약: 위반은 stderr + exit 2. Claude Code는 exit 2일 때만 stderr를 모델 컨텍스트로
// 되돌려준다 — exit 0으로 출력하면 아무도 읽지 않는다.
//
//   --all        src/ 전체 (doc-review-check의 CHECKS가 부른다)
//   --post-edit  편집 훅 입력의 파일 하나만
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MODE = process.argv[2] ?? "--all";
const SRC = path.join(ROOT, "src");
const SKIP_DIRS = new Set(["generated"]);
const SKIP_FILES = new Set(["routeTree.gen.ts"]);

// 토큰 밖의 무채색. 의미색(green/red/blue 등)은 일부러 잡지 않는다 — research 「스타일 시스템」.
// `bg-black/50` 같은 불투명도 표기도 잡는다. 예외는 아래 EXCEPTIONS에만 둔다.
const NEUTRAL = /(?<![\w-])(?:bg|text|border|ring|divide|fill|stroke|outline|from|to|via)-(?:white|black|(?:gray|slate|zinc|neutral|stone)-\d{2,3})(?:\/\d+)?(?![\w-])/g;
const INLINE_STYLE = /style=\{\{/g;
const FONT = /(?:font-family\s*:|fontFamily\s*:)\s*([^;,}\n]+)/g;
const FONT_OK = /Pretendard|inherit|var\(--font-/;

// 토큰을 받을 수 없는 곳. 추가할 때는 이유를 research 「스타일 시스템」에도 적는다.
const EXCEPTIONS = [
  // 모달 스크림 — 라이트·다크 모두 검은 반투명이어야 한다(토큰은 모드에 따라 뒤집힌다).
  { file: "src/components/ui/dialog.tsx", match: "bg-black/50" },
];

const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join("/");
const excepted = (file, match) => EXCEPTIONS.some((e) => e.file === file && e.match === match);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(path.join(dir, entry.name), out);
    } else if (/\.(tsx?|css)$/.test(entry.name) && !SKIP_FILES.has(entry.name)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function check(abs) {
  const file = rel(abs);
  // ⛔ CRLF를 걷는다 — 작업본이 CRLF여도 줄 번호·정규식이 같게 동작하도록.
  const lines = readFileSync(abs, "utf8").replace(/\r\n/g, "\n").split("\n");
  const found = [];
  lines.forEach((line, i) => {
    const at = `${file}:${i + 1}`;
    if (!file.endsWith(".css")) {
      for (const [m] of line.matchAll(NEUTRAL)) {
        if (!excepted(file, m)) found.push(`${at}  하드코딩 무채색 \`${m}\` → semantic token`);
      }
      if (file.endsWith(".tsx")) {
        for (const _ of line.matchAll(INLINE_STYLE)) found.push(`${at}  인라인 style={{}} → Tailwind 클래스`);
      }
    }
    for (const [, value] of line.matchAll(FONT)) {
      if (!FONT_OK.test(value)) found.push(`${at}  Pretendard 외 서체 \`${value.trim()}\``);
    }
  });
  return found;
}

async function hookPaths() {
  if (process.stdin.isTTY) return [];
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try {
    const p = JSON.parse(raw || "{}")?.tool_input?.file_path;
    return typeof p === "string" && p ? [p] : [];
  } catch {
    return [];
  }
}

async function main() {
  let targets;
  if (MODE === "--all") {
    targets = walk(SRC);
  } else if (MODE === "--post-edit") {
    targets = (await hookPaths())
      .map((p) => path.resolve(ROOT, p))
      .filter((abs) => {
        const r = rel(abs);
        return r.startsWith("src/") && !r.startsWith("src/generated/") && /\.(tsx?|css)$/.test(r) && existsSync(abs);
      });
  } else {
    console.error("사용법: node scripts/design-check.mjs --all|--post-edit");
    process.exit(2);
  }

  const found = targets.flatMap(check);
  if (found.length === 0) return;
  console.error(`[design-check] 위반 ${found.length}건 — docs/research.md 「스타일 시스템」\n${found.join("\n")}`);
  process.exit(2);
}

main();
