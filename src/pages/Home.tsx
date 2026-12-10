import { useState } from "react";
import { ConfirmAllHolds, Lamp, LockNotice, SeatMap, StaffGate } from "../components/Chair";
import { useSeats } from "../lib/seats";

export default function Home() {
  const { free, chairs, limitMs, demo, minutes, unlocked } = useSeats();
  const [party, setParty] = useState(2);
  const ok = party <= free;
  const mins = `${minutes}분`;
  return (
    <div className="space-y-6">
      <div role="note" className="rounded-lg border border-[#ffb81c]/30 bg-[#ffb81c]/10 px-4 py-3 text-sm font-medium leading-relaxed text-[#ffd98a]">
        {mins} 이상 자리를 비우면 좌석이 자동으로 해제되고, 남겨 둔 소지품은 직원이 보관 바구니로 옮길 수 있어요.
      </div>

      <section className="grid gap-4 md:grid-cols-[1fr_1.1fr]">
        <div className="rounded-xl bg-[#0f0f12] p-5 ring-1 ring-[#27272a]">
          <h1 className="text-2xl font-bold tracking-tight">몇 분이세요?</h1>
          <div className="mt-3"><StaffGate>{null}</StaffGate></div>
          <LockNotice />
          <p className="mt-1 text-sm text-[#a1a1aa]">+와 −로 인원을 맞추면 앉을 수 있는지 바로 알려 드려요.</p>
          <div className="mt-5 flex items-center justify-between gap-3" role="group" aria-label="방문 인원">
            <button type="button" disabled={!unlocked} aria-label="한 명 줄이기" onClick={() => setParty((p) => Math.max(1, p - 1))} className="grid size-16 place-items-center disabled:cursor-not-allowed disabled:opacity-40 rounded-lg bg-[#27272a] text-3xl font-bold hover:bg-[#3f3f46] active:scale-95">−</button>
            <div className="text-center" aria-live="polite">
              <span className="text-6xl font-bold tabular-nums">{party}</span>
              <span className="ml-1 text-xl font-bold">명</span>
            </div>
            <button type="button" disabled={!unlocked} aria-label="한 명 늘리기" onClick={() => setParty((p) => Math.min(99, p + 1))} className="grid size-16 place-items-center disabled:cursor-not-allowed disabled:opacity-40 rounded-lg bg-[#fafafa] text-3xl font-bold text-[#09090b] active:scale-95">+</button>
          </div>
          <div className="mt-3 flex gap-2">
            {[1, 2, 4, 6].map((n) => (
              <button key={n} type="button" disabled={!unlocked} onClick={() => setParty(n)} className={`h-10 flex-1 rounded-lg text-sm font-bold disabled:cursor-not-allowed disabled:opacity-40 ${party === n ? "bg-[#fafafa] text-[#09090b]" : "bg-[#27272a] hover:bg-[#3f3f46]"}`}>{n}명</button>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-black p-5 text-center ring-1 ring-[#27272a]" aria-live="polite">
          <div className="text-sm font-semibold text-[#a1a1aa]">지금 앉을 수 있는 의자</div>
          <div className="flex items-baseline justify-center gap-2">
            <span className="text-[7.5rem] font-bold leading-none tabular-nums text-[#35d07f] [text-shadow:0_0_40px_#35d07f66]">{free}</span>
            <span className="text-2xl font-bold text-[#35d07f]">/ {chairs.length}석</span>
          </div>
          {ok ? (
            <p className="mt-3 text-lg font-bold text-[#35d07f]">{party}명 앉을 수 있어요</p>
          ) : (
            <p className="mt-3 text-lg font-bold text-[#ffb81c]">좌석이 부족해요. {party}명이 앉기에는 {party - free}석 모자라요.</p>
          )}
        </div>
      </section>

      <section aria-label="운영 규칙" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["green", "초록불", "비어 있어요. 바로 앉으세요."],
          ["red", "빨간불", "누가 앉아 있어요."],
          ["yellow", "노란불", `자리를 비웠어요. ${demo ? "10초" : `${minutes}분`} 안에 돌아오지 않으면 직원이 확인해요.`],
          ["hold", "파란불", "직원이 소지품을 확인하는 중이에요. 곧 빈자리가 돼요."],
        ].map(([s, t, d]) => (
          <div key={s} className="flex gap-3 rounded-lg bg-[#0f0f12] p-4 ring-1 ring-[#27272a]">
            <Lamp status={s as "green"} size={22} />
            <div><div className="font-bold">{t}</div><div className="text-sm text-[#a1a1aa]">{d}</div></div>
          </div>
        ))}
        <p className="rounded-lg bg-[#0f0f12] p-4 text-sm text-[#a1a1aa] ring-1 ring-[#27272a] sm:col-span-2 lg:col-span-4">
          직원이 확인한 뒤 소지품을 지정된 보관 바구니로 옮겨요. 돌아오시면 직원에게 말씀해 주세요. (제한 시간 {Math.round(limitMs / 1000) >= 60 ? `${limitMs / 60000}분` : `${limitMs / 1000}초`})
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-bold">매장 좌석도</h2>
        <div className="mb-3"><ConfirmAllHolds /></div>
        <SeatMap compact />
      </section>
    </div>
  );
}
