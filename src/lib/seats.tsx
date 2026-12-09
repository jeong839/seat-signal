import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

export type Status = "green" | "red" | "yellow" | "hold";
export type Chair = { id: number; table_number: number; status: Status; away_started_at: string | null; updated_at: string };
export type StaffLog = { id: number; chair_id: number; message: string; created_at: string; handled_at: string | null };
export type ChairEvent = { id: number; chair_id: number; from_status: Status; to_status: Status; reason: string; created_at: string };

export const statusLabel: Record<Status, string> = { green: "빈자리", red: "사용 중", yellow: "자리 비움", hold: "직원 확인 대기" };

type Ctx = {
  ready: boolean;
  error: string | null;
  chairs: Chair[];
  logs: StaffLog[];
  events: ChairEvent[];
  demo: boolean;
  minutes: number;
  limitMs: number;
  now: number;
  free: number;
  remainingMs: (c: Chair) => number | null;
  tap: (id: number) => Promise<void>;
  setDemo: (on: boolean) => Promise<void>;
  setMinutes: (m: number) => Promise<void>;
  handleLog: (id: number) => Promise<void>;
  resetDemo: () => Promise<void>;
  addChair: () => Promise<void>;
  removeChair: () => Promise<void>;
  requireConfirm: boolean;
  setRequireConfirm: (on: boolean) => Promise<void>;
  handleAll: () => Promise<void>;
  unlocked: boolean;
  unlock: (pin: string) => Promise<string>;
  lock: () => void;
  changePin: (oldPin: string, newPin: string) => Promise<string>;
  resetPin: (code: string, newPin: string) => Promise<string>;
  changeSignupCode: (code: string) => Promise<string>;
};

const pinMessage: Record<string, string> = {
  bad_pin: "PIN이 맞지 않아요.",
  not_staff: "직원 인증이 필요해요.",
  locked: "PIN을 여러 번 틀려서 30초 동안 막혀 있어요.",
  invalid: "새 PIN은 숫자 4~8자리여야 해요.",
  in_use: "마지막 번호 의자가 비어 있을 때만 지울 수 있어요.",
  last: "의자는 최소 한 개 있어야 해요.",
  too_many: "의자는 최대 200개까지 만들 수 있어요.",
};

const HOLD_NOTICE = "직원 확인 대기 의자는 직원 PIN을 입력한 뒤 눌러 주세요. 위쪽 잠금 칸에 PIN을 넣으면 돼요.";
export const AUTO_LOCK_MS = 60_000;
const SeatsContext = createContext<Ctx | null>(null);
export const useSeats = () => {
  const v = useContext(SeatsContext);
  if (!v) throw new Error("SeatsProvider missing");
  return v;
};

export function SeatsProvider({ children }: { children: ReactNode }) {
  const [chairs, setChairs] = useState<Chair[]>([]);
  const [logs, setLogs] = useState<StaffLog[]>([]);
  const [events, setEvents] = useState<ChairEvent[]>([]);
  const [demo, setDemoState] = useState(true);
  const [minutes, setMinutesState] = useState(20);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [requireConfirm, setReq] = useState(true);
  const [pin, setPin] = useState(() => sessionStorage.getItem("staff-pin") ?? "");
  const offset = useRef(0);
  const lastExpire = useRef(0);

  const load = useCallback(async () => {
    const t0 = Date.now();
    const [c, s, l, e, t] = await Promise.all([
      supabase.from("chairs").select("*").order("id"),
      supabase.from("app_settings").select("demo_mode, away_minutes, require_confirm").eq("id", 1).maybeSingle(),
      supabase.from("staff_logs").select("*").order("id", { ascending: false }).limit(50),
      supabase.from("chair_events").select("*").order("id", { ascending: false }).limit(60),
      supabase.rpc("server_now"),
    ]);
    const failed = c.error || s.error || l.error || e.error;
    if (failed) {
      setError("좌석 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      return;
    }
    if (typeof t.data === "string") offset.current = new Date(t.data).getTime() - (t0 + Date.now()) / 2;
    setChairs(c.data as Chair[]);
    setDemoState(s.data?.demo_mode ?? true);
    setMinutesState(s.data?.away_minutes ?? 20);
    setReq(s.data?.require_confirm ?? true);
    setLogs(l.data as StaffLog[]);
    setEvents(e.data as ChairEvent[]);
    setError((e) => (e === HOLD_NOTICE ? e : null));
    setReady(true);
  }, []);

  useEffect(() => {
    load();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reload = () => {
      clearTimeout(timer);
      timer = setTimeout(load, 120);
    };
    const channel = supabase
      .channel("seat-signal")
      .on("postgres_changes", { event: "*", schema: "public" }, reload)
      .subscribe();
    const poll = setInterval(load, 5000);
    return () => {
      clearTimeout(timer);
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const limitMs = demo ? 10_000 : minutes * 60_000;
  const serverNow = now + offset.current;

  const remainingMs = useCallback(
    (c: Chair) => (c.status === "yellow" && c.away_started_at ? limitMs - (serverNow - new Date(c.away_started_at).getTime()) : null),
    [limitMs, serverNow],
  );

  useEffect(() => {
    const overdue = chairs.some((c) => (remainingMs(c) ?? 1) <= 0);
    if (overdue && now - lastExpire.current > 1500) {
      lastExpire.current = now;
      supabase.rpc("expire_chairs").then(({ error: err }) => {
        if (!err) load();
      });
    }
  }, [chairs, remainingMs, now, load]);

  const act = useCallback(
    async (fn: () => PromiseLike<{ error: unknown }>) => {
      const { error: err } = await fn();
      if (err) setError("저장하지 못했어요. 다시 눌러 주세요.");
      await load();
    },
    [load],
  );

  const lock = useCallback(() => {
    sessionStorage.removeItem("staff-pin");
    setPin("");
  }, []);

  useEffect(() => {
    if (!pin) return;
    let t = setTimeout(lock, AUTO_LOCK_MS);
    const reset = () => {
      clearTimeout(t);
      t = setTimeout(lock, AUTO_LOCK_MS);
    };
    const evs = ["pointerdown", "keydown", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, reset));
    return () => {
      clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [pin, lock]);

  const staffAct = useCallback(
    async (fn: (pin: string) => PromiseLike<{ data: unknown; error: unknown }>) => {
      const { data, error: err } = await fn(pin);
      if (err) setError("저장하지 못했어요. 다시 눌러 주세요.");
      else if (data === "bad_pin") {
        lock();
        setError("PIN이 맞지 않아 잠갔어요. 다시 입력해 주세요.");
      } else setError(data && data !== "ok" ? (pinMessage[String(data)] ?? "처리하지 못했어요.") : null);
      await load();
    },
    [pin, load, lock],
  );

  const value = useMemo<Ctx>(
    () => ({
      ready,
      error,
      chairs,
      logs,
      events,
      demo,
      minutes,
      limitMs,
      now,
      free: chairs.filter((c) => c.status === "green").length,
      remainingMs,
      tap: async (id) => {
        if (chairs.find((c) => c.id === id)?.status === "hold") {
          if (!pin) {
            setError(HOLD_NOTICE);
            setTimeout(() => setError((e) => (e === HOLD_NOTICE ? null : e)), 6000);
            return;
          }
          await staffAct((p) => supabase.rpc("confirm_chair", { p_id: id, p_pin: p }));
          return;
        }
        if (!pin) return;
        await staffAct((p) => supabase.rpc("tap_chair", { p_id: id, p_pin: p }));
      },
      setDemo: async (on) => {
        setDemoState(on);
        await staffAct((p) => supabase.rpc("set_demo_mode", { p_on: on, p_pin: p }));
      },
      setMinutes: async (m) => {
        const v = Math.max(1, Math.min(180, m));
        setMinutesState(v);
        await staffAct((p) => supabase.rpc("set_away_minutes", { p_min: v, p_pin: p }));
      },
      handleLog: (id) => staffAct((p) => supabase.rpc("handle_log", { p_id: id, p_pin: p })),
      handleAll: () => staffAct((p) => supabase.rpc("handle_all_logs", { p_pin: p })),
      resetDemo: () => staffAct((p) => supabase.rpc("reset_demo", { p_pin: p })),
      addChair: () => staffAct((p) => supabase.rpc("add_chair", { p_pin: p })),
      removeChair: () => staffAct((p) => supabase.rpc("remove_chair", { p_pin: p })),
      requireConfirm,
      setRequireConfirm: async (on) => {
        setReq(on);
        await staffAct((p) => supabase.rpc("set_require_confirm", { p_on: on, p_pin: p }));
      },
      unlocked: pin !== "",
      unlock: async (v) => {
        const { data, error: err } = await supabase.rpc("verify_pin", { p_pin: v });
        if (err) return "오류가 났어요. 잠시 뒤 다시 시도해 주세요.";
        if (data === "ok") {
          sessionStorage.setItem("staff-pin", v);
          setPin(v);
          return "";
        }
        return pinMessage[String(data)] ?? "PIN을 확인하지 못했어요.";
      },
      lock,
      resetPin: async (c, n) => {
        const { data, error: err } = await supabase.rpc("reset_pin", { p_code: c.trim(), p_new: n });
        if (err) return "오류가 났어요. 잠시 뒤 다시 시도해 주세요.";
        if (data === "ok") {
          sessionStorage.setItem("staff-pin", n);
          setPin(n);
          return "";
        }
        return data === "bad_code" ? "직원 코드가 맞지 않아요." : (pinMessage[String(data)] ?? "바꾸지 못했어요.");
      },
      changeSignupCode: async (c) => {
        const { data, error: err } = await supabase.rpc("change_signup_code", { p_pin: pin, p_new: c.trim() });
        if (err) return "오류가 났어요. 잠시 뒤 다시 시도해 주세요.";
        if (data === "ok") return "";
        if (data === "bad_pin") lock();
        return data === "invalid" ? "코드는 6자 이상이어야 해요." : (pinMessage[String(data)] ?? "바꾸지 못했어요.");
      },
      changePin: async (o, n) => {
        const { data, error: err } = await supabase.rpc("change_pin", { p_old: o, p_new: n });
        if (err) return "오류가 났어요. 잠시 뒤 다시 시도해 주세요.";
        if (data === "ok") {
          sessionStorage.setItem("staff-pin", n);
          setPin(n);
          return "";
        }
        return pinMessage[String(data)] ?? "바꾸지 못했어요.";
      },
    }),
    [ready, error, chairs, logs, events, demo, minutes, limitMs, now, remainingMs, act, staffAct, requireConfirm, pin, lock],
  );

  return <SeatsContext.Provider value={value}>{children}</SeatsContext.Provider>;
}

export function fmtRemain(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}
