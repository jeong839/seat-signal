import { Link } from "react-router";

const wrap = "mx-auto min-h-screen max-w-2xl bg-[#0e1012] px-5 py-10 text-[#f1efe8] [word-break:keep-all] leading-[1.8]";
const h2 = "mt-8 mb-2 text-lg font-bold";

function Page({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className={wrap}>
      <Link to="/" className="text-sm text-[#9aa09b] underline">← 처음으로</Link>
      <h1 className="mt-4 text-2xl font-black tracking-tight">{title}</h1>
      <p className="mt-2 rounded-xl bg-[#2a2314] px-4 py-3 text-sm text-[#ffd98a]">졸업작품 시연용 예시 문서예요. 실제 매장에서 운영하기 전에 운영자 정보를 채우고 전문가의 확인을 받아야 해요.</p>
      {children}
      <p className="mt-10 text-sm text-[#9aa09b]">시행일: 2026년 12월 9일</p>
    </main>
  );
}

export function Terms() {
  return (
    <Page title="이용약관">
      <h2 className={h2}>1. 서비스</h2>
      <p>seat-signal은 카페 좌석의 빈자리·사용 중·자리 비움 상태를 보여 주고, 직원이 소지품을 확인하도록 돕는 서비스예요.</p>
      <h2 className={h2}>2. 가입과 계정</h2>
      <p>직원 코드를 받은 직원만 가입할 수 있어요. 계정과 비밀번호, 직원 PIN은 본인이 관리하고 다른 사람에게 알려 주면 안 돼요.</p>
      <h2 className={h2}>3. 하면 안 되는 일</h2>
      <ul className="list-disc pl-5">
        <li>다른 사람의 계정이나 코드를 허락 없이 쓰는 일</li>
        <li>자기 자리를 부당하게 빈자리로 바꾸거나 제한 시간을 바꾸는 일</li>
        <li>서비스를 일부러 멈추게 하거나 보안을 뚫으려는 일</li>
      </ul>
      <h2 className={h2}>4. 서비스의 한계</h2>
      <p>센서나 네트워크 문제로 좌석 상태가 실제와 다를 수 있어요. 소지품 분실이나 자리 분쟁에 대해 서비스가 책임지지 않아요. 직원이 현장에서 확인해야 해요.</p>
      <h2 className={h2}>5. 이용 제한과 탈퇴</h2>
      <p>약관을 어기면 계정을 막을 수 있어요. 탈퇴는 직원 화면 맨 아래의 계정 삭제에서 언제든 할 수 있어요.</p>
      <h2 className={h2}>6. 문의</h2>
      <p>운영자: (예시) 홍길동 · 이메일: (예시) admin@example.com</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="개인정보 처리방침">
      <h2 className={h2}>1. 받는 정보</h2>
      <ul className="list-disc pl-5">
        <li>가입할 때: 이메일 주소, 비밀번호(암호화되어 저장). 구글로 가입하면 구글 계정의 이메일과 이름</li>
        <li>사용할 때: 로그인 시각 같은 접속 기록, 직원이 처리한 좌석 이력(어떤 의자가 언제 바뀌었는지)</li>
      </ul>
      <h2 className={h2}>2. 쓰는 목적</h2>
      <p>직원 확인, 로그인 유지, 부정 사용 방지에만 써요. 광고나 판매에는 쓰지 않아요.</p>
      <h2 className={h2}>3. 보관 기간</h2>
      <p>계정을 삭제할 때까지 보관하고, 삭제하면 바로 지워요. 직원 화면 맨 아래의 계정 삭제에서 직접 지울 수 있어요.</p>
      <h2 className={h2}>4. 맡기는 곳</h2>
      <ul className="list-disc pl-5">
        <li>Supabase: 계정과 좌석 데이터 저장 (서버 위치: 서울)</li>
        <li>Vercel: 웹사이트 제공</li>
        <li>Google: 구글 로그인을 쓸 때 본인 확인</li>
      </ul>
      <h2 className={h2}>5. 이용자의 권리</h2>
      <p>본인 정보를 보고, 고치고, 지우도록 요청할 수 있어요. 아래 문의처로 연락해 주세요.</p>
      <h2 className={h2}>6. 이 기기에만 남는 기록</h2>
      <p>로그 콘솔의 클릭 기록은 이 브라우저에만 저장돼요. 서버로 보내지 않아요. 탭을 닫으면 지워져요.</p>
      <h2 className={h2}>7. 문의</h2>
      <p>개인정보 담당: (예시) 홍길동 · 이메일: (예시) admin@example.com</p>
    </Page>
  );
}
