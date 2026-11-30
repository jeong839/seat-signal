import { supabase } from "./supabase";

export type Entry = { id: number; at: number; kind: "click" | "call" | "error" | "info"; text: string };

const KEY = "activity-log";
const entries: Entry[] = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Entry[];
  } catch {
    return [];
  }
})();
const subs = new Set<() => void>();
let seq = entries.reduce((m, e) => Math.max(m, e.id), 0);
const save = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(entries.slice(-300)));
  } catch {
    /* 저장 공간이 없으면 건너뜀 */
  }
};
let started = false;

export function log(kind: Entry["kind"], text: string) {
  entries.push({ id: ++seq, at: Date.now(), kind, text });
  if (entries.length > 500) entries.shift();
  save();
  subs.forEach((f) => f());
}
export const getEntries = () => entries;
export const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
export function clearEntries() {
  entries.length = 0;
  save();
  subs.forEach((f) => f());
}

const secret = new Set(["p_pin", "p_code", "p_new", "p_old"]);
const rpcLabel: Record<string, string> = {
  tap_chair: "의자 누르기", confirm_chair: "확인 대기 의자 처리", add_chair: "의자 추가", remove_chair: "의자 삭제",
  set_away_minutes: "제한 시간 변경", set_demo_mode: "시연 모드 변경", set_require_confirm: "직원 확인 설정 변경",
  reset_demo: "시연 처음부터", handle_log: "알림 처리", handle_all_logs: "알림 전체 처리", verify_pin: "PIN 확인",
  change_pin: "PIN 변경", reset_pin: "직원 코드로 PIN 재설정", change_signup_code: "직원 코드 변경", verify_super: "슈퍼 코드 확인", admin_set_pin: "슈퍼 관리자: PIN 변경", admin_set_staff_code: "슈퍼 관리자: 직원 코드 변경", admin_set_super_code: "슈퍼 관리자: 슈퍼 코드 변경", expire_chairs: "시간 초과 점검", server_now: "서버 시각 확인",
};
const quiet = new Set(["expire_chairs", "server_now"]);

export function startActivityLog() {
  if (started) return;
  started = true;
  log("info", "페이지를 열었어요.");
  window.addEventListener(
    "click",
    (e) => {
      const el = (e.target as HTMLElement | null)?.closest("button,a,input,label,summary");
      if (!el) return;
      const t = (el.getAttribute("aria-label") || el.textContent || el.getAttribute("type") || "").trim().replace(/\s+/g, " ").slice(0, 40);
      if (t) log("click", `클릭: ${t}`);
    },
    true,
  );
  window.addEventListener("error", (e) => log("error", `화면 오류: ${e.message}`));
  const orig = supabase.rpc.bind(supabase) as (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
  (supabase as unknown as { rpc: unknown }).rpc = (fn: string, args?: Record<string, unknown>) => {
    const shown = Object.entries(args ?? {}).filter(([k]) => !secret.has(k)).map(([k, v]) => `${k.replace(/^p_/, "")}=${String(v)}`).join(" ");
    const name = rpcLabel[fn] ?? fn;
    const req = orig(fn, args);
    return Promise.resolve(req).then((res) => {
      if (res.error) log("error", `${name} 실패: ${res.error.message}`);
      else if (!quiet.has(fn) || Number(res.data) > 0) log("call", `${name}${shown ? ` (${shown})` : ""} → ${typeof res.data === "string" ? res.data : "완료"}`);
      return res;
    }) as never;
  };
}
