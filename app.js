/* =========================================================
   AI Invite Hub — app.js
   Vanilla JS. Works in two modes:
   1) demo mode  : localStorage only (no keys configured)
   2) Supabase   : set supabaseUrl + supabaseAnonKey in config.js
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     Config
     --------------------------------------------------------- */
  const CFG = window.SITE_CONFIG || {};
  const SB = {
    url: (CFG.supabaseUrl || '').replace(/\/+$/, ''),
    key: CFG.supabaseAnonKey || '',
    get enabled() { return Boolean(this.url && this.key); }
  };

  const LS = {
    lang: 'aiinvites.lang.v1',
    mine: 'aiinvites.submitted.v1',
    claims: 'aiinvites.claims.v1',
    overrides: 'aiinvites.overrides.v1',
    recent: 'aiinvites.recent.v1'
  };

  // Two reports hide an invite only when writes actually reach the shared
  // backend; a visitor working from the local pool sees it leave at once.
  const reportThreshold = () => (remoteReady() ? 2 : 1);
  const RATE = { minGapMs: 15 * 1000, maxPerHour: 6 };

  /* ---------------------------------------------------------
     UI dictionary
     --------------------------------------------------------- */
  const HTML_KEYS = new Set(['heroTitle', 'heroCardFoot']);

  const UI = {
    ko: {
      title: 'AI 초대장 허브 · AI Invite Hub',
      skip: '본문으로 건너뛰기',
      brand: 'AI 초대장 허브',
      brandSub: 'Invite Hub',
      shareCta: '초대장 공유',
      eyebrow: '커뮤니티가 모은 초대장',
      heroTitle: 'AI 비서 초대장,<br />한곳에서 나누고 받기',
      heroSub: '피클, 뮤즈, 부이, 키링, 팔리, 인스팅트, 큐의 초대 링크와 코드를 모아 둡니다. 로그인 없이, 무료로.',
      heroCta: '내 초대장 공유하기',
      heroCta2: '이용 방법 보기',
      trust1: '로그인 불필요',
      trust2: '개인정보 수집 없음',
      trust3: '등록한 그대로 표시',
      mockName1: '피클', mockName2: '뮤즈', mockName3: '팔리',
      mockChip: '복사',
      heroCardFoot: '지금 공유된 초대장 <b>{n}</b>개',
      howTitle: '이렇게 사용해요',
      how1t: '서비스 고르기',
      how1d: '초대 방식(링크·코드)과 가입 조건을 확인하세요. 지역 제한이나 인증 방식이 서비스마다 다릅니다.',
      how2t: '복사해서 입력',
      how2d: '링크는 열기만 하면 되고, 코드는 해당 서비스의 설정·가입 화면에서 입력합니다.',
      how3t: '다 썼으면 알려주기',
      how3d: '사용 완료를 눌러 주면 다른 사람이 헛걸음하지 않습니다. 초대장은 한 번 쓰면 돌아오지 않는 경우가 많아요.',
      noticeTitle: '알아두세요',
      noticeBody: '이 사이트는 각 서비스의 공식 페이지가 아닙니다. 링크의 유효성과 남은 수량은 보장하지 않으며, 공유자가 등록한 내용을 그대로 보여 줍니다. 비밀번호·인증번호·전화번호·이메일 같은 개인정보는 절대 입력하지 마세요.',
      footer1: '커뮤니티가 만든 비공식 초대장 허브 · Community-run, unofficial invite hub',
      footer2: '각 상표와 서비스는 해당 회사의 자산입니다. 초대 혜택과 조건은 서비스에서 직접 확인하세요.',
      shareTitle: '초대장 공유하기',
      shareSub: '가지고 있는 초대 링크나 코드를 나눠 주세요. 개인정보는 넣지 않아도 됩니다.',
      fService: '서비스',
      fKind: '초대 종류',
      fKindLink: '링크',
      fKindCode: '코드',
      fLink: '초대 링크',
      fLinkPh: 'https://',
      fValueHint: '공유자가 준 링크를 그대로 붙여 주세요.',
      fCode: '코드',
      fCodePh: 'ABC123',
      fCodeHint: '링크에 코드가 들어 있으면 비워 두어도 자동으로 채워집니다.',
      fRemaining: '남은 수량',
      optional: '(선택)',
      fNote: '한 줄 메모',
      fNotePh: '예: 가입 후 설정에서 입력',
      formPrivacy: '등록한 내용은 누구나 볼 수 있어요. 전화번호·이메일·비밀번호는 절대 넣지 마세요.',
      cancel: '취소',
      submit: '공유하기',
      confirmTitle: '사용 완료로 표시할까요?',
      confirmBody: '이 초대장은 목록에서 숨겨집니다. 남은 수량이 있다면 코드를 다시 공유해 주세요.',
      confirmOk: '사용 완료',
      all: '전체',
      resultCount: '초대장 {n}개',
      poolTitle: '초대장',
      poolAdd: '+ 공유',
      emptyPoolTitle: '아직 등록된 초대장이 없어요',
      emptyPoolSub: '가지고 계신 링크를 첫 번째로 공유해 주세요',
      emptyPoolBtn: '초대장 공유하기',
      copy: '복사',
      open: '열기',
      report: '다 썼어요',
      claimedChip: '내가 받음',
      undo: '취소',
      remainingChip: '{n}장 남음',
      lastOne: '마지막 1장',
      unknownRemaining: '수량 미표시',
      codePill: '코드',
      linkPill: '링크',
      badgeLink: '링크',
      badgeCode: '코드',
      badgeBoth: '링크 · 코드',
      newPill: '새 초대장',
      noteLabel: '참고',
      toastCopied: '복사했어요. 서비스에서 붙여넣어 주세요.',
      toastCopiedCode: '코드 {code}를 복사했어요.',
      toastClaimed: '초대장을 받은 것으로 표시했어요.',
      toastUnclaimed: '표시를 되돌렸어요.',
      toastReported: '사용 완료로 표시했어요. 고맙습니다!',
      toastShared: '초대장을 공유했어요. 고맙습니다!',
      toastSharedPending: '공유했어요. 확인 후 목록에 반영됩니다.',
      toastDup: '이미 등록된 초대장이에요.',
      errRequired: '서비스와 초대 내용을 입력해 주세요.',
      errUrl: '링크 형식을 확인해 주세요. https:// 로 시작하는 주소여야 합니다.',
      errCode: '코드에 쓸 수 없는 문자가 있어요. 영문·숫자·하이픈만 넣어 주세요.',
      errDup: '이미 등록된 초대장이에요. 다른 링크나 코드를 넣어 주세요.',
      errRate: '잠시 후 다시 시도해 주세요. 짧은 시간에 너무 많이 등록했어요.',
      errPrivacy: '메모에 전화번호나 이메일로 보이는 내용이 있어요. 개인정보는 빼주세요.',
      errGeneric: '등록하지 못했어요. 잠시 후 다시 시도해 주세요.',
      warnDomain: '{service} 공식 링크 형식과 달라 보여요. 그래도 등록할까요?',
      warnConfirm: '그래도 등록하기',
      claimA11y: '이 초대장을 받은 것으로 표시',
      copyA11y: '초대장 복사',
      openA11y: '새 창에서 초대 링크 열기',
      reportA11y: '사용 완료 신고',
      remainingA11y: '남은 수량'
    },
    en: {
      title: 'AI Invite Hub · AI 초대장 허브',
      skip: 'Skip to content',
      brand: 'AI Invite Hub',
      brandSub: 'Community pool',
      shareCta: 'Share invite',
      eyebrow: 'Invites gathered by the community',
      heroTitle: 'AI assistant invites,<br />shared in one place',
      heroSub: 'Community-shared invite links and codes for Pickle, Muse, Vooy, Keyring, Pally, Instinct and Cue. No sign-in, no fees.',
      heroCta: 'Share my invite',
      heroCta2: 'How it works',
      trust1: 'No sign-in',
      trust2: 'No personal data',
      trust3: 'Shown as submitted',
      mockName1: 'Pickle', mockName2: 'Muse', mockName3: 'Pally',
      mockChip: 'Copy',
      heroCardFoot: 'Invites shared right now: <b>{n}</b>',
      howTitle: 'How to use it',
      how1t: 'Pick a service',
      how1d: 'Check the invite type (link or code) and the sign-up conditions. Region limits and verification differ between services.',
      how2t: 'Copy and paste',
      how2d: 'A link just needs opening; a code goes into the service’s sign-up or settings screen.',
      how3t: 'Report when it’s used',
      how3d: 'Marking an invite used keeps the next person from wasting a trip. Many invites never come back once used.',
      noticeTitle: 'Good to know',
      noticeBody: 'This site is not an official page of any service. We cannot guarantee that a link works or that its count is accurate; entries are shown exactly as submitted. Never enter passwords, verification codes, phone numbers or email addresses here.',
      footer1: 'Community-run, unofficial invite hub',
      footer2: 'All trademarks and services belong to their owners. Confirm invite benefits and terms inside each service.',
      shareTitle: 'Share an invite',
      shareSub: 'Pass along the invite link or code you have. No personal details needed.',
      fService: 'Service',
      fKind: 'Invite type',
      fKindLink: 'Link',
      fKindCode: 'Code',
      fLink: 'Invite link',
      fLinkPh: 'https://',
      fValueHint: 'Paste the link exactly as the sharer gave it.',
      fCode: 'Code',
      fCodePh: 'ABC123',
      fCodeHint: 'If the link carries a code, this fills in automatically.',
      fRemaining: 'Remaining',
      optional: '(optional)',
      fNote: 'Short note',
      fNotePh: 'e.g. redeem in Settings after sign-up',
      formPrivacy: 'Everything you post is public. Never include phone numbers, email addresses or passwords.',
      cancel: 'Cancel',
      submit: 'Share',
      confirmTitle: 'Mark this invite as used up?',
      confirmBody: 'It will be hidden from the list. If you still have slots left, please share the code again.',
      confirmOk: 'Mark used',
      all: 'All',
      resultCount: '{n} invite(s)',
      poolTitle: 'Invites',
      poolAdd: '+ Share',
      emptyPoolTitle: 'No invites here yet',
      emptyPoolSub: 'Be the first to share a link you have',
      emptyPoolBtn: 'Share an invite',
      copy: 'Copy',
      open: 'Open',
      report: 'Used up',
      claimedChip: 'Mine',
      undo: 'Undo',
      remainingChip: '{n} left',
      lastOne: 'Last one',
      unknownRemaining: 'Count not given',
      codePill: 'Code',
      linkPill: 'Link',
      badgeLink: 'Link',
      badgeCode: 'Code',
      badgeBoth: 'Link + code',
      newPill: 'New',
      noteLabel: 'Note',
      toastCopied: 'Copied. Paste it into the service.',
      toastCopiedCode: 'Code {code} copied.',
      toastClaimed: 'Marked as your invite.',
      toastUnclaimed: 'Mark removed.',
      toastReported: 'Marked as used up. Thank you!',
      toastShared: 'Invite shared. Thank you!',
      toastSharedPending: 'Shared. It will appear after review.',
      toastDup: 'This invite is already listed.',
      errRequired: 'Choose a service and enter the invite.',
      errUrl: 'Check the link. It should start with https:// and include a domain.',
      errCode: 'That code has characters we can’t accept. Use letters, numbers and hyphens only.',
      errDup: 'This invite is already listed. Add a different link or code.',
      errRate: 'Please wait a moment. Too many submissions in a short time.',
      errPrivacy: 'Your note looks like it contains a phone number or email. Please remove it.',
      errGeneric: 'Could not share it. Please try again shortly.',
      warnDomain: 'This does not look like an official {service} link. Share it anyway?',
      warnConfirm: 'Share anyway',
      claimA11y: 'Mark this invite as claimed',
      copyA11y: 'Copy invite',
      openA11y: 'Open invite link in a new window',
      reportA11y: 'Report invite as used up',
      remainingA11y: 'Remaining count'
    }
  };

  /* ---------------------------------------------------------
     Service catalogue
     --------------------------------------------------------- */
  const SERVICES = [
    {
      id: 'pickle',
      name: { ko: '피클', en: 'Pickle' },
      en: 'Pickle',
      mark: 'P',
      color: '#0f766e',
      site: 'https://pickle.com',
      tag: { ko: '시킨 일을 실제로 처리하는 개인 AI 비서', en: 'A personal assistant that actually gets things done' },
      desc: {
        ko: '앱을 설치하고 말로 부탁하면 메일 확인·정리, 이벤트·체험단 응모, 일정과 마감 알림, 영상 규격 변환과 업로드까지 대신 처리합니다. 구독료 없이 무료로 쓸 수 있고, 하루 사용량 한도는 매일 새벽 4시에 다시 채워집니다.',
        en: 'Install the app, ask in plain words, and it handles inbox checks, event and sample applications, schedule and deadline reminders, video conversion and uploads. Free with no subscription; the daily usage limit refills at 4 a.m. every day.'
      },
      note: {
        ko: '앱 설치 후 번호 인증까지 가입을 마쳐야 초대 혜택이 들어갑니다. 가입이 끝나면 나와 초대한 사람 모두 하루 사용량을 0%로 되돌리는 전체 초기화 티켓을 받습니다. 지급 여부는 앱 [내 피클] → [일일 사용량 한도]에서 확인하세요.',
        en: 'The reward counts only after you install and finish sign-up with phone verification. Both you and the inviter then get a full-reset ticket that sets the day’s usage back to 0%. Check it in the app under My Pickle → Daily usage limit.'
      },
      linkRe: /^https?:\/\/(www\.)?pickle\.com\/i\/[A-Za-z0-9]{6,32}\/?$/,
      codeRe: /^[A-Z0-9]{6,24}$/,
      codeFromLink: (u) => (u.match(/\/i\/([A-Za-z0-9]{6,32})/) || [])[1] || ''
    },
    {
      id: 'muse',
      name: { ko: '뮤즈', en: 'Muse' },
      en: 'Muse by Meta',
      mark: 'M',
      color: '#4f46e5',
      site: 'https://muse.ai/join',
      tag: { ko: 'Meta의 개인 AI 에이전트', en: 'Meta’s personal AI agent' },
      desc: {
        ko: '받은편지함을 살피고 뉴스레터를 요약하며, 리마인더와 조사를 처리하는 멀티스텝 에이전트입니다. 채팅 답변보다 "일을 끝내는" 쪽에 초점이 있습니다.',
        en: 'A multi-step agent that watches your inbox, summarizes newsletters, sets reminders and runs research. Less chat, more finished work.'
      },
      note: {
        ko: '미국·캐나다·일본·싱가포르·멕시코·호주·영국 등에서 가입할 수 있어 한국에서는 해외 IP가 필요합니다. 가입 후 48시간 안에 설정에서 코드를 넣어야 하며, 모바일은 Settings → Redeem token, 웹은 Settings → General → Usage → Redeem invite code입니다. 양쪽 모두 토큰 10억 개를 받습니다.',
        en: 'Sign-up is open in the US, Canada, Japan, Singapore, Mexico, Australia and the UK, so Korea needs a foreign IP. Redeem within 48 hours of signing up: Settings → Redeem token on mobile, Settings → General → Usage → Redeem invite code on the web. Both sides get 1 billion tokens.'
      },
      linkRe: /^https?:\/\/(www\.)?muse\.ai\//,
      codeRe: /^[A-Z0-9]{5,12}$/,
      codeFromLink: () => ''
    },
    {
      id: 'vooy',
      name: { ko: '부이', en: 'Vooy' },
      en: 'Vooy',
      mark: 'V',
      color: '#ea580c',
      site: 'https://vooy.com',
      tag: { ko: '메신저에서 말 걸면 예약까지 끝내는 비서', en: 'The assistant that books as you chat' },
      desc: {
        ko: '찾고 비교하고 예약하는 일을 대화로 끝냅니다. 캐치테이블·요기요·여기어때·당근·모두의주차장 등 한국 생활 앱과 연동되고, 친구를 추가하면 서로의 AI가 약속 시간과 장소를 대신 맞춰 줍니다.',
        en: 'Searching, comparing and booking happen in one chat. It connects to Korean everyday apps such as CatchTable, Yogiyo, Yeogi Eottae and Modu Parking, and when you add a friend the two assistants coordinate the time and place for you.'
      },
      note: {
        ko: '초대 코드는 1인당 3장씩 주어지고 VY-XXXX-XXXX 형식입니다. 초대 링크로 앱을 설치하면 초대장이 바로 열립니다. 한국어와 한국 생활 서비스에 최적화되어 있습니다.',
        en: 'Each member gets three invite codes in the VY-XXXX-XXXX format. Opening an invite link installs the app and shows the invitation right away. Built for Korean and Korea-based services.'
      },
      linkRe: /^https?:\/\/(link\.)?vooy\.com\//,
      codeRe: /^VY-[A-Z0-9]{4}-[A-Z0-9]{4}$/i,
      codeFromLink: (u) => {
        const m = u.match(/invite_code=([A-Za-z0-9-]+)/) || u.match(/\/invite\/([A-Za-z0-9-]+)/);
        return m ? decodeURIComponent(m[1]) : '';
      }
    },
    {
      id: 'keyring',
      name: { ko: '키링', en: 'Keyring' },
      en: 'Keyring',
      mark: 'K',
      color: '#db2777',
      site: 'https://agentic.shopport.ai/keyring/invite',
      tag: { ko: '취향과 예산으로 골라 주는 쇼핑 AI', en: 'Shopping AI that picks by taste and budget' },
      desc: {
        ko: '올웨이즈를 만든 레브잇의 쇼핑 특화 에이전트입니다. 취향·예산·리뷰 맥락을 읽고 여러 쇼핑몰을 대신 뒤져 비교하고 추천합니다.',
        en: 'A shopping-focused agent from Levit, the team behind Alwayz. It reads your taste, budget and review context, searches across stores and recommends what fits.'
      },
      note: {
        ko: '링크를 열고 휴대폰 번호를 남기면 순차적으로 초대 문자가 옵니다. 국내 번호 기반이라 문자를 받을 수 있는 번호가 필요하고, 스팸 차단에 걸리지 않았는지 확인하세요. 링크의 8자리 코드가 초대 식별자입니다.',
        en: 'Open the link and leave a phone number; invitation texts go out in order. It is built around Korean numbers, so use one that can receive SMS and check your spam filter. The 8-character code in the link identifies the invite.'
      },
      linkRe: /^https?:\/\/agentic\.shopport\.ai\/keyring\/[A-Za-z0-9]{8}/,
      codeRe: /^[A-Za-z0-9]{8}$/,
      codeFromLink: (u) => (u.match(/\/keyring\/([A-Za-z0-9]{8})/) || [])[1] || ''
    },
    {
      id: 'pally',
      name: { ko: '팔리', en: 'Pally' },
      en: 'Pally',
      mark: 'P',
      color: '#0284c7',
      site: 'https://pally.com',
      tag: { ko: '앱 없이 문자로 쓰는 개인 비서', en: 'A personal assistant you text, no app' },
      desc: {
        ko: '아이메시지·왓츠앱·텔레그램에서 친구에게 문자하듯 쓰면 메일과 캘린더를 연결해 예약·조사·전화까지 처리합니다. 설치할 앱이 없고 무료로 시작합니다.',
        en: 'Text it on iMessage, WhatsApp or Telegram like a friend; it connects your email and calendar and handles bookings, research and calls. Nothing to install, free to start.'
      },
      note: {
        ko: '아이폰·아이패드·맥은 아이메시지, 안드로이드는 RCS, 또는 텔레그램(@PallyAI_bot)으로 쓸 수 있습니다. 텔레그램은 전화번호 없이도 됩니다. 초대 혜택은 사용량 리셋이고, 코드는 "Hey Pally! ref 코드" 메시지로도 쓸 수 있습니다.',
        en: 'iMessage on iPhone, iPad and Mac, RCS on Android, or Telegram (@PallyAI_bot) — Telegram needs no phone number. The invite gives a usage reset, and you can activate it by messaging “Hey Pally! ref CODE”.'
      },
      linkRe: /^https?:\/\/(www\.)?pally\.com\/r\/[A-Za-z0-9-]+/,
      codeRe: /^[A-Z]{2,4}-[A-Z0-9]{4,16}$/i,
      codeFromLink: (u) => (u.match(/\/r\/([A-Za-z0-9-]+)/) || [])[1] || ''
    },
    {
      id: 'instinct',
      name: { ko: '인스팅트', en: 'Instinct' },
      en: 'Instinct',
      mark: 'I',
      color: '#475569',
      site: 'https://instinct.com',
      tag: { ko: '문자·전화로 부리는 개인 에이전트', en: 'A personal agent you text or call' },
      desc: {
        ko: '앱 없이 아이메시지·왓츠앱·SMS·이메일로 부리면, 자기 전화번호와 브라우저, 이메일을 가진 클라우드 컴퓨터가 예약·주문·취소 같은 실제 일을 처리합니다.',
        en: 'No app: text or call it on iMessage, WhatsApp, SMS or email, and its cloud computer — with its own number, browser and inbox — books, orders and cancels for real.'
      },
      note: {
        ko: '18세 이상, 미국 중심의 프라이빗 베타라 미국 번호가 필요합니다. 초대 링크가 소진되면 웨이트리스트로 안내되고, 새 링크로도 대기열은 건너뛸 수 없습니다. 회원마다 초대 수량이 정해져 있습니다.',
        en: '18+, US-focused private beta, so a US number is typically required. If an invite is used up you land on the waitlist, and a new link does not skip it. Each member has a fixed number of invites.'
      },
      linkRe: /^https?:\/\/([a-z0-9-]+\.)?instinct\.com\//,
      codeRe: /^[A-Z0-9-]{4,24}$/,
      codeFromLink: () => ''
    },
    {
      id: 'cue',
      name: { ko: '큐', en: 'Cue' },
      en: 'Cue by Manus',
      mark: 'C',
      color: '#7c3aed',
      site: 'https://cue.im/',
      tag: { ko: 'Manus 팀의 개인 AI 에이전트', en: 'A personal AI agent from the Manus team' },
      desc: {
        ko: '이메일·통화·작업 대행을 맡는 에이전트로, 큐마다 전용 이메일 주소와 전화번호, 클라우드 컴퓨터가 주어집니다. 허용한 앱을 써서 예약·주문·일정 정리를 하고, 결제는 내가 확인해야 진행됩니다.',
        en: 'An agent for email, calls and errands, where each Cue gets its own email address, phone number and cloud computer. It uses the apps you allow to book, order and organize your day, and payments wait for your confirmation.'
      },
      note: {
        ko: '앱을 내려받아 무료 계정을 만들고 로그인한 뒤 초대 코드를 넣으면 됩니다. 얼리 액세스 기간에는 Plus 멤버십이 무료로 포함됩니다. 아이폰·아이패드는 iOS 18 이상이 필요합니다.',
        en: 'Download the app, create a free account, sign in and enter the invite code. Plus membership is included at no charge during early access. iPhone and iPad need iOS 18 or later.'
      },
      linkRe: /^https?:\/\/(www\.)?cue\.im\//,
      codeRe: /^[A-Z0-9]{4,16}$/,
      codeFromLink: () => ''
    }
  ];

  const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s]));

  /* ---------------------------------------------------------
     Seed invites (starter pool)
     --------------------------------------------------------- */
  const SEEDS = [
    {
      id: 'seed-pickle', service: 'pickle', kind: 'link',
      value: 'https://pickle.com/i/3BZLMBZQ6PVX',
      code: '3BZLMBZQ6PVX',
      note: {
        ko: '가입을 마치면 양쪽에 전체 초기화 티켓',
        en: 'Full-reset ticket for both sides after sign-up'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-pickle-2', service: 'pickle', kind: 'link',
      value: 'https://pickle.com/i/TCKZFJ4VWNPK',
      code: 'TCKZFJ4VWNPK',
      note: {
        ko: '가입을 마치면 양쪽에 전체 초기화 티켓',
        en: 'Full-reset ticket for both sides after sign-up'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-pickle-3', service: 'pickle', kind: 'link',
      value: 'https://pickle.com/i/95KM6VMZVLMZ',
      code: '95KM6VMZVLMZ',
      note: {
        ko: '가입을 마치면 양쪽에 전체 초기화 티켓',
        en: 'Full-reset ticket for both sides after sign-up'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-pickle-4', service: 'pickle', kind: 'link',
      value: 'https://pickle.com/i/4K9XNW4VQDXS',
      code: '4K9XNW4VQDXS',
      note: {
        ko: '가입을 마치면 양쪽에 전체 초기화 티켓',
        en: 'Full-reset ticket for both sides after sign-up'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-muse', service: 'muse', kind: 'code',
      value: 'FH0H7S',
      code: 'FH0H7S',
      note: {
        ko: '가입 후 48시간 안에 설정에서 입력 · 양쪽 10억 토큰',
        en: 'Redeem in Settings within 48h · 1B tokens each'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-vooy', service: 'vooy', kind: 'link',
      value: 'https://link.vooy.com/invite?invite_code=VY-486G-C8KC&fallback_desktop=https%3A%2F%2Fapp.vooy.com%2Finvite%2FVY-486G-C8KC',
      code: 'VY-486G-C8KC',
      note: {
        ko: '1인 3장 · 링크로 설치하면 초대장이 바로 열려요',
        en: 'Three per member · the link opens the invitation after install'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-keyring', service: 'keyring', kind: 'link',
      value: 'https://agentic.shopport.ai/keyring/VSHVPDEK?share_id=64917740-ac3f-4a8e-98b2-cfdae057fff0&share_channel=copy',
      code: 'VSHVPDEK',
      note: {
        ko: '링크를 열고 번호를 남기면 순차 초대 문자',
        en: 'Open the link, leave a number, invitation texts follow'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-pally', service: 'pally', kind: 'link',
      value: 'https://pally.com/r/CD109980D3-07C31D2F5C',
      code: 'CD109980D3-07C31D2F5C',
      note: {
        ko: '아이메시지·왓츠앱·텔레그램 · 사용량 리셋',
        en: 'iMessage, WhatsApp or Telegram · usage reset'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-instinct', service: 'instinct', kind: 'link',
      value: 'https://app.instinct.com/invite?t=wyl7f7uiz3ynphy3ii5ni5re5a&preview=imessage',
      code: '',
      note: {
        ko: '아이메시지·왓츠앱·SMS · 초대 수량이 남아 있을 때만 열립니다',
        en: 'iMessage, WhatsApp or SMS · opens while invite slots remain'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    },
    {
      id: 'seed-cue', service: 'cue', kind: 'code',
      value: '9YUHL',
      code: '9YUHL',
      note: {
        ko: '앱 설치 후 로그인하고 코드 입력 · 얼리 액세스 Plus 포함',
        en: 'Install, sign in, enter the code · Plus included in early access'
      },
      remaining: null, claims: 0, reports: 0, status: 'active', seed: true
    }
  ];

  /* ---------------------------------------------------------
     State
     --------------------------------------------------------- */
  const state = {
    lang: 'ko',
    filter: 'all',
    invites: [],
    claims: {},
    loading: true,
    remoteError: false,
    remoteDown: false
  };

  // The shared backend is used only while it answers. If it is unreachable or
  // not provisioned yet (for example supabase_schema.sql has not been run),
  // the site keeps working visitor-by-visitor from the local pool instead of
  // failing on every copy, report and share.
  function remoteReady() {
    return SB.enabled && !state.remoteDown;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------------------------------------------------------
     Small helpers
     --------------------------------------------------------- */
  const readJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  };
  const writeJSON = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full / blocked */ }
  };

  const esc = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const t = (key, vars) => {
    let out = (UI[state.lang] && UI[state.lang][key]) || UI.ko[key] || key;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
    return out;
  };
  const L = (obj) => (obj && (obj[state.lang] || obj.ko || obj.en)) || '';
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  const normalize = (value) => String(value || '').trim().toLowerCase().replace(/\/+$/, '');
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isRowId = (id) => UUID_RE.test(String(id || ''));
  const isPinned = (inv) => Boolean(inv && inv.pinned);
  const svcLabel = (svc) => {
    const n = svc.name[state.lang];
    const e = (svc.en || '').toLowerCase();
    const same = !e || e === n.toLowerCase() || e.startsWith(n.toLowerCase() + ' ');
    return same ? n : `${n} · ${svc.en}`;
  };

  /* ---------------------------------------------------------
     Owner invites — always present, always first
     --------------------------------------------------------- */
  function matchesSeed(seed, row) {
    if (!row) return false;
    if (row.id === seed.id) return true;
    if (normalize(row.value) === normalize(seed.value)) return true;
    if (seed.code && row.code && row.service === seed.service && normalize(row.code) === normalize(seed.code)) return true;
    return false;
  }

  // Dan's own invites are rebuilt from SEEDS on every load, so they stay on the
  // page at the very top no matter what the shared backend answers: a missing
  // row (vooy/keyring were dropped once), a row flipped to 'used' by two
  // reports, or a remaining count that ran out. Live counts are merged in.
  function withOwnerInvites(rows) {
    const list = Array.isArray(rows) ? rows : [];
    const used = new Set();
    const owned = SEEDS.map((seed) => {
      const hit = list.find((row) => !used.has(row) && matchesSeed(seed, row));
      if (hit) used.add(hit);
      const live = hit || {};
      return {
        id: hit ? hit.id : seed.id,
        seedId: seed.id,
        service: seed.service,
        kind: seed.kind,
        value: seed.value,
        code: seed.code,
        note: L(seed.note),
        remaining: live.remaining != null ? live.remaining : seed.remaining,
        claims: live.claims != null ? live.claims : (seed.claims || 0),
        reports: live.reports != null ? live.reports : (seed.reports || 0),
        created_at: live.created_at || null,
        status: 'active',
        seed: true,
        pinned: true,
        live: Boolean(hit)
      };
    });
    const community = list
      .filter((row) => !used.has(row) && row.status === 'active')
      .map((row) => ({ ...row, pinned: false }))
      .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());
    return [...owned, ...community];
  }

  // Seed notes exist in both languages, so re-flatten them on a language switch.
  function flattenSeedNotes() {
    state.invites = state.invites.map((inv) => {
      const seed = SEEDS.find((s) => s.id === (inv.seedId || inv.id));
      return seed ? { ...inv, note: L(seed.note) } : inv;
    });
  }

  /* ---------------------------------------------------------
     Storage / data adapters
     --------------------------------------------------------- */
  function loadLocalInvites() {
    const mine = readJSON(LS.mine, []).map((i) => ({ ...i, mine: true }));
    const overrides = readJSON(LS.overrides, {});
    const seeded = SEEDS.map((s) => ({
      ...s,
      note: L(s.note),
      ...(overrides[s.id] || {})
    }));
    return withOwnerInvites([...seeded, ...mine]);
  }

  async function sbFetch(path, options = {}) {
    // Publishable keys (sb_publishable_...) are not JWTs, so sending them as a
    // Bearer token makes PostgREST reject the request with 401 Invalid JWT.
    // The apikey header alone authenticates those keys.
    const headers = {
      apikey: SB.key,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (!String(SB.key).startsWith('sb_publishable_')) {
      headers.Authorization = `Bearer ${SB.key}`;
    }
    const res = await fetch(SB.url + path, {
      ...options,
      headers
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Supabase ${res.status}: ${text}`);
    }
    if (res.status === 204) return null;
    return res.json().catch(() => null);
  }

  async function loadInvites() {
    state.loading = true;
    if (!remoteReady()) {
      state.invites = loadLocalInvites();
      state.loading = false;
      return;
    }
    try {
      const rows = await sbFetch('/rest/v1/invites?select=*&status=eq.active&order=created_at.asc');
      const mapped = (rows || []).map((r) => ({
        id: r.id, service: r.service, kind: r.kind, value: r.value, code: r.code,
        note: r.note, remaining: r.remaining, claims: r.claims, reports: r.reports,
        status: r.status, created_at: r.created_at
      }));
      state.invites = withOwnerInvites(mapped);
      state.remoteError = false;
      state.remoteDown = false;
    } catch (err) {
      console.warn('[AI Invite Hub] Supabase read failed, falling back to local pool.', err);
      state.remoteError = true;
      state.remoteDown = true;
      state.invites = loadLocalInvites();
    }
    state.loading = false;
  }

  function patchLocalInvite(id, patch) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv) return null;
    Object.assign(inv, patch);
    if (inv.seed) {
      const overrides = readJSON(LS.overrides, {});
      overrides[id] = {
        ...(overrides[id] || {}),
        remaining: inv.remaining, claims: inv.claims, reports: inv.reports, status: inv.status
      };
      writeJSON(LS.overrides, overrides);
    } else if (inv.mine) {
      const mine = readJSON(LS.mine, []);
      const idx = mine.findIndex((m) => m.id === id);
      if (idx >= 0) { mine[idx] = { ...mine[idx], ...patch }; writeJSON(LS.mine, mine); }
    }
    return inv;
  }

  async function claimInvite(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv) return { ok: false };
    if (state.claims[id]) return { ok: true, already: true };
    if (inv.remaining != null && inv.remaining <= 0) return { ok: false };

    const nextRemaining = inv.remaining != null ? Math.max(0, inv.remaining - 1) : null;
    const pinned = isPinned(inv);

    // A pinned invite whose row is absent from the backend has a synthetic id;
    // there is nothing to claim remotely, so it is tracked on this device only.
    if (remoteReady() && isRowId(id)) {
      try {
        const out = await sbFetch('/rest/v1/rpc/claim_invite', {
          method: 'POST', body: JSON.stringify({ p_id: id })
        });
        const row = Array.isArray(out) ? out[0] : out;
        state.invites = state.invites.map((i) => i.id === id
          ? {
              ...i,
              remaining: row?.remaining ?? nextRemaining,
              claims: row?.claims ?? (i.claims || 0) + 1,
              status: pinned ? 'active' : (row?.status || i.status)
            }
          : i);
      } catch (err) {
        console.warn('[AI Invite Hub] claim failed', err);
        return { ok: false, error: true };
      }
    } else {
      patchLocalInvite(id, {
        remaining: nextRemaining,
        claims: (inv.claims || 0) + 1,
        status: pinned ? 'active' : (nextRemaining === 0 ? 'used' : inv.status)
      });
    }

    state.claims[id] = Date.now();
    writeJSON(LS.claims, state.claims);
    return { ok: true };
  }

  async function unclaimInvite(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv || !state.claims[id]) return;
    delete state.claims[id];
    writeJSON(LS.claims, state.claims);

    if (remoteReady() && inv && isRowId(id)) {
      try {
        await sbFetch('/rest/v1/rpc/release_invite', { method: 'POST', body: JSON.stringify({ p_id: id }) });
        await loadInvites();
        return;
      } catch (err) { console.warn('[AI Invite Hub] release failed', err); }
    }
    patchLocalInvite(id, {
      remaining: inv.remaining != null ? inv.remaining + 1 : null,
      claims: Math.max(0, (inv.claims || 1) - 1),
      status: 'active'
    });
  }

  async function reportInvite(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv || isPinned(inv)) return; // owner invites are never reported or hidden

    if (remoteReady()) {
      try {
        const out = await sbFetch('/rest/v1/rpc/report_invite', {
          method: 'POST', body: JSON.stringify({ p_id: id })
        });
        const row = Array.isArray(out) ? out[0] : out;
        state.invites = state.invites.map((i) => i.id === id
          ? { ...i, reports: row?.reports ?? (i.reports || 0) + 1, status: row?.status || i.status }
          : i);
        toast(t('toastReported'));
      } catch (err) {
        console.warn('[AI Invite Hub] report failed', err);
        toast(t('errGeneric'));
      }
      return;
    }

    const reports = (inv.reports || 0) + 1;
    const used = reports >= reportThreshold() || inv.mine;
    // Keep the row in state (so duplicate checks still know about it) but mark it used.
    patchLocalInvite(id, used ? { reports, status: 'used' } : { reports });
    toast(t('toastReported'));
  }

  async function submitInvite(payload) {
    if (!remoteReady()) {
      const record = {
        id: 'mine-' + uid(), service: payload.service, kind: payload.kind,
        value: payload.value, code: payload.code || '',
        note: payload.note || '', remaining: payload.remaining,
        claims: 0, reports: 0, status: 'active', created_at: new Date().toISOString(), mine: true
      };
      const mine = readJSON(LS.mine, []);
      mine.unshift(record);
      writeJSON(LS.mine, mine);
      state.invites.push({ ...record, note: record.note });
      return { ok: true };
    }
    try {
      const body = {
        service: payload.service, kind: payload.kind, value: payload.value,
        code: payload.code || null, note: payload.note || null,
        remaining: payload.remaining
      };
      const out = await sbFetch('/rest/v1/invites', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(body)
      });
      if (out && out[0]) {
        state.invites.push(out[0]);
      } else {
        await loadInvites();
      }
      return { ok: true, pending: true };
    } catch (err) {
      console.warn('[AI Invite Hub] insert failed', err);
      const msg = String(err.message || '');
      if (msg.includes('23505') || msg.toLowerCase().includes('duplicate')) {
        return { ok: false, code: 'dup' };
      }
      return { ok: false, code: 'generic' };
    }
  }

  /* ---------------------------------------------------------
     Clipboard / toast
     --------------------------------------------------------- */
  let toastTimer = null;
  function toast(message) {
    const el = $('#toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* ---------------------------------------------------------
     Rendering
     --------------------------------------------------------- */
  const activeInvites = () => state.invites.filter((i) => i.status === 'active');

  function render() {
    applyI18n();
    renderFilters();
    renderServices();
    renderHeroCount();
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.title = t('title');

    $$('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      if (!(key in UI[state.lang])) return;
      if (HTML_KEYS.has(key)) el.innerHTML = t(key, { n: activeInvites().length });
      else el.textContent = t(key);
    });
    $$('[data-i18n-placeholder]').forEach((el) => {
      el.placeholder = t(el.dataset.i18nPlaceholder);
    });

    $$('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
    $$('[data-open-share]').forEach((btn) => btn.setAttribute('aria-label', t('shareCta')));

    // dialog-specific dynamic strings
    $('#valueHint').textContent = t('fValueHint');
    $('#shareSubmit').textContent = pendingWarning ? t('warnConfirm') : t('submit');

    const kindCode = $('input[name="kind"][value="code"]');
    const isCode = kindCode && kindCode.checked;
    $('#fValueLabel').textContent = isCode ? t('fCode') : t('fLink');
    $('#fValue').placeholder = isCode ? t('fCodePh') : t('fLinkPh');
  }

  function renderHeroCount() {
    const el = $('.hero-card-foot');
    if (el) el.innerHTML = t('heroCardFoot', { n: activeInvites().length });
  }

  function serviceCount(id) {
    return activeInvites().filter((i) => i.service === id).length;
  }

  function renderFilters() {
    const wrap = $('#filterChips');
    const chips = [{ id: 'all', label: t('all'), count: activeInvites().length }]
      .concat(SERVICES.map((s) => ({ id: s.id, label: s.name[state.lang], count: serviceCount(s.id) })));

    wrap.innerHTML = chips.map((c) => `
      <button type="button" class="chip" data-filter="${c.id}"
              aria-pressed="${state.filter === c.id}">
        <span>${esc(c.label)}</span><span class="n">${c.count}</span>
      </button>
    `).join('');

    const total = state.filter === 'all' ? activeInvites().length : serviceCount(state.filter);
    $('#resultCount').textContent = t('resultCount', { n: total });
  }

  function remainingPill(inv) {
    if (state.claims[inv.id]) return `<span class="pill pill-mine">${esc(t('claimedChip'))}</span>`;
    if (inv.remaining == null) return '';
    if (inv.remaining <= 1) return `<span class="pill pill-low">${esc(t('lastOne'))}</span>`;
    return `<span class="pill">${esc(t('remainingChip', { n: inv.remaining }))}</span>`;
  }

  function inviteRow(inv) {
    const svc = SERVICE_BY_ID[inv.service];
    const isCode = inv.kind === 'code';
    const shown = isCode ? (inv.code || inv.value) : inv.value;
    const claimed = Boolean(state.claims[inv.id]);
    const pinned = isPinned(inv);
    const isNew = inv.created_at && (Date.now() - new Date(inv.created_at).getTime() < 24 * 3600 * 1000) && !inv.seed;
    const openHref = isCode ? (svc ? svc.site : '') : inv.value;

    return `
      <li class="invite${claimed ? ' is-mine' : ''}" data-id="${esc(inv.id)}" data-pinned="${pinned ? 'true' : 'false'}">
        <div class="invite-main">
          <code class="invite-value ${isCode ? 'is-code' : ''}" title="${esc(shown)}">${esc(shown)}</code>
          ${inv.note ? `<p class="invite-note">${esc(inv.note)}</p>` : ''}
          <div class="invite-meta">
            ${remainingPill(inv)}
            ${isNew ? `<span class="pill">${esc(t('newPill'))}</span>` : ''}
            ${claimed ? `<button type="button" class="pill pill-mine" data-action="unclaim" data-id="${esc(inv.id)}" style="cursor:pointer">${esc(t('undo'))}</button>` : ''}
          </div>
        </div>
        <div class="invite-actions">
          <button type="button" class="btn btn-primary btn-xs" data-action="copy" data-id="${esc(inv.id)}"
                  aria-label="${esc(t('copyA11y'))}">
            <svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="1.9"/><path d="M15 6.5A2.5 2.5 0 0 0 12.5 4H6.5A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>
            ${esc(t('copy'))}
          </button>
          ${openHref ? `<a class="btn btn-ghost btn-xs" href="${esc(openHref)}" target="_blank" rel="noopener noreferrer"
                data-action="open" data-id="${esc(inv.id)}" aria-label="${esc(t('openA11y'))}">${esc(t('open'))} ↗</a>` : ''}
          <button type="button" class="btn btn-quiet btn-xs" data-action="report" data-id="${esc(inv.id)}"
                  aria-label="${esc(t('reportA11y'))}">${esc(t('report'))}</button>
        </div>
      </li>
    `;
  }

  function cardFor(svc) {
    const invites = activeInvites().filter((i) => i.service === svc.id);
    const kinds = new Set(invites.map((i) => i.kind));
    const hasCode = invites.some((i) => i.code);
    let badge = t('badgeLink');
    if (kinds.size === 2 || (kinds.has('link') && hasCode)) badge = t('badgeBoth');
    else if (kinds.has('code')) badge = t('badgeCode');

    return `
      <article class="card ${invites.length ? '' : 'is-empty'}" data-service="${svc.id}" id="svc-${svc.id}">
        <header class="svc-head">
          <span class="svc-mark" style="--c:${svc.color}" aria-hidden="true">${esc(svc.mark)}</span>
          <div class="svc-id">
            <h3>${esc(svc.name[state.lang])}${svcLabel(svc) !== svc.name[state.lang] ? `<span class="svc-en">${esc(svc.en)}</span>` : ''}</h3>
            <p class="svc-tag">${esc(L(svc.tag))}</p>
          </div>
          <span class="badge ${invites.length ? 'badge-link' : ''}">${esc(badge)}</span>
        </header>

        <p class="svc-desc">${esc(L(svc.desc))}</p>

        <div class="svc-note">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 8.5v4.5m0 3.2v.3M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          <p><b>${esc(t('noteLabel'))}</b> · ${esc(L(svc.note))}</p>
        </div>

        <div class="pool">
          <div class="pool-head">
            <span class="pool-title">${esc(t('poolTitle'))}<b>${invites.length}</b></span>
            <button type="button" class="pool-add" data-action="share-service" data-service="${svc.id}">${esc(t('poolAdd'))}</button>
          </div>
          ${invites.length
            ? `<ul class="invite-list">${invites.map(inviteRow).join('')}</ul>`
            : `<div class="empty-pool">
                 <p>${esc(t('emptyPoolTitle'))}</p>
                 <span>${esc(t('emptyPoolSub'))}</span>
                 <button type="button" data-action="share-service" data-service="${svc.id}">${esc(t('emptyPoolBtn'))}</button>
               </div>`}
        </div>
      </article>
    `;
  }

  function renderServices() {
    const wrap = $('#services');
    const list = state.filter === 'all' ? SERVICES : SERVICES.filter((s) => s.id === state.filter);
    wrap.innerHTML = list.map(cardFor).join('');
    if (!list.length) {
      wrap.innerHTML = `<p style="color:var(--muted)">${esc(t('emptyPoolTitle'))}</p>`;
    }
  }

  function renderServiceCard(id) {
    const svc = SERVICE_BY_ID[id];
    const el = $(`#svc-${id}`);
    if (!svc || !el) { render(); return; }
    const tmp = document.createElement('div');
    tmp.innerHTML = cardFor(svc).trim();
    el.replaceWith(tmp.firstElementChild);
  }

  /* ---------------------------------------------------------
     Filter / language
     --------------------------------------------------------- */
  function setFilter(id) {
    state.filter = (SERVICE_BY_ID[id] || id === 'all') ? id : 'all';
    try { history.replaceState(null, '', id === 'all' ? location.pathname + location.search : '#' + id); } catch { /* noop */ }
    renderFilters();
    renderServices();
  }

  function setLang(lang, persist = true) {
    state.lang = lang === 'en' ? 'en' : 'ko';
    if (persist) writeJSON(LS.lang, state.lang);
    // notes were flattened at load; re-flatten seeds for the other language where needed
    flattenSeedNotes();
    fillServiceSelect();
    render();
  }

  function detectLang() {
    const saved = readJSON(LS.lang, null);
    if (saved === 'ko' || saved === 'en') return saved;
    const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    return list.some((l) => String(l).toLowerCase().startsWith('ko')) ? 'ko' : 'en';
  }

  /* ---------------------------------------------------------
     Share form
     --------------------------------------------------------- */
  let pendingWarning = false;
  let lastSubmittedAt = 0;

  function fillServiceSelect() {
    const sel = $('#fService');
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = SERVICES.map((s) => `<option value="${s.id}">${esc(svcLabel(s))}</option>`).join('');
    if (current && SERVICE_BY_ID[current]) sel.value = current;
  }

  function openShare(serviceId) {
    const dlg = $('#shareDialog');
    const form = $('#shareForm');
    form.reset();
    pendingWarning = false;
    $('#formError').hidden = true;
    $('#fValue').removeAttribute('aria-invalid');
    fillServiceSelect();
    if (serviceId && SERVICE_BY_ID[serviceId]) $('#fService').value = serviceId;
    else if (state.filter !== 'all') $('#fService').value = state.filter;
    syncKindUI();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    setTimeout(() => $('#fValue').focus(), 30);
  }

  function closeShare() {
    const dlg = $('#shareDialog');
    if (dlg.open) dlg.close(); else dlg.removeAttribute('open');
  }

  function syncKindUI() {
    const isCode = $('#shareForm').kind.value === 'code';
    $('#fValueLabel').textContent = isCode ? t('fCode') : t('fLink');
    $('#fValue').placeholder = isCode ? t('fCodePh') : t('fLinkPh');
    $('#fValue').setAttribute('inputmode', isCode ? 'text' : 'url');
  }

  function currentKind() {
    const checked = $('input[name="kind"]:checked');
    return checked ? checked.value : 'link';
  }

  function validate(payload) {
    const svc = SERVICE_BY_ID[payload.service];
    if (!svc) return { ok: false, error: t('errRequired') };
    if (!payload.value) return { ok: false, error: t('errRequired') };

    if (payload.kind === 'link') {
      let raw = payload.value.trim();
      if (/^http:\/\//i.test(raw)) { raw = raw.replace(/^http:\/\//i, 'https://'); payload.value = raw; }
      if (!/^https:\/\/[^\s]+\.[^\s]+$/i.test(raw)) return { ok: false, error: t('errUrl') };
      try { new URL(raw); } catch { return { ok: false, error: t('errUrl') }; }
      if (!svc.linkRe.test(raw)) {
        return { ok: true, warning: t('warnDomain', { service: svc.name[state.lang] }), svc };
      }
    } else {
      const raw = payload.value.trim();
      if (!/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/.test(raw)) return { ok: false, error: t('errCode') };
      if (!svc.codeRe.test(raw)) {
        return { ok: true, warning: t('warnDomain', { service: svc.name[state.lang] }), svc };
      }
    }
    return { ok: true, svc };
  }

  function isDuplicate(payload) {
    const key = normalize(payload.value);
    const codeKey = payload.code ? normalize(payload.code) : '';
    return state.invites.some((inv) => {
      if (normalize(inv.value) === key) return true;
      if (codeKey && inv.code && normalize(inv.code) === codeKey && inv.service === payload.service) return true;
      return false;
    });
  }

  function rateLimited() {
    const now = Date.now();
    if (now - lastSubmittedAt < RATE.minGapMs) return true;
    const recent = (readJSON(LS.recent, []) || []).filter((ts) => now - ts < 3600 * 1000);
    if (recent.length >= RATE.maxPerHour) return true;
    return false;
  }

  function markSubmitted() {
    lastSubmittedAt = Date.now();
    const now = Date.now();
    const recent = (readJSON(LS.recent, []) || []).filter((ts) => now - ts < 3600 * 1000);
    recent.push(now);
    writeJSON(LS.recent, recent);
  }

  function looksPrivate(text) {
    const phone = /(?:\+?\d{1,3}[\s-]?)?(?:0\d{1,2}[\s-]?)?\d{3,4}[\s-]?\d{4}/;
    const email = /[\w.+-]+@[\w-]+\.[\w.-]+/;
    return phone.test(text) || email.test(text);
  }

  async function onShareSubmit(event) {
    event.preventDefault();
    const form = $('#shareForm');
    const errEl = $('#formError');

    if (form.website.value) { // honeypot
      errEl.textContent = t('errGeneric');
      errEl.hidden = false;
      return;
    }

    const payload = {
      service: form.service.value,
      kind: currentKind(),
      value: form.value.value.trim(),
      code: form.code.value.trim(),
      note: form.note.value.trim(),
      remaining: form.remaining.value ? Math.max(1, parseInt(form.remaining.value, 10) || 1) : null
    };

    const check = validate(payload);
    if (!check.ok) {
      errEl.textContent = check.error;
      errEl.hidden = false;
      $('#fValue').setAttribute('aria-invalid', 'true');
      $('#fValue').focus();
      return;
    }
    $('#fValue').removeAttribute('aria-invalid');
    errEl.hidden = true;

    if (check.warning && !pendingWarning) {
      pendingWarning = true;
      errEl.textContent = check.warning;
      errEl.hidden = false;
      $('#shareSubmit').textContent = t('warnConfirm');
      return;
    }
    pendingWarning = false;
    $('#shareSubmit').textContent = t('submit');

    if (payload.code && looksPrivate(payload.code)) {
      errEl.textContent = t('errPrivacy'); errEl.hidden = false; return;
    }
    if (payload.note && looksPrivate(payload.note)) {
      errEl.textContent = t('errPrivacy'); errEl.hidden = false; return;
    }
    if (isDuplicate(payload)) {
      errEl.textContent = t('errDup'); errEl.hidden = false; return;
    }
    if (rateLimited()) {
      errEl.textContent = t('errRate'); errEl.hidden = false; return;
    }

    if (!payload.value.startsWith('https://') && payload.kind === 'link') {
      payload.value = 'https://' + payload.value;
    }

    $('#shareSubmit').disabled = true;
    const result = await submitInvite(payload);
    $('#shareSubmit').disabled = false;

    if (!result.ok) {
      errEl.textContent = result.code === 'dup' ? t('errDup') : t('errGeneric');
      errEl.hidden = false;
      return;
    }

    markSubmitted();
    closeShare();
    toast(result.pending ? t('toastSharedPending') : t('toastShared'));
    render();
    // keep the newly added entry visible: clear filter if it hides it
    if (state.filter !== 'all' && state.filter !== payload.service) setFilter(payload.service);
  }

  /* ---------------------------------------------------------
     Invite actions
     --------------------------------------------------------- */
  let pendingReportId = null;

  async function handleCopy(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv) return;
    const value = inv.kind === 'code' ? (inv.code || inv.value) : inv.value;
    const ok = await copyText(value);
    if (!ok) { toast(t('errGeneric')); return; }

    if (!state.claims[id]) {
      const claimed = await claimInvite(id);
      if (claimed.ok) {
        toast(inv.kind === 'code' ? t('toastCopiedCode', { code: value }) : t('toastCopied'));
        rerenderPool(id);
        return;
      }
      if (claimed.error) { toast(t('errGeneric')); return; }
    }
    toast(inv.kind === 'code' ? t('toastCopiedCode', { code: value }) : t('toastCopied'));
  }

  async function handleOpen(id) {
    if (!state.claims[id]) {
      await claimInvite(id);
      rerenderPool(id);
    }
  }

  function rerenderPool(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv) { render(); return; }
    renderServiceCard(inv.service);
    renderFilters();
    renderHeroCount();
  }

  function askReport(id) {
    const inv = state.invites.find((i) => i.id === id);
    if (!inv || isPinned(inv)) return;
    pendingReportId = id;
    const dlg = $('#confirmDialog');
    $('#confirmBody').textContent = t('confirmBody');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }

  async function confirmReport() {
    const id = pendingReportId;
    pendingReportId = null;
    const dlg = $('#confirmDialog');
    if (dlg.open) dlg.close();
    if (!id) return;
    const inv = state.invites.find((i) => i.id === id);
    if (isPinned(inv)) return;
    await reportInvite(id);
    if (inv && (state.claims[id])) { /* keep */ }
    render();
  }

  /* ---------------------------------------------------------
     Events
     --------------------------------------------------------- */
  function bindEvents() {
    $('.lang-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.lang-btn');
      if (btn) setLang(btn.dataset.lang);
    });

    $('#filterChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (chip) setFilter(chip.dataset.filter);
    });

    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-share]');
      if (openBtn) { openShare(null); return; }

      const closeShareBtn = e.target.closest('[data-close-share]');
      if (closeShareBtn) { closeShare(); return; }

      const closeConfirm = e.target.closest('[data-close-confirm]');
      if (closeConfirm) { const d = $('#confirmDialog'); d.open ? d.close() : d.removeAttribute('open'); return; }

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const id = actionEl.dataset.id;

      if (action === 'copy') { e.preventDefault(); handleCopy(id); }
      else if (action === 'open') { handleOpen(id); } /* allow default navigation */
      else if (action === 'report') { e.preventDefault(); askReport(id); }
      else if (action === 'unclaim') { e.preventDefault(); unclaimInvite(id).then(() => { rerenderPool(id); toast(t('toastUnclaimed')); }); }
      else if (action === 'share-service') { e.preventDefault(); openShare(actionEl.dataset.service); }
    });

    $('#shareForm').addEventListener('submit', onShareSubmit);

    $$('input[name="kind"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        pendingWarning = false;
        $('#formError').hidden = true;
        $('#shareSubmit').textContent = t('submit');
        syncKindUI();
      });
    });

    ['#fValue', '#fCode', '#fNote'].forEach((sel) => {
      $(sel).addEventListener('input', () => {
        pendingWarning = false;
        $('#formError').hidden = true;
        $('#shareSubmit').textContent = t('submit');
      });
    });

    $('#fValue').addEventListener('blur', autoFillCode);
    $('#confirmOk').addEventListener('click', confirmReport);

    ['#shareDialog', '#confirmDialog'].forEach((sel) => {
      const dlg = $(sel);
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) {
          const rect = dlg.getBoundingClientRect();
          const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
          if (!inside) dlg.close();
        }
      });
    });

    // hash / back-forward filter support
    window.addEventListener('hashchange', () => {
      const id = location.hash.replace('#', '');
      setFilter(SERVICE_BY_ID[id] ? id : 'all');
    });
  }

  function autoFillCode() {
    const kind = currentKind();
    const svc = SERVICE_BY_ID[$('#fService').value];
    if (kind !== 'link' || !svc || !$('#fCode').value) {
      if (kind === 'link' && svc) {
        const code = svc.codeFromLink($('#fValue').value.trim());
        if (code) $('#fCode').value = code;
      }
    }
  }

  /* ---------------------------------------------------------
     Init
     --------------------------------------------------------- */
  async function init() {
    state.lang = detectLang();
    state.claims = readJSON(LS.claims, {}) || {};

    const hashId = location.hash.replace('#', '');
    const params = new URLSearchParams(location.search);
    const paramId = params.get('service');
    const paramLang = params.get('lang');
    if (paramLang === 'ko' || paramLang === 'en') {
      state.lang = paramLang;
      writeJSON(LS.lang, paramLang);
    }
    if (SERVICE_BY_ID[hashId]) state.filter = hashId;
    else if (SERVICE_BY_ID[paramId]) state.filter = paramId;

    fillServiceSelect();
    syncKindUI();
    bindEvents();
    await loadInvites();
    flattenSeedNotes();
    render();

    if (state.remoteError) {
      console.warn('[AI Invite Hub] Showing the local pool because the backend could not be reached.');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
