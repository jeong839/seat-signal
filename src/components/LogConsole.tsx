import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { supabase } from "../lib/supabase";
import { clearEntries, getEntries, subscribe } from "../lib/activity";
import { fmtTime, statusLabel, useSeats } from "../lib/seats";

const color = { click: "#9aa09b", call: "#35d07f", error: "#ff8a80", info: "#6aa7ff" } as const;

const msgs: Record<string, string> = {
  bad_code: "슈퍼 코드가 맞지 않아요.",
  locked: "여러 번 틀려서 60초 동안 막혀 있어요.",
  invalid: "형식이 맞지 않아요. 입력한 값의 길이나 숫자를 확인해 주세요.",
};

function AdminForm({ label, hint, fn, code, onDone }: { label: string; hint: string; fn: string; code: string; onDone?: (v: string) => void }) {
  const [v, setV] = useState("");
  const [m, setM] = useState("");
  return (
    <form
      className="mb-3 space-y-1 rounded-lg bg-[#0e1512] p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const { data, error } = await supabase.rpc(fn, { p_code: code, p_new: v });
        if (error) setM("오류가 났어요. 잠시 뒤 다시 시도해 주세요.");
        else if (data === "ok") {
          setM("바꿨어요.");
          setV("");
          onDone?.(v);
        } else setM(msgs[String(data)] ?? "바꾸지 못했어요.");
      }}
    >
      <div className="font-bold text-[#f1efe8]">{label}</div>
      <div className="text-[#9aa09b]">{hint}</div>
      <div className="flex gap-2">
        <input value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" aria-label={label} className="h-9 flex-1 rounded bg-black px-2 text-[#f1efe8] ring-1 ring-[#35d07f]/40" />
        <button type="submit" className="h-9 rounded bg-[#35d07f] px-3 font-bold text-black">바꾸기</button>
      </div>
      {m && <div role="status" className="text-[#6aa7ff]">{m}</div>}
    </form>
  );
}

function SuperGate({ onOk, onClose }: { onOk: (c: string) => void; onClose: () => void }) {
  const [c, setC] = useState("");
  const [m, setM] = useState("");
  return (
    <section aria-label="슈퍼 권한 확인" className="fixed inset-x-2 bottom-2 z-20 max-w-md rounded-2xl bg-[#07090a] p-4 font-mono text-sm shadow-2xl ring-1 ring-[#ffb81c]/50 sm:left-auto sm:right-4">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const { data, error } = await supabase.rpc("verify_super", { p_code: c });
          if (error) setM("오류가 났어요. 잠시 뒤 다시 시도해 주세요.");
          else if (data === "ok") onOk(c);
          else setM(msgs[String(data)] ?? "확인하지 못했어요.");
          setC("");
        }}
        className="space-y-3"
      >
        <div className="font-bold text-[#ffb81c]">🔒 슈퍼 관리자 코드를 입력하세요</div>
        <input type="password" autoComplete="off" aria-label="슈퍼 관리자 코드" value={c} onChange={(e) => setC(e.target.value)} className="h-11 w-full rounded bg-black px-3 text-[#f1efe8] ring-1 ring-[#ffb81c]/50 focus:outline-none focus:ring-2" />
        {m && <p role="alert" className="text-[#ffb3ad]">{m}</p>}
        <div className="flex gap-2">
          <button type="submit" className="h-10 flex-1 rounded bg-[#ffb81c] font-bold text-black">열기</button>
          <button type="button" onClick={onClose} className="h-10 rounded bg-[#2a3034] px-4 text-[#f1efe8]">닫기</button>
        </div>
      </form>
    </section>
  );
}

export default function LogConsole() {
  const [open, setOpen] = useState(false);
  const [superCode, setSuperCode] = useState("");
  const [tab, setTab] = useState<"me" | "server" | "admin">("me");
  const items = useSyncExternalStore(subscribe, () => getEntries().length && getEntries()[getEntries().length - 1].id, () => 0);
  const list = getEntries();
  const { events } = useSeats();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [open, items, tab]);
  const time = (n: number) => fmtTime(new Date(n).toISOString());

  const close = () => {
    setOpen(false);
    setSuperCode("");
  };
  if (open && !superCode) return <SuperGate onOk={setSuperCode} onClose={close} />;
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-20 rounded-xl bg-[#14171a] px-4 py-3 font-mono text-sm font-bold text-[#35d07f] shadow-lg ring-1 ring-[#35d07f]/50">
        &gt;_ 로그 콘솔
      </button>
    );
  return (
    <section aria-label="로그 콘솔" className="fixed inset-x-2 bottom-2 z-20 flex h-[55vh] max-w-3xl flex-col overflow-hidden rounded-2xl bg-[#07090a] font-mono text-xs shadow-2xl ring-1 ring-[#35d07f]/40 sm:left-auto sm:right-4 sm:w-[640px]">
      <div className="flex items-center gap-2 border-b border-[#1f2a24] px-3 py-2 text-[#35d07f]">
        <span className="font-bold">&gt;_ 로그 콘솔</span>
        <button type="button" onClick={() => setTab("me")} className={`rounded px-2 py-1 ${tab === "me" ? "bg-[#35d07f] text-black" : "text-[#9aa09b]"}`}>내 활동</button>
        <button type="button" onClick={() => setTab("server")} className={`rounded px-2 py-1 ${tab === "server" ? "bg-[#35d07f] text-black" : "text-[#9aa09b]"}`}>의자 이력</button>
        <button type="button" onClick={() => setTab("admin")} className={`rounded px-2 py-1 ${tab === "admin" ? "bg-[#ffb81c] text-black" : "text-[#ffb81c]"}`}>관리</button>
        {tab === "me" && <button type="button" onClick={clearEntries} className="ml-auto rounded px-2 py-1 text-[#9aa09b] hover:text-white">지우기</button>}
        <button type="button" onClick={close} aria-label="로그 콘솔 닫기" className={`${tab === "server" ? "ml-auto " : tab === "admin" ? "ml-auto " : ""}rounded px-2 py-1 text-[#9aa09b] hover:text-white`}>닫기 ✕</button>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto p-3 leading-relaxed [word-break:break-all]">
        {tab === "admin" ? (
          <div>
            <p className="mb-3 text-[#9aa09b]">슈퍼 관리자만 쓰는 곳이에요. 직원 PIN이나 코드를 몰라도 새로 정할 수 있어요.</p>
            <AdminForm label="직원 PIN 새로 정하기" hint="숫자 4~8자리" fn="admin_set_pin" code={superCode} />
            <AdminForm label="직원 가입 코드 새로 정하기" hint="6자 이상" fn="admin_set_staff_code" code={superCode} />
            <AdminForm label="슈퍼 관리자 코드 바꾸기" hint="8자 이상. 바꾸면 다음부터 새 코드를 써야 해요." fn="admin_set_super_code" code={superCode} onDone={setSuperCode} />
          </div>
        ) : tab === "me" ? (
          list.length === 0 ? <p className="text-[#9aa09b]">아직 기록이 없어요.</p> : list.map((e) => (
            <div key={e.id}><span className="text-[#5d6a63]">{time(e.at)}</span> <span style={{ color: color[e.kind] }}>{e.text}</span></div>
          ))
        ) : events.length === 0 ? (
          <p className="text-[#9aa09b]">아직 의자 이력이 없어요.</p>
        ) : (
          [...events].reverse().map((e) => (
            <div key={e.id}><span className="text-[#5d6a63]">{fmtTime(e.created_at)}</span> <span className="text-[#f1efe8]">{e.chair_id}번 의자 {e.reason}</span> <span className="text-[#9aa09b]">{statusLabel[e.from_status]} → {statusLabel[e.to_status]}</span></div>
          ))
        )}
      </div>
      <div className="border-t border-[#1f2a24] px-3 py-1 text-[#5d6a63]">PIN과 비밀번호는 기록하지 않아요. 로그는 이 기기에서 한 일만 보여요. 닫으면 다시 잠겨요.</div>
    </section>
  );
}
