import { NavLink, Outlet, ScrollRestoration } from "react-router";
import { SeatsProvider, useSeats } from "./lib/seats";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configured, supabase } from "./lib/supabase";
import Login from "./pages/Login";
import JoinStaff from "./pages/JoinStaff";
import LogConsole from "./components/LogConsole";
import { startActivityLog } from "./lib/activity";
import { Lamp } from "./components/Chair";

const tabs = [
  { to: "/", label: "입구 키오스크", end: true },
  { to: "/simulator", label: "의자 시뮬레이터" },
  { to: "/staff", label: "직원" },
];

function Shell() {
  const { ready, error, demo, minutes, setDemo, unlocked, lock } = useSeats();
  return (
    <div className="min-h-screen bg-[#0e1012] text-[#f1efe8] [word-break:keep-all]">
      <header className="sticky top-0 z-10 border-b border-[#2c3236] bg-[#14171a]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2 font-black tracking-tight">
            <span className="flex gap-1"><Lamp status="green" size={10} /><Lamp status="yellow" size={10} /><Lamp status="red" size={10} /></span>
            seat-signal
          </div>
          <nav className="flex gap-1 text-sm" aria-label="화면 이동">
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `rounded-lg px-3 py-2 font-semibold ${isActive ? "bg-[#f1efe8] text-[#14171a]" : "text-[#9aa09b] hover:text-white"}`}>
                {t.label}
              </NavLink>
            ))}
          </nav>
          {unlocked && <button type="button" onClick={lock} className="ml-auto rounded-lg bg-[#ffb81c] px-3 py-2 text-sm font-bold text-[#14171a]">지금 잠그기</button>}
          <button type="button" onClick={() => { sessionStorage.removeItem("staff-pin"); supabase.auth.signOut(); }} className={`${unlocked ? "" : "ml-auto "}rounded-lg bg-[#2a3034] px-3 py-2 text-sm font-semibold hover:bg-[#343b40]`}>로그아웃</button>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="size-5 accent-[#ffb81c]" checked={demo} disabled={!unlocked} title={unlocked ? undefined : "직원 PIN을 입력하면 바꿀 수 있어요"} onChange={(e) => setDemo(e.target.checked)} />
            시연 모드 <span className="text-[#9aa09b]">({demo ? "10초" : `${minutes}분`})</span>
          </label>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-6">
        {error && <p role="alert" className="mb-4 rounded-xl bg-[#3a1a18] px-4 py-3 text-sm text-[#ffb3ad]">{error}</p>}
        {ready ? <Outlet /> : !error && <p className="py-20 text-center text-[#9aa09b]">좌석 정보를 불러오는 중이에요…</p>}
        <footer className="mt-10 flex gap-4 border-t border-[#2c3236] pt-4 text-xs text-[#9aa09b]">
          <a href="/terms" target="_blank" rel="noreferrer" className="underline">이용약관</a>
          <a href="/privacy" target="_blank" rel="noreferrer" className="underline">개인정보 처리방침</a>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  if (!configured)
    return (
      <main className="grid min-h-screen place-items-center bg-[#0e1012] p-6 text-center text-[#f1efe8]">
        <div>
          <h1 className="text-xl font-bold">연결 설정이 비어 있어요</h1>
          <p className="mt-2 text-[#9aa09b]">VITE_SUPABASE_URL과 VITE_SUPABASE_ANON_KEY를 환경 변수에 넣어 주세요.</p>
        </div>
      </main>
    );
  return <Gate />;
}

startActivityLog();

function Gate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <div className="min-h-screen bg-[#0e1012]" />;
  if (!session) return <Login />;
  return <StaffCheck />;
}

function StaffCheck() {
  const [member, setMember] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.rpc("is_staff").then(({ data }) => setMember(data === true));
  }, []);
  if (member === null) return <div className="min-h-screen bg-[#0e1012]" />;
  if (!member) return <JoinStaff onDone={() => setMember(true)} />;
  return (
    <SeatsProvider>
      <Shell />
      <LogConsole />
      <ScrollRestoration />
    </SeatsProvider>
  );
}
