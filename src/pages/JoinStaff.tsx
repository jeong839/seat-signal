import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function JoinStaff({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  return (
    <main className="grid min-h-screen place-items-center bg-[#0e1012] p-4 text-[#f1efe8] [word-break:keep-all]">
      <form
        className="w-full max-w-sm space-y-4 rounded-2xl bg-[#1d2124] p-6 ring-1 ring-[#2c3236]"
        onSubmit={async (e) => {
          e.preventDefault();
          const { data, error } = await supabase.rpc("join_staff", { p_code: code.trim() });
          if (error) setMsg("오류가 났어요. 잠시 뒤 다시 시도해 주세요.");
          else if (data === "ok") onDone();
          else setMsg(data === "locked" ? "여러 번 틀려서 30초 동안 막혀 있어요." : "직원 코드가 맞지 않아요.");
          setCode("");
        }}
      >
        <h1 className="text-lg font-bold">직원 인증</h1>
        <p className="text-sm text-[#9aa09b]">로그인은 됐어요. 카페에서 받은 직원 코드를 입력하면 좌석 화면으로 들어가요.</p>
        <label className="block text-sm">직원 코드
          <input required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 h-12 w-full rounded-xl bg-[#0e1012] px-3 ring-1 ring-[#4a5258] focus:outline-none focus:ring-2 focus:ring-[#ffb81c]" />
        </label>
        {msg && <p role="alert" className="text-sm text-[#ffb3ad]">{msg}</p>}
        <button type="submit" className="h-12 w-full rounded-xl bg-[#f1efe8] font-bold text-[#14171a]">확인</button>
        <button type="button" onClick={() => supabase.auth.signOut()} className="w-full text-sm text-[#9aa09b] underline">로그아웃</button>
      </form>
    </main>
  );
}
