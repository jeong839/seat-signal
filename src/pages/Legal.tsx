import { Link } from "react-router";

const wrap = "mx-auto min-h-screen max-w-2xl bg-[#0e1012] px-5 py-10 text-[#f1efe8] [word-break:keep-all] leading-[1.8]";
const h2 = "mt-8 mb-2 text-lg font-bold";
const th = "border border-[#2c3236] bg-[#1d2124] px-3 py-2 text-left font-semibold";
const td = "border border-[#2c3236] px-3 py-2 align-top";

function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className={wrap}>
      <Link to="/" className="text-sm text-[#9aa09b] underline">← 처음으로</Link>
      <h1 className="mt-4 text-2xl font-black tracking-tight">{title}</h1>
      {children}
      <p className="mt-10 text-sm text-[#9aa09b]">공고일자·시행일자: 2026년 12월 9일</p>
    </main>
  );
}

export function Terms() {
  return (
    <Page title="이용약관">
      <h2 className={h2}>제1조 (목적)</h2>
      <p>이 약관은 seat-signal(이하 "서비스")의 이용 조건과 운영자·이용자의 권리와 의무를 정하는 것을 목적으로 해요.</p>
      <h2 className={h2}>제2조 (서비스의 내용)</h2>
      <p>카페 좌석의 빈자리·사용 중·자리 비움 상태를 보여 주고, 직원이 소지품을 확인하도록 돕는 서비스예요.</p>
      <h2 className={h2}>제3조 (가입과 계정 관리)</h2>
      <ol className="list-decimal pl-5">
        <li>직원 코드를 받은 만 14세 이상의 직원만 가입할 수 있어요.</li>
        <li>이용자는 계정, 비밀번호, 직원 PIN을 직접 관리해야 하며 다른 사람에게 알려 주거나 빌려주면 안 돼요.</li>
        <li>이용자는 가입할 때 이 약관과 개인정보 처리방침에 동의해야 해요.</li>
      </ol>
      <h2 className={h2}>제4조 (금지 행위)</h2>
      <ul className="list-disc pl-5">
        <li>다른 사람의 계정이나 코드를 허락 없이 쓰는 일</li>
        <li>좌석 상태나 제한 시간을 부당하게 바꾸는 일</li>
        <li>서비스를 일부러 멈추게 하거나 보안 장치를 뚫으려는 일</li>
      </ul>
      <h2 className={h2}>제5조 (서비스의 한계와 책임)</h2>
      <p>센서나 네트워크 문제로 좌석 상태가 실제와 다를 수 있어요. 운영자는 천재지변이나 통신 장애 같은 불가피한 사유로 인한 서비스 중단, 소지품 분실, 자리 분쟁에 대해 고의 또는 중대한 과실이 없는 한 책임을 지지 않아요. 직원이 현장에서 직접 확인해야 해요.</p>
      <h2 className={h2}>제6조 (이용 제한과 탈퇴)</h2>
      <p>운영자는 제4조를 어긴 이용자의 계정을 제한할 수 있어요. 이용자는 직원 화면 맨 아래의 "내 계정 삭제"에서 언제든 탈퇴할 수 있어요. 탈퇴하면 개인정보는 「개인정보 보호법」 제21조에 따라 지체 없이 파기해요.</p>
      <h2 className={h2}>제7조 (약관의 변경)</h2>
      <p>약관을 바꾸면 시행일 이전에 이 화면에 알려요. 이용자에게 불리한 변경은 시행 7일 전까지 알려요.</p>
      <h2 className={h2}>제8조 (관련 법령과 분쟁)</h2>
      <p>이 약관에 없는 내용은 「약관의 규제에 관한 법률」, 「개인정보 보호법」 등 관련 법령과 상관례를 따라요. 분쟁이 생기면 대한민국 법을 적용해요.</p>
      <h2 className={h2}>제9조 (운영자와 문의)</h2>
      <p>운영자: 정○○ (실명 입력) · 이메일: (이메일 입력)</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="개인정보 처리방침">
      <p className="mt-3">seat-signal(이하 "서비스")은 「개인정보 보호법」 제30조에 따라 이용자의 개인정보를 어떻게 처리하는지 아래와 같이 알려요.</p>

      <h2 className={h2}>제1조 (처리 목적과 근거)</h2>
      <p>아래 목적으로만 처리하고, 목적이 바뀌면 「개인정보 보호법」 제18조에 따라 따로 동의를 받아요. 처리 근거는 같은 법 제15조제1항제1호(정보주체의 동의)예요.</p>
      <ul className="list-disc pl-5">
        <li>직원 가입 확인과 로그인 유지</li>
        <li>직원 권한 관리와 부정 사용 방지</li>
        <li>직원이 처리한 좌석 이력 관리</li>
      </ul>

      <h2 className={h2}>제2조 (처리하는 항목과 보유 기간)</h2>
      <div className="overflow-x-auto"><table className="w-full border-collapse text-sm">
        <thead><tr><th className={th}>구분</th><th className={th}>항목</th><th className={th}>보유 기간</th></tr></thead>
        <tbody>
          <tr><td className={td}>이메일 가입 (필수)</td><td className={td}>이메일 주소, 비밀번호(암호화하여 저장)</td><td className={td}>계정 삭제(탈퇴) 때까지</td></tr>
          <tr><td className={td}>구글 로그인 (필수)</td><td className={td}>구글 계정의 이메일 주소, 이름</td><td className={td}>계정 삭제(탈퇴) 때까지</td></tr>
          <tr><td className={td}>이용 중 자동 생성</td><td className={td}>로그인 시각 등 접속 기록</td><td className={td}>계정 삭제(탈퇴) 때까지</td></tr>
        </tbody>
      </table></div>
      <p className="mt-2 text-sm text-[#9aa09b]">좌석 이력은 어떤 의자가 언제 바뀌었는지만 담고, 이용자를 식별하는 정보는 담지 않아요.</p>

      <h2 className={h2}>제3조 (파기 절차와 방법)</h2>
      <ul className="list-disc pl-5">
        <li>보유 기간이 끝나거나 처리 목적을 이루면 「개인정보 보호법」 제21조에 따라 지체 없이 파기해요.</li>
        <li>절차: 이용자가 "내 계정 삭제"를 누르면 계정과 연결된 정보가 즉시 삭제돼요.</li>
        <li>방법: 전자적 파일은 복구·재생할 수 없는 방법으로 영구 삭제해요.</li>
        <li>다른 법령에 따라 보존해야 하는 개인정보는 현재 없어요.</li>
      </ul>

      <h2 className={h2}>제4조 (제3자 제공)</h2>
      <p>법률에 특별한 규정이 있거나 법령상 의무를 지키기 위한 경우가 아니면 이용자의 개인정보를 제3자에게 제공하지 않아요(제17조).</p>

      <h2 className={h2}>제5조 (처리 위탁과 외부 서비스)</h2>
      <p>서비스 운영을 위해 「개인정보 보호법」 제26조에 따라 아래와 같이 처리를 맡기고 있어요.</p>
      <div className="overflow-x-auto"><table className="w-full border-collapse text-sm">
        <thead><tr><th className={th}>맡은 곳</th><th className={th}>맡긴 일</th></tr></thead>
        <tbody>
          <tr><td className={td}>Supabase</td><td className={td}>계정 정보와 좌석 데이터 저장, 로그인 처리 (서버 위치: 대한민국 서울)</td></tr>
          <tr><td className={td}>Vercel</td><td className={td}>웹사이트 제공 (접속 과정에서 IP 주소 등이 처리될 수 있어요)</td></tr>
          <tr><td className={td}>Google</td><td className={td}>이용자가 "Google로 계속하기"를 선택했을 때 본인 확인</td></tr>
        </tbody>
      </table></div>
      <p className="mt-2 text-sm text-[#9aa09b]">위탁받은 곳이 개인정보를 안전하게 처리하는지 제26조제4항에 따라 관리·감독해요. 위탁 내용이 바뀌면 이 문서에 알려요. Vercel과 Google은 해외에서 서비스를 운영할 수 있어요(제28조의8 국외 이전).</p>

      <h2 className={h2}>제6조 (정보주체의 권리와 행사 방법)</h2>
      <p>이용자는 언제든 아래 권리를 행사할 수 있어요.</p>
      <ul className="list-disc pl-5">
        <li>개인정보 열람 요구 (제35조)</li>
        <li>정정·삭제 요구 (제36조)</li>
        <li>처리 정지 요구와 동의 철회 (제37조)</li>
      </ul>
      <p>삭제와 동의 철회는 직원 화면 맨 아래 "내 계정 삭제"에서 직접 할 수 있고, 나머지는 제9조의 연락처로 요청하면 돼요. 대리인을 통한 요청도 가능해요(제38조). 요청을 받으면 지체 없이 조치하고 결과를 알려요. 만 14세 미만 아동은 가입할 수 없어요(제22조의2).</p>

      <h2 className={h2}>제7조 (안전성 확보 조치)</h2>
      <p>「개인정보 보호법」 제29조에 따라 아래 조치를 하고 있어요.</p>
      <ul className="list-disc pl-5">
        <li>비밀번호와 직원 PIN은 되돌릴 수 없게 암호화해서 저장해요.</li>
        <li>직원 인증을 마친 사람만 좌석 데이터에 접근할 수 있어요. 로그인하지 않으면 읽지도 바꾸지도 못해요.</li>
        <li>전송 구간은 HTTPS로 암호화해요.</li>
        <li>코드를 반복해서 틀리면 일정 시간 동안 시도를 막아요.</li>
      </ul>
      <p>개인정보가 유출된 사실을 알게 되면 제34조에 따라 지체 없이 이용자에게 알리고 관계 기관에 신고해요.</p>

      <h2 className={h2}>제8조 (자동 수집 장치와 이 기기에만 남는 기록)</h2>
      <ul className="list-disc pl-5">
        <li>로그인 상태를 유지하려고 브라우저 저장소(로컬 저장소)를 써요. 쿠키 목적의 광고·추적 장치는 쓰지 않아요.</li>
        <li>브라우저 설정에서 저장소를 지우면 로그아웃돼요. 다시 로그인하면 돼요.</li>
        <li>로그 콘솔의 클릭 기록은 이 브라우저에만 저장되고 서버로 보내지 않아요. 탭을 닫으면 지워져요.</li>
      </ul>

      <h2 className={h2}>제9조 (개인정보 보호책임자)</h2>
      <p>「개인정보 보호법」 제31조에 따라 아래 사람이 개인정보 처리와 불만 처리를 맡아요.</p>
      <p>개인정보 보호책임자: 정○○ (실명 입력) · 이메일: (이메일 입력)</p>
      <p className="text-sm text-[#9aa09b]">권리 침해에 대한 도움이 필요하면 아래 기관에도 문의할 수 있어요: 개인정보침해신고센터 (국번 없이 118), 개인정보분쟁조정위원회 (국번 없이 1833-6972).</p>

      <h2 className={h2}>제10조 (처리방침의 변경)</h2>
      <p>내용이 바뀌면 시행일 7일 전부터 이 화면에 알려요. 이용자 권리에 중대한 변경이면 30일 전부터 알려요.</p>
    </Page>
  );
}
