import { useEffect, useRef, useState } from "react";
import { ConfirmAllHolds, Lamp, AwayTimeControl, SeatCountControl, StaffGate } from "../components/Chair";
import { supabase } from "../lib/supabase";
import { fmtRemain, fmtTime, statusLabel, useSeats } from "../lib/seats";

function beep() {
  try {
    const ctx = new AudioContext();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
    setTimeout(() => ctx.close(), 800);
  } catch {
    /* 소리를 못 내는 기기 */
  }
}

function PinChange() {
  const { changePin, lock } = useSeats();
  const [o, setO] = useState("");
  const [n, setN] = useState("");
  const [msg, setMsg] = useState("");
  const inp = "h-10 w-32 rounded-lg bg-[#09090b] px-3 text-center tracking-widest ring-1 ring-[#3f3f46]";
  return (
    <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
      <h2 className="mb-2 font-bold">PIN 바꾸기</h2>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await changePin(o, n);
          setMsg(r || "PIN을 바꿨어요.");
          setO("");
          setN("");
        }}
      >
        <label className="text-sm">현재 PIN<input type="password" inputMode="numeric" value={o} onChange={(e) => setO(e.target.value)} className={`${inp} mt-1 block`} /></label>
        <label className="text-sm">새 PIN (숫자 4~8자리)<input type="password" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} className={`${inp} mt-1 block`} /></label>
        <button type="submit" className="h-10 rounded-lg bg-[#fafafa] px-4 text-sm font-bold text-[#09090b]">바꾸기</button>
        <button type="button" onClick={lock} className="h-10 rounded-lg bg-[#27272a] px-4 text-sm font-semibold">잠그기</button>
      </form>
      {msg && <p role="status" className="mt-2 text-sm text-[#a1a1aa]">{msg}</p>}
    </section>
  );
}

function CodeChange() {
  const { changeSignupCode } = useSeats();
  const [c, setC] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
      <h2 className="mb-1 font-bold">직원 가입 코드 바꾸기</h2>
      <p className="mb-2 text-xs text-[#a1a1aa]">새 직원이 가입할 때 입력하는 코드예요. 이미 가입한 직원은 그대로 쓸 수 있어요.</p>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await changeSignupCode(c);
          setMsg(r || "직원 코드를 바꿨어요. 직원에게만 알려 주세요.");
          if (!r) setC("");
        }}
      >
        <label className="text-sm">새 코드 (6자 이상)<input value={c} onChange={(e) => setC(e.target.value)} autoComplete="off" className="mt-1 block h-10 w-56 rounded-lg bg-[#09090b] px-3 ring-1 ring-[#3f3f46]" /></label>
        <button type="submit" className="h-10 rounded-lg bg-[#fafafa] px-4 text-sm font-bold text-[#09090b]">바꾸기</button>
      </form>
      {msg && <p role="status" className="mt-2 text-sm text-[#a1a1aa]">{msg}</p>}
    </section>
  );
}

function DeleteAccount() {
  const [sure, setSure] = useState(false);
  return (
    <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
      <h2 className="mb-1 font-bold">내 계정 삭제</h2>
      <p className="mb-2 text-xs text-[#a1a1aa]">내 이메일과 계정 정보가 지워지고 로그아웃돼요. 되돌릴 수 없어요. 좌석 데이터는 지워지지 않아요.</p>
      {!sure ? (
        <button type="button" onClick={() => setSure(true)} className="h-10 rounded-lg bg-[#3a1a18] px-4 text-sm font-bold text-[#ffb3ad]">계정 삭제</button>
      ) : (
        <div className="flex gap-2">
          <button type="button" onClick={async () => { await supabase.rpc("delete_my_account"); sessionStorage.clear(); await supabase.auth.signOut(); }} className="h-10 rounded-lg bg-[#f2564d] px-4 text-sm font-bold text-white">정말 삭제할래요</button>
          <button type="button" onClick={() => setSure(false)} className="h-10 rounded-lg bg-[#27272a] px-4 text-sm font-semibold">취소</button>
        </div>
      )}
    </section>
  );
}

export default function Staff() {
  const { chairs, logs, events, remainingMs, handleLog, handleAll, unlocked, requireConfirm, setRequireConfirm } = useSeats();
  const [sound, setSound] = useState(false);
  const seen = useRef<number | null>(null);
  const maxId = logs.reduce((m, l) => Math.max(m, l.id), 0);
  useEffect(() => {
    if (seen.current !== null && maxId > seen.current && sound) beep();
    seen.current = maxId;
  }, [maxId, sound]);
  const away = chairs.filter((c) => c.status === "yellow");
  const pending = logs.filter((l) => !l.handled_at);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">직원 화면</h1>
      <StaffGate>
        <AwayTimeControl />
        <SeatCountControl />
        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
          <input type="checkbox" className="size-5 accent-[#ffb81c]" checked={requireConfirm} onChange={(e) => setRequireConfirm(e.target.checked)} />
          <span><span className="font-bold">시간이 지나면 직원이 확인한 뒤 빈자리로 바꾸기</span><span className="block text-xs text-[#a1a1aa]">끄면 시간이 지나는 즉시 초록불이 돼요.</span></span>
        </label>
      </StaffGate>

      <ConfirmAllHolds />

      <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="font-bold">소지품 보관이 필요한 의자 <span className="text-[#ffb81c]">{pending.length}</span></h2>
          <button type="button" onClick={() => { setSound(!sound); if (!sound) beep(); }} aria-pressed={sound} className="ml-auto rounded-lg bg-[#27272a] px-3 py-2 text-sm font-semibold">{sound ? "알림음 켜짐" : "알림음 꺼짐"}</button>
          {pending.length > 0 && <button type="button" onClick={handleAll} disabled={!unlocked} className="rounded-lg bg-[#fafafa] px-3 py-2 text-sm font-bold text-[#09090b] disabled:opacity-40">전체 처리 완료</button>}
        </div>
        {!unlocked && <div className="mb-3"><StaffGate>{null}</StaffGate></div>}
        {pending.length === 0 ? (
          <p className="text-sm text-[#a1a1aa]">처리할 의자가 없어요.</p>
        ) : (
          <ul className="space-y-2">
            {pending.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-[#2a2314] p-3">
                <Lamp status="hold" size={16} />
                <span className="font-semibold">{l.message}</span>
                <span className="text-xs tabular-nums text-[#a1a1aa]">{fmtTime(l.created_at)}</span>
                <button type="button" onClick={() => handleLog(l.id)} disabled={!unlocked} className="ml-auto disabled:opacity-40 rounded-lg bg-[#fafafa] px-4 py-2 text-sm font-bold text-[#09090b]">처리 완료</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
        <h2 className="mb-2 font-bold">자리 비움 중인 의자 {away.length}</h2>
        {away.length === 0 ? (
          <p className="text-sm text-[#a1a1aa]">지금 자리를 비운 의자는 없어요.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {away.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-lg bg-[#09090b] p-3">
                <Lamp status="yellow" size={16} />
                <span className="font-semibold">{c.id}번 의자 · 테이블 {c.table_number}</span>
                <span className="ml-auto font-bold tabular-nums text-[#ffb81c]">{fmtRemain(remainingMs(c) ?? 0)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
        <h2 className="mb-2 font-bold">상태 이력</h2>
        {events.length === 0 ? (
          <p className="text-sm text-[#a1a1aa]">아직 이력이 없어요.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {events.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-x-3">
                <span className="tabular-nums text-[#a1a1aa]">{fmtTime(e.created_at)}</span>
                <span>{e.chair_id}번 의자 {e.reason}</span>
                <span className="text-[#a1a1aa]">{statusLabel[e.from_status]} → {statusLabel[e.to_status]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {unlocked && <PinChange />}
      {unlocked && <CodeChange />}
      <DeleteAccount />
    </div>
  );
}
