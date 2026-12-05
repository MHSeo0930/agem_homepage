#!/usr/bin/env node
/**
 * Scopus 저자 지표 월간 자동 갱신 (교수 페이지 화면 + JSON-LD 가 읽는 content.json professor.scopusMetrics)
 *
 *   --fetch  OUT   Scopus API 호출·검증 → OUT(JSON) 저장. 잠금 밖에서 실행. content.json 은 건드리지 않음.
 *   --apply  IN    (00_deploy.sh 잠금 안에서만) IN 값을 content.json 에 반영. 미배포 편집이 있으면 보류.
 *   --rollback     (00_deploy.sh 실패 시 trap 안에서) apply 가 쓴 content.json 을 원래대로 되돌림 (CAS).
 *
 * 종료 코드: 0 성공 / 2 API·검증 실패 / 3 미배포 편집 있음(보류) / 4 변경 범위 위반 / 5 동시 편집(CAS) / 6 입력 파일 문제
 * API 키: ~/.config/agem-scopus/api_key (권한 600, 저장소 밖). 로그에 절대 출력하지 않는다.
 */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const CONTENT = path.join(ROOT, "data", "content.json");
const PENDING = path.join(ROOT, ".metrics.pending");
const BACKUP_DIR = path.join(ROOT, "backup", "metrics");
const KEY_FILE = path.join(os.homedir(), ".config", "agem-scopus", "api_key");
const AUTHOR_ID = "57217609397";
const API_URL = `https://api.elsevier.com/content/author/author_id/${AUTHOR_ID}?view=METRICS`;
const FIELDS = ["documents", "citations", "hIndex", "asOf"];

const log = (msg) => console.log(`[scopus-metrics ${new Date().toISOString()}] ${msg}`);
const die = (code, msg) => {
  log(`실패(exit ${code}): ${msg}`);
  process.exit(code);
};
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

function todayKST() {
  return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function isPosInt(v) {
  return Number.isInteger(v) && v > 0;
}

function readContent() {
  const raw = fs.readFileSync(CONTENT);
  const all = JSON.parse(raw.toString("utf8"));
  const prof = JSON.parse(all.professor);
  return { raw, all, prof };
}

// 기존 수동 편집과 같은 형식: 바깥 indent 2 + 끝 개행, professor 값은 compact 문자열(이중 직렬화)
function serialize(all, prof, endsWithNewline) {
  const out = { ...all, professor: JSON.stringify(prof) };
  return JSON.stringify(out, null, 2) + (endsWithNewline ? "\n" : "");
}

/** 개인 설정 파일 확인: 일반 파일(심볼릭 링크 아님), 본인 소유, 그룹/기타 권한 없음 */
function checkPrivateFile(file) {
  const st = fs.lstatSync(file);
  if (!st.isFile()) throw new Error(`${file} 은 일반 파일이 아님(심볼릭 링크 등)`);
  if (typeof process.getuid === "function" && st.uid !== process.getuid()) throw new Error(`${file} 소유자가 다름`);
  if (st.mode & 0o077) throw new Error(`${file} 권한이 너무 넓음 (chmod 600 필요)`);
}

function validateMetrics(m) {
  if (!m || typeof m !== "object") throw new Error("지표 객체 아님");
  const keys = Object.keys(m).sort().join(",");
  if (keys !== [...FIELDS].sort().join(",")) throw new Error(`필드 불일치: ${keys}`);
  if (!isPosInt(m.documents) || !isPosInt(m.citations) || !isPosInt(m.hIndex)) throw new Error("정수가 아닌 값");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.asOf)) throw new Error("asOf 형식 오류");
}

/** 이전 값 대비 비정상 변동 차단 (API 오류로 이상한 값이 공개되는 것 방지) */
function checkAnomaly(prev, next) {
  if (!prev) return;
  if (next.documents < prev.documents * 0.9) throw new Error(`논문 수 급감 ${prev.documents}→${next.documents}`);
  if (next.citations < prev.citations * 0.9) throw new Error(`피인용 급감 ${prev.citations}→${next.citations}`);
  if (next.hIndex < prev.hIndex - 2) throw new Error(`h-index 급감 ${prev.hIndex}→${next.hIndex}`);
  if (next.documents > prev.documents * 1.5) throw new Error(`논문 수 급증 ${prev.documents}→${next.documents}`);
}

async function fetchOnce(key) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30_000);
  try {
    const res = await fetch(API_URL, {
      headers: { "X-ELS-APIKey": key, Accept: "application/json" },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function cmdFetch(out) {
  let key;
  try {
    checkPrivateFile(KEY_FILE);
    key = fs.readFileSync(KEY_FILE, "utf8").trim();
  } catch (e) {
    die(6, `API 키 파일 문제: ${e.message}`);
  }
  if (!/^[0-9a-f]{32}$/i.test(key)) die(6, "API 키 형식이 아님");

  let body;
  try {
    body = await fetchOnce(key);
  } catch (e) {
    log(`1차 호출 실패: ${e.message} → 60초 후 재시도`);
    await new Promise((r) => setTimeout(r, 60_000));
    try {
      body = await fetchOnce(key);
    } catch (e2) {
      die(2, `API 호출 실패: ${e2.message}`);
    }
  }

  const r = body && body["author-retrieval-response"] && body["author-retrieval-response"][0];
  if (!r || r["@status"] !== "found" || !r.coredata) die(2, "응답에 저자 정보 없음");
  const next = {
    documents: Number(r.coredata["document-count"]),
    citations: Number(r.coredata["citation-count"]),
    hIndex: Number(r["h-index"]),
    asOf: todayKST(),
  };
  try {
    validateMetrics(next);
    checkAnomaly(readContent().prof.scopusMetrics, next);
  } catch (e) {
    die(2, `검증 실패: ${e.message} (홈페이지 값은 그대로 유지)`);
  }

  const tmp = `${out}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(next), { mode: 0o600 });
  fs.chmodSync(tmp, 0o600); // Synology ACL 공유에서는 생성 시 mode 가 무시되므로 명시적으로 적용
  fs.renameSync(tmp, out);
  log(`수집 완료: documents ${next.documents}, citations ${next.citations}, h-index ${next.hIndex} (as of ${next.asOf})`);
}

/** 미배포 변경 확인: public/uploads/ (배포 설계상 원본≠커밋본) 만 제외하고 아무것도 없어야 함 */
function dirtyPaths() {
  const out = execFileSync("git", ["status", "--porcelain", "-z", "--untracked-files=all"], { cwd: ROOT });
  const entries = out.toString("utf8").split("\0").filter(Boolean);
  const paths = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    const status = e.slice(0, 2);
    const p = e.slice(3);
    if (status[0] === "R" || status[0] === "C") i++; // rename/copy 는 원래 경로가 다음 항목
    if (!p.startsWith("public/uploads/")) paths.push(p);
  }
  return paths;
}

function cmdApply(input) {
  if (process.env.DEPLOY_LOCK_OWNER !== "00_deploy.sh") die(6, "--apply 는 00_deploy.sh 잠금 안에서만 실행");
  let next;
  try {
    checkPrivateFile(input);
    next = JSON.parse(fs.readFileSync(input, "utf8"));
    validateMetrics(next);
    const age = (Date.parse(todayKST()) - Date.parse(next.asOf)) / 86400000;
    if (!(age >= 0 && age <= 2)) throw new Error(`asOf(${next.asOf}) 가 오늘 기준 최신이 아님`);
  } catch (e) {
    die(6, `입력 파일 문제: ${e.message}`);
  }

  const dirty = dirtyPaths();
  if (dirty.length) die(3, `미배포 편집이 있어 이번 갱신 보류 (자동 공개 방지): ${dirty.slice(0, 5).join(", ")}`);

  const { raw, all, prof } = readContent();
  const before = sha256(raw);
  try {
    checkAnomaly(prof.scopusMetrics, next);
  } catch (e) {
    die(2, `검증 실패: ${e.message}`);
  }
  const newProf = { ...prof, scopusMetrics: next };

  // HEAD 대비 차이가 professor.scopusMetrics 뿐인지 확인 (작업트리가 깨끗하므로 HEAD == 현재)
  const head = JSON.parse(execFileSync("git", ["show", "HEAD:data/content.json"], { cwd: ROOT }).toString("utf8"));
  for (const k of new Set([...Object.keys(head), ...Object.keys(all)])) {
    if (k === "professor") continue;
    if (JSON.stringify(head[k]) !== JSON.stringify(all[k])) die(4, `professor 외 키 변경 감지: ${k}`);
  }
  const headProf = JSON.parse(head.professor);
  for (const k of new Set([...Object.keys(headProf), ...Object.keys(newProf)])) {
    if (k === "scopusMetrics") continue;
    if (JSON.stringify(headProf[k]) !== JSON.stringify(newProf[k])) die(4, `professor.${k} 변경 감지`);
  }

  const text = serialize(all, newProf, raw.toString("utf8").endsWith("\n"));
  const after = sha256(Buffer.from(text, "utf8"));
  if (after === before) {
    log("값 변화 없음 (asOf 포함 동일) — 반영할 것 없음");
    return;
  }

  // 백업 (최근 12개 유지, backup/ 은 git 제외)
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const backup = path.join(BACKUP_DIR, `content-${todayKST()}-${process.pid}.json`);
  fs.writeFileSync(backup, raw);
  const olds = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith("content-")).sort();
  for (const f of olds.slice(0, Math.max(0, olds.length - 12))) fs.unlinkSync(path.join(BACKUP_DIR, f));

  const tmp = `${CONTENT}.tmp-metrics-${process.pid}`;
  fs.writeFileSync(tmp, text);
  // CAS: 그 사이 관리자 편집으로 바뀌었으면 포기
  if (sha256(fs.readFileSync(CONTENT)) !== before) {
    fs.unlinkSync(tmp);
    die(5, "content.json 이 작업 중 다른 곳에서 수정됨 — 이번 갱신 보류");
  }
  fs.writeFileSync(PENDING, JSON.stringify({ backup, before, after }));
  fs.renameSync(tmp, CONTENT);
  log(
    `반영: documents ${next.documents}, citations ${next.citations}, h-index ${next.hIndex} (as of ${next.asOf})` +
      `${prof.scopusMetrics ? ` ← 이전 ${prof.scopusMetrics.documents}/${prof.scopusMetrics.citations}/${prof.scopusMetrics.hIndex}` : ""}`
  );
}

/** 배포 실패 시 (00_deploy.sh trap, 잠금 해제 전) apply 가 쓴 content.json 을 원복 */
function cmdRollback() {
  if (!fs.existsSync(PENDING)) return;
  const { backup, after } = JSON.parse(fs.readFileSync(PENDING, "utf8"));
  const cur = sha256(fs.readFileSync(CONTENT));
  if (cur !== after) {
    log("원복 생략: content.json 이 자동 갱신 이후 다시 수정됨 (수동 확인 필요)");
  } else {
    const tmp = `${CONTENT}.tmp-rollback-${process.pid}`;
    fs.copyFileSync(backup, tmp);
    fs.renameSync(tmp, CONTENT);
    log("배포 실패 → content.json 을 갱신 전으로 원복");
  }
  fs.unlinkSync(PENDING);
}

/** 배포 성공 시 pending 표시 제거 */
function cmdCommitted() {
  if (fs.existsSync(PENDING)) fs.unlinkSync(PENDING);
}

(async () => {
  const [cmd, arg] = process.argv.slice(2);
  try {
    if (cmd === "--fetch" && arg) await cmdFetch(arg);
    else if (cmd === "--apply" && arg) cmdApply(arg);
    else if (cmd === "--rollback") cmdRollback();
    else if (cmd === "--committed") cmdCommitted();
    else die(6, "사용법: --fetch OUT | --apply IN | --rollback | --committed");
  } catch (e) {
    die(2, e && e.message ? e.message : String(e));
  }
})();
