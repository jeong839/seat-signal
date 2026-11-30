import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clearEntries, getEntries, subscribe } from "../lib/activity";
import { fmtTime, statusLabel, useSeats } from "../lib/seats";

const color = { click: "#9aa09b", call: "#35d07f", error: "#ff8a80", info: "#6aa7ff" } as const;

export default function LogConsole() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"me" | "server">("me");
  const items = useSyncExternalStore(subscribe, () => getEntries().length && getEntries()[getEntries().length - 1].id, () => 0);
  const list = getEntries();
  const { events } = useSeats();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [open, items, tab]);
  const time = (n: number) => fmtTime(new Date(n).toISOString());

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
        {tab === "me" && <button type="button" onClick={clearEntries} className="ml-auto rounded px-2 py-1 text-[#9aa09b] hover:text-white">지우기</button>}
        <button type="button" onClick={() => setOpen(false)} aria-label="로그 콘솔 닫기" className={`${tab === "me" ? "" : "ml-auto "}rounded px-2 py-1 text-[#9aa09b] hover:text-white`}>닫기 ✕</button>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto p-3 leading-relaxed [word-break:break-all]">
        {tab === "me" ? (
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
      <div className="border-t border-[#1f2a24] px-3 py-1 text-[#5d6a63]">PIN과 비밀번호는 기록하지 않아요. 이 기기에서 한 일만 보여요.</div>
    </section>
  );
}
