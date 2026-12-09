import { useState } from "react";
import { Link } from "react-router";
import { supabase } from "../lib/supabase";
import { Lamp } from "../components/Chair";

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [agree, setAgree] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "up" && !agree) {
      setMsg("이용약관과 개인정보 처리방침에 동의해 주세요.");
      return;
    }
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

  const google = async () => {
    if (!agree) {
      setMsg("이용약관과 개인정보 처리방침에 동의해 주세요.");
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
    if (error) setMsg("구글 로그인을 쓸 수 없어요. 이메일로 로그인해 주세요.");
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
        <label className="flex items-start gap-2 text-xs text-[#9aa09b]">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 size-4 accent-[#ffb81c]" />
          <span>
            <Link to="/terms" target="_blank" className="underline">이용약관</Link>과 <Link to="/privacy" target="_blank" className="underline">개인정보 처리방침</Link>에 동의해요{mode === "in" ? " (구글 로그인에 필요해요)" : ""}.
          </span>
        </label>
        {msg && <p role="alert" className="text-sm text-[#ffb3ad]">{msg}</p>}
        <button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-[#f1efe8] font-bold text-[#14171a] disabled:opacity-50">{mode === "in" ? "로그인" : "가입하기"}</button>
        <button type="button" onClick={google} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a3034] font-bold hover:bg-[#343b40]">
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
          Google로 계속하기
        </button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }} className="w-full text-sm text-[#9aa09b] underline">
          {mode === "in" ? "처음이세요? 직원 코드로 가입" : "이미 계정이 있어요"}
        </button>
      </form>
    </main>
  );
}
