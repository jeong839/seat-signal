import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Lamp } from "../components/Chair";

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg("이메일 또는 비밀번호가 맞지 않아요.");
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { staff_code: code } } });
      if (error) {
        const m = error.message.toLowerCase();
        if (m.includes("database error") || m.includes("staff")) setMsg("직원 코드가 맞지 않아요. 카페에서 받은 코드를 확인해 주세요.");
        else if (m.includes("registered")) setMsg("이미 가입한 이메일이에요. 로그인해 주세요.");
        else if (m.includes("password")) setMsg("비밀번호는 6자 이상이어야 해요.");
        else if (m.includes("valid") || m.includes("email")) setMsg("이메일 주소를 다시 확인해 주세요.");
        else setMsg("가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
      }
    }
    setBusy(false);
  };

  const field = "mt-1 h-12 w-full rounded-xl bg-[#0e1012] px-3 ring-1 ring-[#4a5258] focus:outline-none focus:ring-2 focus:ring-[#ffb81c]";
  return (
    <main className="grid min-h-screen place-items-center bg-[#0e1012] p-4 text-[#f1efe8] [word-break:keep-all]">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl bg-[#1d2124] p-6 ring-1 ring-[#2c3236]">
        <div className="flex items-center gap-2 text-xl font-black tracking-tight">
          <span className="flex gap-1"><Lamp status="green" size={12} /><Lamp status="yellow" size={12} /><Lamp status="red" size={12} /></span>
          seat-signal
        </div>
        <h1 className="text-lg font-bold">{mode === "in" ? "로그인" : "직원 가입"}</h1>
        <label className="block text-sm">이메일<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></label>
        <label className="block text-sm">비밀번호 (6자 이상)<input type="password" required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={field} /></label>
        {mode === "up" && (
          <label className="block text-sm">직원 코드<input required autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} className={field} /></label>
        )}
        {msg && <p role="alert" className="text-sm text-[#ffb3ad]">{msg}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-[#f1efe8] font-bold text-[#14171a] disabled:opacity-50">{mode === "in" ? "로그인" : "가입하기"}</button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }} className="w-full text-sm text-[#9aa09b] underline">
          {mode === "in" ? "처음이세요? 직원 코드로 가입" : "이미 계정이 있어요"}
        </button>
      </form>
    </main>
  );
}
