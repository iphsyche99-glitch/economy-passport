import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Award, BookOpen, Calendar, Check, ChevronLeft, ChevronRight,
  Edit3, FileText, GraduationCap, Home, Lock, LogOut, Plus,
  Printer, RefreshCw, Save, Search, Settings, ShieldCheck,
  Sparkles, Trash2, Upload, User, Users, X, Eye
} from 'lucide-react';

/* ============================================================================
- 1. 타입 및 상수 정의
- ========================================================================== */

interface ClassConfig {
  schoolName: string;
  region: string;
  grade: string;
  classNum: string;
  teacherPassword: string;
  studentPassword: string;
  geminiApiKey: string;
}

interface RosterStudent {
  number: number;
  name: string;
}

interface BadgeEntry {
  answer: string;
  promise: string;
  completed: boolean;
  completedAt?: string;
}

interface MonthlyEntry {
  missionText: string;
  reflection: string;
  weeks: Record<string, string>; // '1' | '2' | '3' | '4' -> 'done' | 'effort' | 'none' | ''
  completed: boolean;
  completedAt?: string;
}

interface FamilyEntry {
  note: string;
  completed: boolean;
  completedAt?: string;
}

interface StudentProfile {
  key: string;
  number: number;
  name: string;
  schoolName: string;
  region: string;
  grade: string;
  classNum: string;
  issuedYear: number;
  selectedYear: number;
  photo: string; // 'avatar:0' ~ 'avatar:7' 또는 data URL
  badges: Record<string, BadgeEntry>;
  monthlyMissions: Record<string, MonthlyEntry>;
  reflections: Record<string, string>;
  familyMissions: Record<string, FamilyEntry>;
  aiReport?: string;
  aiReportDate?: string;
  teacherComment?: string;
}

interface AppState {
  config: ClassConfig;
  roster: RosterStudent[];
  students: Record<string, StudentProfile>;
}

const STORAGE_KEY = 'digital_economy_passport_v2027';
const DEFAULT_YEAR = 2027;

const REGIONS = [
  '서울특별시',
  '광주광역시',
  '대구광역시',
  '대전광역시',
  '부산광역시',
  '울산광역시',
  '인천광역시',
  '세종특별자치시',
  '경기도',
  '경상남도',
  '경상북도',
  '전라남도',
  '충청남도',
  '충청북도',
  '강원특별자치도',
  '전북특별자치도',
  '제주특별자치도'
];

const MONTHS_ORDER = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2];

const COUNTRIES = [
  {
    id: 'choice',
    name: '선택의 나라',
    emoji: '⚖️',
    badgeName: '현명한 선택 배지',
    desc: '기회비용을 생각하며 현명하게 선택해요.',
    concepts: '희소성 · 선택 · 기회비용',
    coreHabit: '선택하기 전에 비교하고 포기해야 하는 것 생각하기',
    question: '물건이나 활동을 선택하기 전에 무엇을 생각해야 할까요?',
    placeholder: '예: 꼭 필요한지, 선택했을 때 포기해야 하는 것이 무엇인지 먼저 생각해요.',
    promisePlaceholder: '예: 물건을 사기 전에 3초 멈추고 비교해 볼게요!',
    color: 'from-sky-50 to-blue-100/70 border-sky-300',
    accent: 'text-sky-800'
  },
  {
    id: 'consume',
    name: '소비의 나라',
    emoji: '🛍️',
    badgeName: '합리적 소비 배지',
    desc: '필요와 원함을 구분해 알뜰하게 소비해요.',
    concepts: '필요와 원함 · 합리적 소비 · 예산',
    coreHabit: '가격과 품질을 비교하고 예산 안에서 꼭 필요한 것만 사기',
    question: '최근에 돈을 잘 썼다고 느낀 경험이나 합리적으로 소비하는 방법은 무엇인가요?',
    placeholder: '예: 필요한 학용품을 할인할 때 알뜰하게 샀어요.',
    promisePlaceholder: '예: 쇼핑 목록을 미리 적고 충동구매를 줄일게요!',
    color: 'from-emerald-50 to-teal-100/70 border-emerald-300',
    accent: 'text-emerald-800'
  },
  {
    id: 'save',
    name: '저축의 나라',
    emoji: '🐷',
    badgeName: '튼튼한 저축 배지',
    desc: '선저축 후소비 습관을 길러요.',
    concepts: '저축 · 선저축 후소비 · 이자',
    coreHabit: '용돈을 받으면 목표 금액을 먼저 저축하고 나머지 사용하기',
    question: '용돈을 받으면 가장 먼저 해야 할 일과 꾸준히 저축하는 나만의 방법은 무엇인가요?',
    placeholder: '예: 30%는 저금통에 먼저 넣고 나머지만 계획해서 써요.',
    promisePlaceholder: '예: 용돈을 받으면 바로 저축통에 먼저 넣을게요!',
    color: 'from-amber-50 to-yellow-100/70 border-amber-300',
    accent: 'text-amber-800'
  },
  {
    id: 'future',
    name: '미래의 나라',
    emoji: '🚀',
    badgeName: '꿈 설계 미래 배지',
    desc: '미래를 위해 목표를 세우고 예산을 짜요.',
    concepts: '목표 설정 · 재무 계획 · 나눔과 투자',
    coreHabit: '장기적인 목표를 세워 돈을 모으고 미래의 나를 위해 계획하기',
    question: '앞으로 돈을 모아 꼭 이루고 싶은 나만의 목표와 준비 계획은 무엇인가요?',
    placeholder: '예: 가족 여행 선물 사기, 읽고 싶은 책 세트 모으기',
    promisePlaceholder: '예: 매달 목표 금액을 정해 용돈 기입장을 쓸게요!',
    color: 'from-purple-50 to-fuchsia-100/70 border-purple-300',
    accent: 'text-purple-800'
  }
];

const RECOMMENDED_MISSIONS = [
  '편의점 간식 일주일에 2번 이하로 줄이기',
  '용돈 받을 때 20% 먼저 저금하기',
  '물건 사기 전 "꼭 필요한가?" 3초 생각하기',
  '안 쓰는 학용품·장난감 정리해 재사용하기',
  '배달음식 대신 집밥 먹으며 절약하기',
  '매일 저녁 용돈 기입장 1줄 쓰기'
];

const REFLECTION_HABITS = [
  { id: 'plan', label: '계획 소비 (필요한 것만 사기)' },
  { id: 'save', label: '선저축 (먼저 저금하고 쓰기)' },
  { id: 'record', label: '기록 습관 (용돈 기입장 쓰기)' },
  { id: 'share', label: '나눔과 배려 (가족·친구 생각하기)' }
];

const REFLECTION_PERIODS = ['프로젝트 전', '프로젝트 후', '1학기말', '2학기말'];

const FAMILY_MISSIONS = [
  { id: 'fridge', emoji: '🥗', title: '냉장고 파먹기 대작전', desc: '냉장고 속 재료로 맛있는 한 끼를 함께 만들어 보아요.' },
  { id: 'story', emoji: '🛑', title: '가족과 소비 브레이크 사용하기', desc: '가족 중 누군가 사고 싶은 물건이 생겼을 때 바로 사지 않고 하루만 더 생각해 보는 약속을 함께 연습해 보세요.' },
  { id: 'delivery', emoji: '🍝', title: '배달비 아끼기 데이', desc: '배달 대신 집밥을 먹으며 아낀 금액을 계산해 보아요.' },
  { id: 'treasure', emoji: '💎', title: '필요 vs 원함 보물찾기', desc: '집 안 물건을 보고 필요/원함으로 나누어 이야기해요.' },
  { id: 'mart', emoji: '🛒', title: '장보기 예산 미션', desc: '예산을 정해 마트에서 가격을 비교하며 장을 보아요.' },
  { id: 'energy', emoji: '💡', title: '전기·수도 절약 대장', desc: '하루 동안 안 쓰는 플러그 뽑기와 물 잠그기를 실천해요.' },
  { id: 'bank', emoji: '🏦', title: '저금통 함께 열어보기', desc: '동전을 세어 보고 다음 목표를 가족과 함께 정해요.' },
  { id: 'gift', emoji: '📢', title: '광고와 할인 상품 함께 살펴보기', desc: '전단지나 화면에 나오는 광고를 하나 골라 "이 물건이 왜 매력적으로 보일까?", "정말 필요할까?" 함께 이야기해 보세요.' }
];

const DEFAULT_STATE: AppState = {
  config: {
    schoolName: '한국초등학교',
    region: '',
    grade: '5',
    classNum: '1',
    teacherPassword: 'pass1234',
    studentPassword: '1234',
    geminiApiKey: ''
  },
  roster: [],
  students: {}
};

/* ============================================================================
- 2. 유틸리티 & Web Audio 효과음
- ========================================================================== */

function createEmptyStudent(
  number: number,
  name: string,
  config: ClassConfig
): StudentProfile {
  const key = `${number}_${name}`;
  return {
    key,
    number,
    name,
    schoolName: config.schoolName || '',
    region: config.region || '인천광역시',
    grade: config.grade || '5',
    classNum: config.classNum || '1',
    issuedYear: DEFAULT_YEAR,
    selectedYear: DEFAULT_YEAR,
    photo: `avatar:${(number - 1) % 8}`,
    badges: {},
    monthlyMissions: {},
    reflections: {},
    familyMissions: {},
    teacherComment: ''
  };
}

function getSeasonStyle(month: number) {
  if ([3, 4, 5].includes(month)) {
    return {
      badge: '🌸 봄',
      pill: 'bg-pink-100 text-pink-800 border-pink-200',
      pageLeft: 'from-pink-50/90 via-[#FFF5F7] to-rose-100/70',
      pageRight: 'from-rose-50/80 via-[#FFF8FA] to-pink-100/60',
      cardBg: 'from-pink-50 to-rose-50',
      border: 'border-pink-200',
      title: 'text-pink-900',
      sub: 'text-pink-700',
      bar: 'from-pink-400 to-rose-400'
    };
  }
  if ([6, 7, 8].includes(month)) {
    return {
      badge: '☀️ 여름',
      pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      pageLeft: 'from-emerald-50/90 via-[#F2FBF7] to-teal-100/70',
      pageRight: 'from-teal-50/80 via-[#F4FCFA] to-emerald-100/60',
      cardBg: 'from-emerald-50 to-teal-50',
      border: 'border-emerald-200',
      title: 'text-emerald-900',
      sub: 'text-emerald-700',
      bar: 'from-emerald-400 to-teal-500'
    };
  }
  if ([9, 10, 11].includes(month)) {
    return {
      badge: '🍁 가을',
      pill: 'bg-amber-100 text-amber-800 border-amber-200',
      pageLeft: 'from-amber-50/90 via-[#FFF9EE] to-orange-100/70',
      pageRight: 'from-orange-50/80 via-[#FFFBF3] to-amber-100/60',
      cardBg: 'from-amber-50 to-orange-50',
      border: 'border-amber-200',
      title: 'text-amber-900',
      sub: 'text-amber-700',
      bar: 'from-amber-400 to-orange-500'
    };
  }
  return {
    badge: '❄️ 겨울',
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
    pageLeft: 'from-sky-50/90 via-[#F2F8FE] to-indigo-100/70',
    pageRight: 'from-indigo-50/80 via-[#F5F9FF] to-sky-100/60',
    cardBg: 'from-sky-50 to-indigo-50',
    border: 'border-sky-200',
    title: 'text-sky-900',
    sub: 'text-sky-700',
    bar: 'from-sky-400 to-indigo-500'
  };
}

function playCelebrationSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.09 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.09);
      osc.stop(ctx.currentTime + i * 0.09 + 0.3);
    });
  } catch {
    // 무시
  }
}

function playStampSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // 무시
  }
}

function playFireworksSound() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const burstTimes = [0, 0.35, 0.72, 1.05];

    burstTimes.forEach((delay, idx) => {
      const start = ctx.currentTime + delay;

      const whistle = ctx.createOscillator();
      const wGain = ctx.createGain();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(380 + idx * 45, start);
      whistle.frequency.exponentialRampToValueAtTime(1100 + idx * 80, start + 0.16);
      wGain.gain.setValueAtTime(0.001, start);
      wGain.gain.exponentialRampToValueAtTime(0.05, start + 0.04);
      wGain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      whistle.connect(wGain);
      wGain.connect(ctx.destination);
      whistle.start(start);
      whistle.stop(start + 0.19);

      const boomStart = start + 0.16;
      const duration = 0.45;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900 + idx * 250, boomStart);
      filter.Q.value = 0.7;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.28, boomStart);
      nGain.gain.exponentialRampToValueAtTime(0.001, boomStart + duration);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(boomStart);
      noise.stop(boomStart + duration);
    });
  } catch {
    // 무시
  }
}

function cleanMarkdownText(raw: string): string {
  return raw
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^-{3,}$/gm, '')
    .replace(/\*\*/g, '')
    .trim();
}

function parseReportSections(raw: string): { title: string; content: string }[] {
  const cleaned = cleanMarkdownText(raw);
  const regex = /【([^】]+)】([\s\S]*?)(?=【|$)/g;
  const sections: { title: string; content: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    sections.push({
      title: match[1].trim(),
      content: match[2].trim()
    });
  }
  if (sections.length === 0 && cleaned) {
    sections.push({ title: '종합 분석', content: cleaned });
  }
  return sections;
}

function buildLocalAIReport(student: StudentProfile): string {
  const badgeCount = COUNTRIES.filter(c => student.badges[c.id]?.completed).length;
  const monthlyDone = Object.values(student.monthlyMissions).filter(m => m.completed).length;
  const familyDone = FAMILY_MISSIONS.filter(f => student.familyMissions[f.id]?.completed).length;
  const reflectionFilled = Object.values(student.reflections).filter(Boolean).length;

  return [
    `【실천 요약】`,
    `${student.name} 학생은 경제 배지 ${badgeCount}/4개, 월별 실천 미션 ${monthlyDone}건, 자기 성찰 ${reflectionFilled}항목, 가족 미션 ${familyDone}/8개를 성실히 기록했습니다.`,
    `【잘한 점】`,
    badgeCount >= 2
      ? `선택·소비·저축·미래의 나라 질문을 스스로 고민하고 나만의 약속을 또렷하게 세웠습니다.`
      : `경제 여권 활동을 시작하여 자신의 용돈과 소비 습관을 차근차근 돌아보고 있습니다.`,
    `【성장 포인트】`,
    monthlyDone >= 1
      ? `이달의 실천 미션을 통해 생활 속 작은 경제 습관을 꾸준히 실천하고 있는 점이 훌륭합니다.`
      : `이번 달에 실천할 수 있는 작은 미션 하나를 정해 1~4주차 점검을 시작해 보세요.`,
    `【다음 단계 제안】`,
    familyDone >= 4
      ? `가족과 함께하는 미션 참여도가 매우 높습니다. 다음에는 용돈 기입장 쓰기와 저축 목표 달성에 도전해 보세요!`
      : `가족과 함께 미션(냉장고 파먹기, 장보기 예산 등)을 하나씩 함께하며 즐거운 경제 대화를 나누어 보세요.`
  ].join('\n');
}

function buildDefaultTeacherComment(student: StudentProfile): string {
  const badgeCount = COUNTRIES.filter(c => student.badges[c.id]?.completed).length;
  const monthlyDone = Object.values(student.monthlyMissions).filter(m => m.completed).length;
  const familyDone = FAMILY_MISSIONS.filter(f => student.familyMissions[f.id]?.completed).length;

  if (badgeCount === 4 && familyDone === 8) {
    return `${student.name} 학생, 경제 배지 4종과 가족 미션 8가지를 모두 완주하다니 정말 대단해요! 앞으로도 현명하고 따뜻한 경제 습관을 멋지게 이어가길 선생님이 응원합니다.`;
  }
  if (badgeCount >= 2 || monthlyDone >= 1 || familyDone >= 2) {
    return `${student.name} 학생, 스스로 생각하고 생활 속에서 작은 경제 습관을 꾸준히 실천하는 모습이 정말 기특해요! 앞으로의 멋진 성장을 선생님이 항상 응원합니다.`;
  }
  return `${student.name} 학생의 디지털 경제 여권 출발을 진심으로 응원해요! 하나씩 차근차근 도전하며 즐겁게 나만의 경제 습관을 키워 보아요.`;
}

function buildClassAIReport(studentList: StudentProfile[], config: ClassConfig): string {
  const total = studentList.length;
  if (total === 0) {
    return '【학급 요약】\n등록된 학생이 없습니다.\n【강점】\n-\n【보완할 점】\n-\n【지도 제안】\n먼저 학생을 등록해 주세요.';
  }
  const badgeSum = studentList.reduce((acc, s) => acc + COUNTRIES.filter(c => s.badges[c.id]?.completed).length, 0);
  const badgeAll = studentList.filter(s => COUNTRIES.filter(c => s.badges[c.id]?.completed).length === 4).length;
  const monthlyAny = studentList.filter(s => Object.values(s.monthlyMissions).some(m => m.completed)).length;
  const familyAll = studentList.filter(s => FAMILY_MISSIONS.filter(f => s.familyMissions[f.id]?.completed).length === 8).length;
  const school = config.schoolName ? `${config.schoolName} ` : '';

  return [
    `【학급 요약】`,
    `${school}${config.grade}학년 ${config.classNum}반 총 ${total}명의 학생 중 배지 4종 완수 ${badgeAll}명, 월별 미션 참여 ${monthlyAny}명, 가족 미션 완주 ${familyAll}명입니다. 학생 1인당 평균 경제 배지는 ${(badgeSum / total).toFixed(1)}개입니다.`,
    `【강점】`,
    badgeAll >= Math.ceil(total / 2)
      ? `학급 전반적으로 선택·소비·저축·미래의 나라 배지 활동에 매우 적극적으로 참여하고 있습니다.`
      : `경제 여권 활동을 통해 학급 학생들이 자신의 소비와 저축 습관을 차근차근 돌아보고 있습니다.`,
    `【보완할 점】`,
    monthlyAny < total
      ? `아직 월별 실천 미션을 시작하지 않은 학생이 있어, 쉬는 시간이나 아침 활동을 활용해 한 줄 미션부터 정해 보는 지도가 도움이 됩니다.`
      : `모든 학생이 월별 실천 미션에 참여하고 있습니다. 앞으로는 1~4주차 꾸준한 기록과 소감 작성을 이어가면 좋습니다.`,
    `【지도 제안】`,
    `가족 미션 완주 경험이나 용돈 기입장 실천 사례를 학급에서 함께 나누는 발표 시간을 운영해 보세요.`
  ].join('\n');
}

function loadHtml2Pdf(): Promise<any> {
  return new Promise((resolve, reject) => {
    const w = window as any;
    if (w.html2pdf) {
      resolve(w.html2pdf);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    script.onload = () => resolve(w.html2pdf);
    script.onerror = () => reject(new Error('PDF 라이브러리를 불러오지 못했습니다.'));
    document.head.appendChild(script);
  });
}

async function downloadReportAsPDF(title: string, elementId = 'printable-report') {
  const el = document.getElementById(elementId);
  if (!el) return;

  const cloned = el.cloneNode(true) as HTMLElement;
  const origTAs = el.querySelectorAll('textarea');
  const cloneTAs = cloned.querySelectorAll('textarea');
  cloneTAs.forEach((ta, i) => {
    const div = document.createElement('div');
    div.style.whiteSpace = 'pre-wrap';
    div.style.lineHeight = '1.6';
    div.style.fontSize = '12px';
    div.textContent = origTAs[i]?.value || '';
    ta.replaceWith(div);
  });

  const wrapper = document.createElement('div');
  wrapper.style.padding = '16px';
  wrapper.style.background = '#ffffff';
  wrapper.style.color = '#1B2A4A';
  wrapper.style.width = '794px';
  wrapper.appendChild(cloned);
  const holder = document.createElement('div');
  holder.style.position = 'fixed';
  holder.style.left = '-9999px';
  holder.style.top = '0';
  holder.appendChild(wrapper);
  document.body.appendChild(holder);

  try {
    const html2pdf = await loadHtml2Pdf();
    await html2pdf()
      .set({
        margin: [10, 10, 10, 10],
        filename: `${title}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      })
      .from(wrapper)
      .save();
  } finally {
    document.body.removeChild(holder);
  }
}

function buildPrintHtml(title: string, el: HTMLElement): string {
  const cloned = el.cloneNode(true) as HTMLElement;
  cloned.removeAttribute('id');

  const origTAs = el.querySelectorAll('textarea');
  cloned.querySelectorAll('textarea').forEach((ta, i) => {
    const div = document.createElement('div');
    div.style.whiteSpace = 'pre-wrap';
    div.textContent = origTAs[i]?.value || '';
    ta.replaceWith(div);
  });

  const styles = Array.from(document.styleSheets)
    .map(sheet => {
      try {
        const css = Array.from(sheet.cssRules).map(r => r.cssText).join('\n');
        return `<style>${css}</style>`;
      } catch {
        return (sheet.ownerNode as Element | null)?.outerHTML || '';
      }
    })
    .join('\n');

  const safeTitle = title.replace(/[<>&]/g, '');

  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>${safeTitle}</title>
${styles}
<style>
  @page { size: A4; margin: 10mm; }
  html, body { margin: 0; background: #fff; color: #1B2A4A; min-height: 0;
    font-family: 'Gowun Dodum', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #cbd5e1; padding: 6px; }
  tr { break-inside: avoid; }
  h2, h3 { break-after: avoid; }
</style></head><body>${cloned.outerHTML}</body></html>`;
}

function downloadPrintFile(title: string, html: string) {
  const autoPrint = '<script>window.onload = function () { window.print(); };</' + 'script>';
  const blob = new Blob([html.replace('</body>', autoPrint + '</body>')], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openPrintWindow(html: string): boolean {
  const win = window.open('', '_blank');
  if (!win) return false;

  const bar =
    '<style>@media print { .print-bar { display: none !important; } }</style>' +
    '<div class="print-bar" style="padding:12px;text-align:center;background:#FEF3C7">' +
    '<button onclick="window.print()" style="padding:8px 24px;font-size:16px;font-weight:bold">🖨️ 인쇄하기</button>' +
    '<div style="font-size:13px;margin-top:6px">인쇄 창이 안 뜨면 Ctrl+P (Mac은 ⌘+P)를 눌러 주세요.</div></div>';
  const autoPrint =
    '<script>setTimeout(function () { window.focus(); window.print(); }, 500);</' + 'script>';

  win.document.open();
  win.document.write(
    html.replace('<body>', () => '<body>' + bar).replace('</body>', () => autoPrint + '</body>')
  );
  win.document.close();
  return true;
}

function printReportElement(
  title: string,
  showToast: (msg: string) => void,
  elementId = 'printable-report'
) {
  const el = document.getElementById(elementId);
  if (!el) {
    showToast('인쇄할 보고서가 없습니다.');
    return;
  }
  const html = buildPrintHtml(title, el);

  if (window.self !== window.top) {
    if (!openPrintWindow(html)) {
      downloadPrintFile(title, html);
      showToast('새 창이 차단되어 파일로 저장했어요. 팝업을 허용하면 바로 열립니다.');
    }
    return;
  }

  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  frame.onload = () => {
    const win = frame.contentWindow;
    let opened = false;
    if (win) {
      win.addEventListener('beforeprint', () => { opened = true; });
      win.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500));
      try {
        win.focus();
        win.print();
      } catch {
        // 아래에서 파일 저장으로 대체
      }
    }
    setTimeout(() => {
      if (opened) return;
      frame.remove();
      downloadPrintFile(title, html);
      showToast('인쇄 창이 열리지 않아 파일로 저장했어요. 내려받은 파일을 열어 인쇄해 주세요.');
    }, 1000);
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

async function callGeminiReportAPI(apiKey: string, student: StudentProfile): Promise<string> {
  const badgeText = COUNTRIES.map(c => {
    const b = student.badges[c.id];
    return `${c.name}: ${b?.completed ? '완료' : '미완료'} / 답변: ${b?.answer || '없음'} / 약속: ${b?.promise || '없음'}`;
  }).join('\n');
  const monthlyText = MONTHS_ORDER.map(m => {
    const mm = student.monthlyMissions[`${student.selectedYear}-${m}`];
    if (!mm || (!mm.missionText && !mm.reflection)) return null;
    return `${m}월(${mm.completed ? '완료' : '진행중'}): ${mm.missionText} / 소감: ${mm.reflection}`;
  }).filter(Boolean).join('\n') || '기록 없음';
  const familyText = FAMILY_MISSIONS.map(f => {
    const fm = student.familyMissions[f.id];
    if (!fm || !fm.note) return null;
    return `${f.title}: ${fm.note}`;
  }).filter(Boolean).join('\n') || '기록 없음';

  const prompt = `초등학생 디지털 경제 여권 성장 보고서를 작성해 주세요.
절대 ---, ###, ** 같은 마크다운 기호를 쓰지 마세요.
반드시 아래 4개 제목 형식만 사용해 간결하고 따뜻하게 작성하세요:
【실천 요약】
【잘한 점】
【성장 포인트】
【다음 단계 제안】

학생: ${student.grade}학년 ${student.classNum}반 ${student.number}번 ${student.name}
[경제 배지]
${badgeText}
[이달의 미션]
${monthlyText}
[가족 미션]
${familyText}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    }
  );
  if (!res.ok) throw new Error('API 요청 실패');
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('응답이 비어 있습니다.');
  return cleanMarkdownText(text);
}

/* ============================================================================
- 3. 동양인 학생 증명사진 캐릭터 SVG
- ========================================================================== */

function PassportAvatarSVG({ index }: { index: number }) {
  const configs = [
    { bg: '#E8F2FF', skin: '#FBDCC4', hair: '#2C221E', shirt: '#3B82F6', collar: '#FFFFFF', style: 'boy1', glasses: false },
    { bg: '#FFF0F5', skin: '#FDE0C8', hair: '#2B211E', shirt: '#EC4899', collar: '#FFFFFF', style: 'girlLong', glasses: false },
    { bg: '#ECFDF5', skin: '#F8D4B8', hair: '#1F1B1A', shirt: '#10B981', collar: '#FFFFFF', style: 'boy2', glasses: true },
    { bg: '#FFFBEB', skin: '#FDE2CA', hair: '#3B2820', shirt: '#F59E0B', collar: '#FFFFFF', style: 'girlBob', glasses: false },
    { bg: '#F5F3FF', skin: '#F9D8BC', hair: '#231F20', shirt: '#8B5CF6', collar: '#FFFFFF', style: 'girlLong', glasses: true },
    { bg: '#F0F9FF', skin: '#FBDCC4', hair: '#33241D', shirt: '#0EA5E9', collar: '#FFFFFF', style: 'boy1', glasses: true },
    { bg: '#FFF1F2', skin: '#FDE0C8', hair: '#241C1A', shirt: '#F43F5E', collar: '#FFFFFF', style: 'girlBob', glasses: true },
    { bg: '#F0FDF4', skin: '#F8D5B8', hair: '#2C221E', shirt: '#22C55E', collar: '#FFFFFF', style: 'boy2', glasses: false }
  ];
  const c = configs[index % configs.length];

  return (
    <svg viewBox="0 0 120 145" className="w-full h-full block" aria-hidden="true">
      <rect width="120" height="145" fill={c.bg} />
      {c.style === 'girlLong' && (
        <path
          d="M27 56 C24 84, 22 110, 26 132 L46 132 L46 84 L74 84 L74 132 L94 132 C98 110, 96 84, 93 56 C92 31, 78 18, 60 18 C42 18, 28 31, 27 56 Z"
          fill={c.hair}
        />
      )}
      {c.style === 'girlBob' && (
        <path
          d="M28 54 C26 74, 27 89, 34 98 L46 98 L46 78 L74 78 L74 98 L86 98 C93 89, 94 74, 92 54 C91 31, 78 18, 60 18 C42 18, 29 31, 28 54 Z"
          fill={c.hair}
        />
      )}
      <path d="M14 145 C16 116, 36 105, 60 105 C84 105, 104 116, 106 145 Z" fill={c.shirt} />
      <rect x="50" y="84" width="20" height="26" rx="6" fill={c.skin} />
      <path d="M50 88 Q60 95 70 88 L70 93 Q60 100 50 93 Z" fill="#000000" opacity="0.06" />
      <polygon points="48,105 60,120 72,105 66,101 60,109 54,101" fill={c.collar} />
      <ellipse cx="32" cy="60" rx="5.5" ry="7.5" fill={c.skin} />
      <ellipse cx="88" cy="60" rx="5.5" ry="7.5" fill={c.skin} />
      <ellipse cx="60" cy="59" rx="26.5" ry="29.5" fill={c.skin} />
      {(c.style === 'girlLong' || c.style === 'girlBob') && (
        <path
          d="M32 52 C32 31, 45 20, 60 20 C75 20, 88 31, 88 52 C81 40, 72 37, 60 39 C48 37, 39 40, 32 52 Z"
          fill={c.hair}
        />
      )}
      {c.style === 'boy1' && (
        <path
          d="M31 53 C30 28, 44 19, 60 19 C76 19, 90 28, 89 53 C84 41, 74 37, 63 40 C51 42, 40 39, 31 53 Z"
          fill={c.hair}
        />
      )}
      {c.style === 'boy2' && (
        <path
          d="M31 54 C30 29, 43 18, 60 18 C77 18, 90 29, 89 54 C82 37, 68 38, 56 36 C44 38, 36 43, 31 54 Z"
          fill={c.hair}
        />
      )}
      <path d="M44 50 Q49 48 54 50" stroke={c.hair} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M66 50 Q71 48 76 50" stroke={c.hair} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="49" cy="57" r="3" fill="#1E293B" />
      <circle cx="71" cy="57" r="3" fill="#1E293B" />
      <circle cx="50" cy="56" r="1" fill="#FFFFFF" />
      <circle cx="72" cy="56" r="1" fill="#FFFFFF" />
      {c.glasses && (
        <g stroke="#334155" strokeWidth="1.8" fill="none">
          <circle cx="49" cy="57" r="7.5" />
          <circle cx="71" cy="57" r="7.5" />
          <line x1="56.5" y1="57" x2="63.5" y2="57" />
        </g>
      )}
      <ellipse cx="42" cy="65" rx="4.5" ry="2.5" fill="#FCA5A5" opacity="0.55" />
      <ellipse cx="78" cy="65" rx="4.5" ry="2.5" fill="#FCA5A5" opacity="0.55" />
      <path d="M52 70 Q60 77 68 70" stroke="#9A3412" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function StudentPhotoDisplay({ photo }: { photo: string }) {
  if (photo && photo.startsWith('data:image')) {
    return <img src={photo} alt="학생 증명사진" className="w-full h-full object-cover" />;
  }
  const idx = photo?.startsWith('avatar:') ? parseInt(photo.split(':')[1] || '0', 10) : 0;
  return <PassportAvatarSVG index={isNaN(idx) ? 0 : idx} />;
}

/* ============================================================================
- 4. 공통 팝업 & 효과 컴포넌트
- ========================================================================== */

function ConfettiLayer() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 17) % 100}%`,
        color: ['#F59E0B', '#EF4444', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'][i % 6],
        delay: `${(i % 7) * 0.12}s`,
        duration: `${1.8 + (i % 4) * 0.35}s`
      })),
    []
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map(p => (
        <span
          key={p.id}
          className="absolute -top-4 w-2.5 h-3.5 rounded-xs"
          style={{
            left: p.left,
            backgroundColor: p.color,
            animation: `confettiFall ${p.duration} ease-in ${p.delay} forwards`
          }}
        />
      ))}
    </div>
  );
}

function FireworksLayer() {
  const bursts = [
    { top: '22%', left: '24%', color: '#FBBF24', delay: '0s' },
    { top: '18%', left: '72%', color: '#F472B6', delay: '0.25s' },
    { top: '36%', left: '50%', color: '#34D399', delay: '0.45s' },
    { top: '28%', left: '84%', color: '#60A5FA', delay: '0.65s' },
    { top: '32%', left: '14%', color: '#A78BFA', delay: '0.8s' }
  ];
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bursts.map((b, i) => (
        <div
          key={i}
          className="absolute w-4 h-4 rounded-full"
          style={{
            top: b.top,
            left: b.left,
            backgroundColor: b.color,
            boxShadow: `0 0 0 6px ${b.color}55, 0 0 28px 10px ${b.color}`,
            animation: `fireworkBurst 1.2s ease-out ${b.delay} infinite`
          }}
        />
      ))}
    </div>
  );
}

function MissionCompletePopup({
  title,
  message,
  onClose,
  buttonLabel = '좋아요!',
  isFireworks = false
}: {
  title: string;
  message: string;
  onClose: () => void;
  buttonLabel?: string;
  isFireworks?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      {isFireworks ? <FireworksLayer /> : <ConfettiLayer />}
      <div
        className="relative z-10 max-w-sm w-full rounded-3xl bg-white border-4 border-[#D4AF37] p-7 text-center shadow-2xl space-y-4"
        style={{ animation: 'popIn 0.35s ease-out' }}
      >
        <div className="text-6xl">{isFireworks ? '🎆' : '🎉'}</div>
        <h3 className="text-2xl font-extrabold text-[#1B2A4A]">{title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-sm hover:bg-[#243B67] transition shadow-md"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}

function NoticePopup({
  title,
  message,
  onClose
}: {
  title: string;
  message: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="max-w-xs w-full rounded-3xl bg-white border-2 border-amber-300 p-6 text-center shadow-2xl space-y-3">
        <div className="text-4xl">💡</div>
        <h4 className="text-lg font-extrabold text-[#1B2A4A]">{title}</h4>
        <p className="text-xs text-slate-600 leading-relaxed">{message}</p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-amber-400 text-[#1B2A4A] font-extrabold text-xs hover:bg-amber-300 transition"
        >
          확인했어요
        </button>
      </div>
    </div>
  );
}

function PassportBookShell({
  leftPage,
  rightPage,
  children
}: {
  leftPage: string;
  rightPage: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto pb-2">
      <div className="relative min-w-[680px] max-w-5xl mx-auto rounded-[28px] p-3 sm:p-4 bg-gradient-to-br from-[#0F1D3A] via-[#1B2A4A] to-[#0C1830] shadow-[0_24px_55px_rgba(12,24,48,0.45)] border-2 border-[#D4AF37]/65">
        <div className="relative rounded-[20px] overflow-hidden border border-[#C9B48A] bg-[#FBF6EA] shadow-[inset_0_0_24px_rgba(138,117,78,0.18)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #1B2A4A 1px, transparent 1px), linear-gradient(to bottom, #1B2A4A 1px, transparent 1px)',
              backgroundSize: '20px 20px'
            }}
          />
          <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-8 z-20 bg-gradient-to-r from-transparent via-[#1B2A4A]/20 to-transparent flex flex-col items-center justify-evenly py-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="w-[2px] h-3 rounded-full bg-[#1B2A4A]/35" />
            ))}
          </div>

          <div className="relative z-10">{children}</div>

          <div className="relative z-10 grid grid-cols-12 border-t border-[#D6C5A3] bg-[#F4ECD8]/90 text-[10px] font-black tracking-[0.2em] text-[#8A754E]">
            <div className="col-span-6 px-6 py-2 flex justify-between items-center border-r border-[#D6C5A3]">
              <span>REPUBLIC OF ECONOMY</span>
              <span>PAGE {leftPage}</span>
            </div>
            <div className="col-span-6 px-6 py-2 flex justify-between items-center">
              <span>PAGE {rightPage}</span>
              <span>DIGITAL PASSPORT</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
- 5. 학생 화면 컴포넌트들
- ========================================================================== */

function CountryIllustration({ emoji, completed }: { emoji: string; completed: boolean }) {
  return (
    <div
      className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl border-2 transition-all duration-300 ${
        completed
          ? 'bg-white border-[#D4AF37] shadow-[0_6px_16px_rgba(212,175,55,0.35)] scale-105'
          : 'bg-slate-100 border-slate-300 grayscale opacity-45'
      }`}
    >
      {emoji}
    </div>
  );
}

function BadgesView({
  student,
  updateStudent,
  onGoHome
}: {
  student: StudentProfile;
  updateStudent: (fn: (s: StudentProfile) => StudentProfile) => void;
  onGoHome: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(COUNTRIES[0].id);
  const [notice, setNotice] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ title: string; message: string; goHome?: boolean } | null>(null);

  const activeCountry = COUNTRIES.find(c => c.id === selectedId) || COUNTRIES[0];
  const entry = student.badges[activeCountry.id] || { answer: '', promise: '', completed: false };
  const completedCount = COUNTRIES.filter(c => student.badges[c.id]?.completed).length;

  const handleSave = () => {
    if (!entry.answer.trim() || !entry.promise.trim()) {
      setNotice('질문에 대한 답변과 나의 약속을 모두 입력해 주세요!');
      return;
    }
    const wasAllDone = completedCount === COUNTRIES.length;
    const nextCompletedCount = entry.completed ? completedCount : completedCount + 1;
    updateStudent(s => ({
      ...s,
      badges: {
        ...s.badges,
        [activeCountry.id]: {
          ...entry,
          completed: true,
          completedAt: new Date().toLocaleDateString('ko-KR')
        }
      }
    }));
    playCelebrationSound();
    if (!wasAllDone && nextCompletedCount === COUNTRIES.length) {
      setPopup({
        title: '4가지 경제 배지 완수! 🏅',
        message: '선택·소비·저축·미래의 나라 배지를 모두 모았어요!\n여권 홈으로 돌아가 다음 단계에 도전해 볼까요?',
        goHome: true
      });
    } else {
      setPopup({
        title: `${activeCountry.name} 배지 획득!`,
        message: `${activeCountry.badgeName}가 활성화되었어요!\n참 잘했어요!`
      });
    }
  };

  return (
    <div className="grid grid-cols-12">
      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-br from-[#FBF6EA] via-[#FDF9F0] to-[#F1E7D2] border-r border-[#D6C5A3] flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="border-b-2 border-[#1B2A4A]/15 pb-3">
            <h2 className="text-xl font-extrabold text-[#1B2A4A]">🏅 나의 경제 배지</h2>
            <p className="text-xs text-slate-500 mt-0.5">4개 나라의 질문을 풀고 나만의 배지를 모아 보세요!</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {COUNTRIES.map(c => {
              const done = Boolean(student.badges[c.id]?.completed);
              const isSelected = selectedId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition flex flex-col items-center text-center gap-2 bg-gradient-to-br ${c.color} ${
                    isSelected ? 'ring-2 ring-[#1B2A4A] shadow-md' : ''
                  }`}
                >
                  <CountryIllustration emoji={c.emoji} completed={done} />
                  <div>
                    <div className={`text-xs font-extrabold ${c.accent}`}>{c.name}</div>
                    <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                      {done ? '✅ 획득 완료' : '도전 중'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="rounded-2xl bg-white/85 border border-[#D6C5A3] p-3.5 space-y-2">
          <div className="flex justify-between text-xs font-extrabold text-[#1B2A4A]">
            <span>배지 달성 현황</span>
            <span>{completedCount} / {COUNTRIES.length}</span>
          </div>
          <div className="h-3 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#D4AF37] to-amber-500 transition-all duration-500"
              style={{ width: `${(completedCount / COUNTRIES.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-bl from-[#FBF6EA] via-[#FDF9F0] to-[#F3EAD5] flex flex-col justify-between space-y-3">
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 border-b-2 border-[#1B2A4A]/15 pb-2.5">
            <CountryIllustration emoji={activeCountry.emoji} completed={entry.completed} />
            <div>
              <div className="text-[10px] font-black tracking-[0.18em] text-[#8A754E]">BADGE MISSION</div>
              <h3 className="text-lg font-extrabold text-[#1B2A4A]">{activeCountry.name}</h3>
              <p className="text-xs text-slate-600">{activeCountry.desc}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div className="rounded-xl bg-white/90 border border-slate-200 px-3 py-2">
              <div className="text-[11px] font-extrabold text-[#1B2A4A]">1. 오늘 배운 경제 개념</div>
              <div className="text-xs font-bold text-blue-800 mt-0.5">{activeCountry.concepts}</div>
            </div>
            <div className="rounded-xl bg-white/90 border border-slate-200 px-3 py-2">
              <div className="text-[11px] font-extrabold text-[#1B2A4A]">2. 핵심 경제 습관</div>
              <div className="text-xs text-slate-700 mt-0.5">{activeCountry.coreHabit}</div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-extrabold text-[#1B2A4A]">3. 핵심 질문에 대한 나의 답변</label>
            <div className="text-[11px] text-slate-600 font-bold">{activeCountry.question}</div>
            <textarea
              rows={2}
              value={entry.answer}
              onChange={e =>
                updateStudent(s => ({
                  ...s,
                  badges: { ...s.badges, [activeCountry.id]: { ...entry, answer: e.target.value } }
                }))
              }
              placeholder={activeCountry.placeholder}
              className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs outline-none focus:border-[#1B2A4A]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-extrabold text-blue-900">4. 나의 경제 습관 실천 약속</label>
            <div className="text-[11px] text-slate-500">오늘부터 생활 속에서 실천해 볼 나만의 약속을 한 문장으로 적어 보세요.</div>
            <input
              type="text"
              value={entry.promise}
              onChange={e =>
                updateStudent(s => ({
                  ...s,
                  badges: { ...s.badges, [activeCountry.id]: { ...entry, promise: e.target.value } }
                }))
              }
              placeholder={activeCountry.promisePlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-[#1B2A4A]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3 rounded-2xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-sm hover:bg-[#253B66] transition shadow-md"
        >
          {entry.completed ? '🏅 배지 기록 수정 저장' : '🏅 저장 & 경제 배지 받기'}
        </button>
      </div>

      {notice && <NoticePopup title="조금만 더 작성해 주세요!" message={notice} onClose={() => setNotice(null)} />}
      {popup && (
        <MissionCompletePopup
          title={popup.title}
          message={popup.message}
          buttonLabel={popup.goHome ? '여권 홈으로 이동' : '확인'}
          onClose={() => {
            const goHome = popup.goHome;
            setPopup(null);
            if (goHome) onGoHome();
          }}
        />
      )}
    </div>
  );
}

function MonthlyMissionView({
  student,
  updateStudent
}: {
  student: StudentProfile;
  updateStudent: (fn: (s: StudentProfile) => StudentProfile) => void;
}) {
  const [selectedMonth, setSelectedMonth] = useState<number>(3);
  const [notice, setNotice] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ title: string; message: string } | null>(null);

  const key = `${student.selectedYear}-${selectedMonth}`;
  const entry: MonthlyEntry = student.monthlyMissions[key] || {
    missionText: '',
    reflection: '',
    weeks: { '1': '', '2': '', '3': '', '4': '' },
    completed: false
  };

  const season = getSeasonStyle(selectedMonth);
  const completedWeekCount = ['1', '2', '3', '4'].filter(w => entry.weeks?.[w] === 'done').length;
  const stages = [
    { icon: '🌰', label: '씨앗' },
    { icon: '🌱', label: '새싹' },
    { icon: '🌿', label: '잎사귀' },
    { icon: '🌼', label: '꽃' },
    { icon: '🍎', label: '열매' }
  ];
  const currentStage = stages[Math.min(completedWeekCount, 4)];

  const updateEntry = (patch: Partial<MonthlyEntry>) => {
    updateStudent(s => ({
      ...s,
      monthlyMissions: {
        ...s.monthlyMissions,
        [key]: { ...entry, ...patch }
      }
    }));
  };

  const handleCompleteMonth = () => {
    if (!entry.missionText.trim()) {
      setNotice('이달의 실천 미션 내용을 먼저 입력해 주세요!');
      return;
    }
    const allWeeksChecked = ['1', '2', '3', '4'].every(w => Boolean(entry.weeks?.[w]));
    if (!allWeeksChecked) {
      setNotice('1~4주차 실천 점검을 모두 선택해야 열매 스탬프를 받을 수 있어요!');
      return;
    }
    if (!entry.reflection.trim()) {
      setNotice('한 줄 소감을 입력해야 열매 스탬프를 받을 수 있어요!');
      return;
    }
    updateEntry({ completed: true, completedAt: new Date().toLocaleDateString('ko-KR') });
    playCelebrationSound();
    setPopup({
      title: `${selectedMonth}월 실천 미션 완료! 🍎`,
      message: `${selectedMonth}월 열매 스탬프가 찍혔어요!\n꾸준히 실천한 멋진 모습이에요!`
    });
  };

  return (
    <div className="grid grid-cols-12 items-stretch">
      <div className={`col-span-6 p-5 sm:p-6 bg-gradient-to-br ${season.pageLeft} border-r border-[#D6C5A3] flex flex-col justify-between space-y-4 h-full transition-colors duration-500`}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1B2A4A]/15 pb-3 min-h-[58px]">
            <div>
              <h2 className="text-xl font-extrabold text-[#1B2A4A]">🌱 이달의 실천 미션</h2>
              <p className="text-xs text-slate-500 mt-0.5">{student.selectedYear}학년도 월별 미션을 실천해 보세요!</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={student.selectedYear <= DEFAULT_YEAR}
                onClick={() => updateStudent(s => ({ ...s, selectedYear: Math.max(DEFAULT_YEAR, s.selectedYear - 1) }))}
                className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ◀
              </button>
              <span className="px-2 py-1 rounded-lg bg-white/90 border border-slate-200 text-[#1B2A4A] text-xs font-extrabold">
                {student.selectedYear}년
              </span>
              <button
                type="button"
                onClick={() => updateStudent(s => ({ ...s, selectedYear: s.selectedYear + 1 }))}
                className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold hover:bg-slate-50"
              >
                ▶
              </button>
              <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${season.pill}`}>
                {season.badge}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {MONTHS_ORDER.map(m => {
              const mEntry = student.monthlyMissions[`${student.selectedYear}-${m}`];
              const done = Boolean(mEntry?.completed);
              const active = selectedMonth === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMonth(m)}
                  className={`py-4 px-2 rounded-2xl border-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-[#1B2A4A] text-[#F3DE8A] border-[#D4AF37] shadow-md'
                      : done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {m}월 {done ? '🍎' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`rounded-3xl border-2 p-3.5 bg-gradient-to-br space-y-2.5 ${season.cardBg} ${season.border}`}>
          <div className="flex items-center gap-3">
            <div className="text-4xl">{currentStage.icon}</div>
            <div>
              <div className={`text-sm font-extrabold ${season.title}`}>{selectedMonth}월 성장 단계: {currentStage.label}</div>
              <div className={`text-xs ${season.sub}`}>1~4주차 실천을 완료하면 열매가 맺혀요! ({completedWeekCount}/4주)</div>
            </div>
          </div>
          <div className="w-full h-3 bg-white rounded-full overflow-hidden border border-slate-200">
            <div
              className={`h-full bg-gradient-to-r ${season.bar} transition-all duration-500`}
              style={{ width: `${(completedWeekCount / 4) * 100}%` }}
            />
          </div>
          <div className="grid grid-cols-5 gap-1 text-center pt-0.5">
            {stages.map((st, idx) => (
              <div
                key={st.label}
                className={`rounded-xl py-1.5 px-1 border text-[10px] font-bold transition ${
                  completedWeekCount >= idx
                    ? 'bg-white border-emerald-300 text-emerald-900 shadow-xs'
                    : 'bg-white/40 border-slate-200 text-slate-400 grayscale'
                }`}
              >
                <div className="text-lg">{st.icon}</div>
                <div className="truncate">{st.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`col-span-6 p-5 bg-gradient-to-bl ${season.pageRight} flex flex-col justify-between gap-3 transition-colors duration-500 h-full`}>
        <div className="space-y-2.5">
          <div className="border-b-2 border-[#1B2A4A]/15 pb-2.5 flex items-center justify-between min-h-[54px]">
            <h3 className="text-xl font-extrabold text-[#1B2A4A]">{selectedMonth}월 미션 기록장</h3>
            <span className="text-[11px] font-bold text-slate-500">{entry.completed ? '🍎 완료됨' : '진행 중'}</span>
          </div>

          <div>
            <label className="text-[11px] font-extrabold text-slate-600 block mb-1">추천 미션 선택</label>
            <select
              value=""
              onChange={e => {
                if (e.target.value) updateEntry({ missionText: e.target.value });
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none"
            >
              <option value="">추천 미션 고르기...</option>
              {RECOMMENDED_MISSIONS.map(rm => (
                <option key={rm} value={rm}>{rm}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-extrabold text-[#1B2A4A] block mb-1">나만의 실천 미션</label>
            <input
              type="text"
              value={entry.missionText}
              onChange={e => updateEntry({ missionText: e.target.value })}
              placeholder="예: 편의점 간식 일주일에 1번만 사 먹기"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#1B2A4A]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-extrabold text-[#1B2A4A]">1~4주차 실천 점검 (모두 선택)</div>
            <div className="space-y-1">
              {['1', '2', '3', '4'].map(w => (
                <div key={w} className="flex items-center justify-between gap-3 rounded-xl bg-white/95 border border-slate-200 px-3 py-1.5">
                  <span className="text-xs font-extrabold text-[#1B2A4A] whitespace-nowrap">{w}주차</span>
                  <select
                    value={entry.weeks?.[w] || ''}
                    onChange={e =>
                      updateEntry({
                        weeks: { ...entry.weeks, [w]: e.target.value }
                      })
                    }
                    className="flex-1 max-w-[210px] px-2.5 py-1 rounded-lg border border-slate-300 text-[11px] font-bold bg-slate-50 outline-none"
                  >
                    <option value="">선택</option>
                    <option value="done">😊 실천했어요.</option>
                    <option value="effort">😅 조금 더 노력할래요.</option>
                    <option value="none">😞 실천하지 못했어요.</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-extrabold text-[#1B2A4A] block mb-1">한 줄 소감 (필수)</label>
            <textarea
              rows={2}
              value={entry.reflection}
              onChange={e => updateEntry({ reflection: e.target.value })}
              placeholder="이번 달 미션을 하며 느낀 점을 적어 보세요."
              className="w-full rounded-xl border border-slate-300 bg-white p-2 text-xs outline-none focus:border-[#1B2A4A]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleCompleteMonth}
          className="w-full py-2.5 rounded-2xl bg-emerald-700 text-white font-extrabold text-sm hover:bg-emerald-800 transition shadow-md"
        >
          {entry.completed ? '🍎 수정 저장 & 열매 스탬프 유지' : '🍎 완료 & 열매 스탬프 받기'}
        </button>
      </div>

      {notice && <NoticePopup title="조금만 더 작성해 주세요!" message={notice} onClose={() => setNotice(null)} />}
      {popup && (
        <MissionCompletePopup
          title={popup.title}
          message={popup.message}
          onClose={() => setPopup(null)}
        />
      )}
    </div>
  );
}

function GrowthRecordView({
  student,
  updateStudent
}: {
  student: StudentProfile;
  updateStudent: (fn: (s: StudentProfile) => StudentProfile) => void;
}) {
  const [activePeriod, setActivePeriod] = useState<string>(REFLECTION_PERIODS[0]);
  const [notice, setNotice] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ title: string; message: string } | null>(null);

  const handleSaveReflection = () => {
    const allSelected = REFLECTION_HABITS.every(h => Boolean(student.reflections[`${h.id}-${activePeriod}`]));
    if (!allSelected) {
      setNotice('4가지 경제 습관을 모두 선택해야 저장할 수 있어요!');
      return;
    }
    playCelebrationSound();
    setPopup({
      title: `${activePeriod} 자기 성찰 완료! 🌟`,
      message: '스스로의 경제 습관을 멋지게 돌아보았어요!'
    });
  };

  return (
    <div className="grid grid-cols-12">
      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-br from-[#FBF6EA] via-[#FDF9F0] to-[#F1E7D2] border-r border-[#D6C5A3] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#1B2A4A]/15 pb-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#1B2A4A]">📅 나의 성장 기록</h2>
            <p className="text-xs text-slate-500 mt-0.5">{student.selectedYear}학년도 12개월 성장 달력</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={student.selectedYear <= DEFAULT_YEAR}
              onClick={() => updateStudent(s => ({ ...s, selectedYear: Math.max(DEFAULT_YEAR, s.selectedYear - 1) }))}
              className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              ◀
            </button>
            <span className="px-2 py-1 rounded-lg bg-purple-100 text-purple-800 text-xs font-extrabold">
              {student.selectedYear}년
            </span>
            <button
              type="button"
              onClick={() => updateStudent(s => ({ ...s, selectedYear: s.selectedYear + 1 }))}
              className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs font-extrabold hover:bg-slate-50"
            >
              ▶
            </button>
            {student.selectedYear !== DEFAULT_YEAR && (
              <button
                type="button"
                onClick={() => updateStudent(s => ({ ...s, selectedYear: DEFAULT_YEAR }))}
                className="px-2 py-1 rounded-lg bg-[#1B2A4A] text-[#F3DE8A] text-[10px] font-extrabold"
              >
                2027년으로 이동
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {MONTHS_ORDER.map(m => {
            const mm = student.monthlyMissions[`${student.selectedYear}-${m}`];
            const done = Boolean(mm?.completed);
            return (
              <div
                key={m}
                className={`rounded-2xl p-3 border-2 text-center ${
                  done ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-xs font-extrabold text-[#1B2A4A]">{m}월</div>
                <div className="text-2xl my-1">{done ? '🍎' : '🌱'}</div>
                <div className="text-[10px] font-bold text-slate-500 truncate">
                  {done ? '미션 완료' : '도전 대기'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-bl from-[#FBF6EA] via-[#FDF9F0] to-[#F3EAD5] flex flex-col justify-between space-y-4 h-full">
        <div className="space-y-4">
          <div className="border-b-2 border-[#1B2A4A]/15 pb-3 min-h-[58px] flex flex-col justify-center">
            <h3 className="text-base font-extrabold text-[#1B2A4A]">🌟 4가지 경제 습관 자기 성찰</h3>
            <p className="text-xs text-slate-500 mt-0.5">시기별로 나의 습관을 스스로 체크해 보세요.</p>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {REFLECTION_PERIODS.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => setActivePeriod(p)}
                className={`py-2 rounded-xl text-[11px] font-extrabold border transition ${
                  activePeriod === p
                    ? 'bg-[#1B2A4A] text-[#F3DE8A] border-[#D4AF37]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {REFLECTION_HABITS.map(h => {
              const rKey = `${h.id}-${activePeriod}`;
              const val = student.reflections[rKey] || '';
              return (
                <div key={h.id} className="rounded-2xl bg-white border border-slate-200 p-3 space-y-1.5">
                  <div className="text-xs font-extrabold text-[#1B2A4A]">{h.label}</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['잘해요 😊', '보통이에요 🙂', '노력할래요 😅'].map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          updateStudent(s => ({
                            ...s,
                            reflections: { ...s.reflections, [rKey]: opt }
                          }))
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-bold border transition ${
                          val === opt
                            ? 'bg-purple-600 text-white border-purple-700'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveReflection}
          className="w-full py-3 rounded-2xl bg-purple-700 text-white font-extrabold text-sm hover:bg-purple-800 transition shadow-md"
        >
          🌟 {activePeriod} 성찰 저장하기
        </button>
      </div>
      {notice && <NoticePopup title="모두 선택해 주세요!" message={notice} onClose={() => setNotice(null)} />}
      {popup && (
        <MissionCompletePopup
          title={popup.title}
          message={popup.message}
          onClose={() => setPopup(null)}
        />
      )}
    </div>
  );
}

function FamilyMissionView({
  student,
  updateStudent,
  spreadPage,
  onChangeSpread
}: {
  student: StudentProfile;
  updateStudent: (fn: (s: StudentProfile) => StudentProfile) => void;
  spreadPage: 1 | 2;
  onChangeSpread: (p: 1 | 2) => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const [stampOverlay, setStampOverlay] = useState<{ title: string; emoji: string; date: string } | null>(null);
  const [popup, setPopup] = useState<{ title: string; message: string; isFireworks?: boolean } | null>(null);

  const completedCount = FAMILY_MISSIONS.filter(f => student.familyMissions[f.id]?.completed).length;
  const startIdx = spreadPage === 1 ? 0 : 4;
  const leftMissions = FAMILY_MISSIONS.slice(startIdx, startIdx + 2);
  const rightMissions = FAMILY_MISSIONS.slice(startIdx + 2, startIdx + 4);

  const handleComplete = (id: string, title: string) => {
    const entry = student.familyMissions[id] || { note: '', completed: false };
    const mission = FAMILY_MISSIONS.find(f => f.id === id);
    if (!entry.note.trim()) {
      setNotice(`"${title}" 미션의 한 줄 소감을 먼저 입력해 주세요!`);
      return;
    }
    const today = new Date().toLocaleDateString('ko-KR');
    const nextDone = entry.completed ? completedCount : completedCount + 1;
    updateStudent(s => ({
      ...s,
      familyMissions: {
        ...s.familyMissions,
        [id]: { ...entry, completed: true, completedAt: today }
      }
    }));

    playStampSound();
    setStampOverlay({
      title,
      emoji: mission?.emoji || '💮',
      date: today
    });

    setTimeout(() => {
      setStampOverlay(null);
      if (nextDone === FAMILY_MISSIONS.length) {
        playFireworksSound();
        playCelebrationSound();
        setPopup({
          title: '가족 여행 완주 축하해요! 🎆',
          message: '8가지 가족 미션을 모두 완주했어요!\n가족과 함께 만든 멋진 추억이에요!',
          isFireworks: true
        });
      }
    }, 950);
  };

  const renderCard = (m: (typeof FAMILY_MISSIONS)[number], idx: number, theme: string) => {
    const fm = student.familyMissions[m.id] || { note: '', completed: false };
    return (
      <div key={m.id} className={`h-full flex flex-col justify-between rounded-2xl border-2 p-3.5 bg-gradient-to-br space-y-2 relative overflow-hidden ${theme}`}>
        {fm.completed && (
          <div className="pointer-events-none absolute top-2 right-2 w-16 h-16 rounded-full border-2 border-dashed border-rose-500 bg-rose-50/90 flex flex-col items-center justify-center -rotate-12 shadow-sm z-10">
            <span className="text-[7px] font-black tracking-widest text-rose-500">PASSPORT</span>
            <span className="text-[11px] font-black text-rose-700 leading-none my-0.5">완료!</span>
            <span className="text-[7px] font-bold text-rose-500">{fm.completedAt || 'STAMP'}</span>
          </div>
        )}
        <div className="flex items-start gap-2.5">
          <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-2xl shrink-0 shadow-xs">
            {m.emoji}
          </div>
          <div className="min-w-0 flex-1 pr-14">
            <div className="text-[10px] font-black text-slate-400">MISSION 0{idx + 1}</div>
            <div className="text-xs font-extrabold text-[#1B2A4A]">{m.title}</div>
            <div className="text-[11px] text-slate-600 leading-snug min-h-[34px]">{m.desc}</div>
          </div>
        </div>
        <div className="space-y-2">
          <textarea
            rows={2}
            value={fm.note}
            onChange={e =>
              updateStudent(s => ({
                ...s,
                familyMissions: {
                  ...s.familyMissions,
                  [m.id]: { ...fm, note: e.target.value }
                }
              }))
            }
            placeholder="가족과 함께한 이야기나 소감을 적어 주세요!"
            className="w-full rounded-xl border border-slate-200 bg-white/95 p-2 text-[11px] outline-none focus:border-[#1B2A4A]"
          />
          <button
            type="button"
            onClick={() => handleComplete(m.id, m.title)}
            className={`w-full py-2 rounded-xl text-xs font-extrabold transition ${
              fm.completed
                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                : 'bg-[#1B2A4A] text-[#F3DE8A] hover:bg-[#243B67]'
            }`}
          >
            {fm.completed ? '✨ 수정 저장하기' : '💮 완료 & 스탬프 찍기'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-12 items-stretch">
      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-br from-[#FBF6EA] via-[#FDF9F0] to-[#F1E7D2] border-r border-[#D6C5A3] space-y-3 flex flex-col justify-between h-full">
        <div className="flex flex-col flex-1 space-y-3">
          <div className="flex items-center justify-between border-b-2 border-[#1B2A4A]/15 pb-2.5 min-h-[54px]">
            <div>
              <h2 className="text-lg font-extrabold text-[#1B2A4A]">🏡 가족과 함께 ({spreadPage === 1 ? '1/2' : '2/2'})</h2>
              <p className="text-[11px] text-slate-500">가족 여행 스탬프 {completedCount}/8 완료</p>
            </div>
          </div>
          <div className="flex-1 grid grid-rows-2 gap-3">
            {leftMissions.map((m, i) => {
              const globalIdx = startIdx + i;
              const theme = student.familyMissions[m.id]?.completed
                ? 'from-amber-50 via-yellow-50/70 to-rose-50/40 border-[#D4AF37]'
                : 'from-sky-50/70 to-white border-sky-200';
              return renderCard(m, globalIdx, theme);
            })}
          </div>
        </div>
        <div className="pt-2 flex justify-start min-h-[38px]">
          {spreadPage === 2 && (
            <button
              type="button"
              onClick={() => onChangeSpread(1)}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-extrabold text-[#1B2A4A] hover:bg-slate-50"
            >
              ◀ 이전 쪽 (9~10쪽)
            </button>
          )}
        </div>
      </div>

      <div className="col-span-6 p-5 sm:p-6 bg-gradient-to-bl from-[#FBF6EA] via-[#FDF9F0] to-[#F3EAD5] space-y-3 flex flex-col justify-between h-full">
        <div className="flex flex-col flex-1 space-y-3">
          <div className="border-b-2 border-[#1B2A4A]/15 pb-2.5 text-right min-h-[54px] flex flex-col justify-center">
            <div className="text-[10px] font-black tracking-[0.18em] text-[#8A754E]">FAMILY TRAVEL STAMPS</div>
            <div className="text-xs font-extrabold text-[#1B2A4A]">8가지 스탬프를 모두 모으면 불꽃놀이가 터져요! 🎆</div>
          </div>
          <div className="flex-1 grid grid-rows-2 gap-3">
            {rightMissions.map((m, i) => {
              const globalIdx = startIdx + 2 + i;
              const theme = student.familyMissions[m.id]?.completed
                ? 'from-amber-50 via-yellow-50/70 to-rose-50/40 border-[#D4AF37]'
                : 'from-rose-50/70 to-white border-rose-200';
              return renderCard(m, globalIdx, theme);
            })}
          </div>
        </div>
        <div className="pt-2 flex justify-end min-h-[38px]">
          {spreadPage === 1 && (
            <button
              type="button"
              onClick={() => onChangeSpread(2)}
              className="px-3 py-1.5 rounded-xl bg-[#1B2A4A] text-[#F3DE8A] text-xs font-extrabold hover:bg-[#243B67]"
            >
              다음 쪽 (11~12쪽) ▶
            </button>
          )}
        </div>
      </div>

      {notice && <NoticePopup title="소감을 적어 주세요!" message={notice} onClose={() => setNotice(null)} />}
      {stampOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[1px] pointer-events-none">
          <div
            className="w-52 h-52 rounded-full border-[6px] border-dashed border-rose-600 bg-rose-50/95 shadow-2xl flex flex-col items-center justify-center text-center p-4"
            style={{ animation: 'stampSlam 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
          >
            <div className="text-[10px] font-black tracking-[0.2em] text-rose-600">PASSPORT STAMP</div>
            <div className="text-4xl my-1">{stampOverlay.emoji}</div>
            <div className="text-lg font-black text-rose-700 leading-tight">미션 완료!</div>
            <div className="text-[11px] font-extrabold text-rose-800 mt-0.5 line-clamp-1">{stampOverlay.title}</div>
            <div className="text-[10px] font-bold text-rose-500 mt-1 border-t border-rose-300 pt-1">{stampOverlay.date}</div>
          </div>
        </div>
      )}
      {popup && (
        <MissionCompletePopup
          title={popup.title}
          message={popup.message}
          isFireworks={popup.isFireworks}
          onClose={() => setPopup(null)}
        />
      )}
    </div>
  );
}

/* ============================================================================
- 6. 교사 대시보드 & 학생 성장 보고서
- ========================================================================== */

function TeacherDashboardContent({
  state,
  setState,
  tab,
  setTab,
  showToast
}: {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  tab: 'overview' | 'settings' | 'roster' | 'ai';
  setTab: (t: 'overview' | 'settings' | 'roster' | 'ai') => void;
  showToast: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [detailStudent, setDetailStudent] = useState<StudentProfile | null>(null);
  const [reportStudentKey, setReportStudentKey] = useState<string>('');
  const [reportMode, setReportMode] = useState<'student' | 'class'>('class');
  const [classAiReport, setClassAiReport] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);

  const [draftConfig, setDraftConfig] = useState<ClassConfig>(state.config);
  const [newNum, setNewNum] = useState<number>(1);
  const [newName, setNewName] = useState<string>('');
  const [bulkText, setBulkText] = useState<string>('');

  const studentList = useMemo(() => {
    const map = new Map<string, StudentProfile>();
    Object.values(state.students).forEach(s => map.set(s.key, s));
    state.roster.forEach(r => {
      const k = `${r.number}_${r.name}`;
      if (!map.has(k)) map.set(k, createEmptyStudent(r.number, r.name, state.config));
    });
    return Array.from(map.values()).sort((a, b) => a.number - b.number);
  }, [state.students, state.roster, state.config]);

  const filteredStudents = useMemo(
    () => studentList.filter(s => s.name.includes(search.trim()) || String(s.number).includes(search.trim())),
    [studentList, search]
  );

  const summary = useMemo(() => {
    let badgeDone = 0;
    let monthlyDone = 0;
    let familyDone = 0;
    studentList.forEach(s => {
      if (COUNTRIES.filter(c => s.badges[c.id]?.completed).length === 4) badgeDone += 1;
      if (Object.values(s.monthlyMissions).some(m => m.completed)) monthlyDone += 1;
      if (FAMILY_MISSIONS.filter(f => s.familyMissions[f.id]?.completed).length === 8) familyDone += 1;
    });
    return { total: studentList.length, badgeDone, monthlyDone, familyDone };
  }, [studentList]);

  const activeReportStudent =
    studentList.find(s => s.key === reportStudentKey) || studentList[0] || null;

  const handleDeleteRecord = (key: string, name: string) => {
    setState(prev => {
      const next = { ...prev.students };
      delete next[key];
      return { ...prev, students: next };
    });
    if (detailStudent?.key === key) setDetailStudent(null);
    showToast(`${name} 학생의 작성 기록을 삭제했습니다.`);
  };

  const handleSaveConfig = () => {
    setState(prev => ({ ...prev, config: draftConfig }));
    showToast('학급 기본 설정을 저장했습니다.');
  };

  const handleAddSingleRoster = () => {
    const cleanName = newName.trim();
    if (!cleanName) return;
    const safeNum = Math.max(1, Number(newNum) || 1);
    setState(prev => {
      const exists = prev.roster.some(r => r.number === safeNum && r.name === cleanName);
      if (exists) return prev;
      return {
        ...prev,
        roster: [...prev.roster, { number: safeNum, name: cleanName }].sort((a, b) => a.number - b.number)
      };
    });
    setNewNum(safeNum + 1);
    setNewName('');
    showToast(`${safeNum}번 ${cleanName} 학생을 명단에 추가했습니다.`);
  };

  const handleAddBulkRoster = () => {
    const lines = bulkText.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    setState(prev => {
      const next = [...prev.roster];
      lines.forEach(line => {
        const parts = line.split(/\s+/);
        const num = Math.max(1, parseInt(parts[0], 10) || next.length + 1);
        const name = parts.slice(1).join(' ') || parts[0];
        if (!next.some(r => r.number === num && r.name === name)) {
          next.push({ number: num, name });
        }
      });
      return { ...prev, roster: next.sort((a, b) => a.number - b.number) };
    });
    setBulkText('');
    showToast('명단을 일괄 등록했습니다.');
  };

  const handleGenerateAI = async (student: StudentProfile) => {
    setAiLoading(true);
    try {
      const report = state.config.geminiApiKey.trim()
        ? await callGeminiReportAPI(state.config.geminiApiKey.trim(), student)
        : buildLocalAIReport(student);
      setState(prev => ({
        ...prev,
        students: {
          ...prev.students,
          [student.key]: {
            ...student,
            aiReport: report,
            aiReportDate: new Date().toLocaleDateString('ko-KR'),
            teacherComment: student.teacherComment?.trim() || buildDefaultTeacherComment(student)
          }
        }
      }));
      showToast('AI 성장 분석 보고서를 생성했습니다.');
    } catch {
      const fallback = buildLocalAIReport(student);
      setState(prev => ({
        ...prev,
        students: {
          ...prev.students,
          [student.key]: {
            ...student,
            aiReport: fallback,
            aiReportDate: new Date().toLocaleDateString('ko-KR'),
            teacherComment: student.teacherComment?.trim() || buildDefaultTeacherComment(student)
          }
        }
      }));
      showToast('기본 분석으로 성장 보고서를 생성했습니다.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {tab === 'overview' && (
        <div className="rounded-3xl bg-white border border-emerald-100 p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-[#1B2A4A]">📊 학생 제출 현황</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="번호 또는 이름 검색"
                className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: '참여 학생', value: summary.total },
              { label: '배지 4종 완수', value: summary.badgeDone },
              { label: '월별 미션 참여', value: summary.monthlyDone },
              { label: '가족 미션 완주', value: summary.familyDone }
            ].map(card => (
              <div key={card.label} className="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-4 text-center">
                <div className="text-2xl font-black text-emerald-700">{card.value}</div>
                <div className="text-xs font-bold text-slate-600 mt-1">{card.label}</div>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-emerald-50 text-emerald-900 border-y border-emerald-200">
                  <th className="py-2.5 px-3 text-left">번호</th>
                  <th className="py-2.5 px-3 text-left">이름</th>
                  <th className="py-2.5 px-3">경제 배지</th>
                  <th className="py-2.5 px-3">월별 미션</th>
                  <th className="py-2.5 px-3">가족 미션</th>
                  <th className="py-2.5 px-3">관리</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map(s => {
                  const b = COUNTRIES.filter(c => s.badges[c.id]?.completed).length;
                  const m = Object.values(s.monthlyMissions).filter(x => x.completed).length;
                  const f = FAMILY_MISSIONS.filter(x => s.familyMissions[x.id]?.completed).length;
                  return (
                    <tr key={s.key} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-bold">{s.number}번</td>
                      <td className="py-2.5 px-3 font-extrabold text-[#1B2A4A]">{s.name}</td>
                      <td className="py-2.5 px-3 text-center">{b}/4</td>
                      <td className="py-2.5 px-3 text-center">{m}건</td>
                      <td className="py-2.5 px-3 text-center">{f}/8</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailStudent(s)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold hover:bg-emerald-200 inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> 기록 보기
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReportStudentKey(s.key);
                              setReportMode('student');
                              setTab('ai');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 font-bold hover:bg-blue-200"
                          >
                            보고서
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(s.key, s.name)}
                            className="px-2 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold hover:bg-rose-200"
                            title="기록 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="rounded-3xl bg-white border border-emerald-100 p-6 shadow-sm space-y-4">
          <h2 className="text-xl font-extrabold text-[#1B2A4A]">⚙️ 학급 기본 설정</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>지역</span>
              <select
                value={draftConfig.region}
                onChange={e => setDraftConfig(c => ({ ...c, region: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#1B2A4A] outline-none focus:border-emerald-500"
              >
                <option value="">지역명</option>
                {REGIONS.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>학교명</span>
              <input
                type="text"
                value={draftConfig.schoolName}
                onChange={e => setDraftConfig(c => ({ ...c, schoolName: e.target.value }))}
                placeholder="학교명 입력"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#1B2A4A]"
              />
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>학년</span>
              <select
                value={draftConfig.grade}
                onChange={e => setDraftConfig(c => ({ ...c, grade: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#1B2A4A] outline-none focus:border-emerald-500"
              >
                <option value="5">5학년</option>
                <option value="6">6학년</option>
              </select>
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>반</span>
              <input
                type="text"
                value={draftConfig.classNum}
                onChange={e => setDraftConfig(c => ({ ...c, classNum: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#1B2A4A]"
              />
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>학생 공통 비밀번호</span>
              <input
                type="text"
                value={draftConfig.studentPassword}
                onChange={e => setDraftConfig(c => ({ ...c, studentPassword: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#1B2A4A]"
              />
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1">
              <span>교사 비밀번호</span>
              <input
                type="text"
                value={draftConfig.teacherPassword}
                onChange={e => setDraftConfig(c => ({ ...c, teacherPassword: e.target.value }))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#1B2A4A]"
              />
            </label>
            <label className="text-xs font-bold text-slate-600 space-y-1 sm:col-span-2">
              <span>Gemini API 키 (선택 입력 — 없으면 기본 분석 사용)</span>
              <input
                type="password"
                value={draftConfig.geminiApiKey}
                onChange={e => setDraftConfig(c => ({ ...c, geminiApiKey: e.target.value }))}
                placeholder="AIza..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-[#1B2A4A]"
              />
            </label>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSaveConfig}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-extrabold text-sm hover:bg-emerald-700 inline-flex items-center gap-2 shadow-sm"
            >
              <Save className="w-4 h-4" /> 저장하기
            </button>
          </div>
        </div>
      )}

      {tab === 'roster' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-white border border-emerald-100 p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold text-[#1B2A4A]">👥 개별 학생 등록</h2>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={newNum}
                onChange={e => setNewNum(Math.max(1, Number(e.target.value) || 1))}
                className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
              />
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="학생 이름 입력"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSingleRoster}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-extrabold text-sm hover:bg-emerald-700"
              >
                추가
              </button>
            </div>
            <div className="space-y-2 pt-2">
              <div className="text-xs font-extrabold text-slate-600">일괄 등록 (예: 1 김민준)</div>
              <textarea
                rows={4}
                value={bulkText}
                onChange={e => setBulkText(e.target.value)}
                placeholder={'1 김민준\n2 이서연\n3 박도윤'}
                className="w-full rounded-xl border border-slate-300 p-3 text-xs"
              />
              <button
                type="button"
                onClick={handleAddBulkRoster}
                className="w-full py-2.5 rounded-xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-xs"
              >
                일괄 등록하기
              </button>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-emerald-100 p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1B2A4A]">등록된 명단 ({state.roster.length}명)</h2>
              <button
                type="button"
                onClick={() => {
                  setState(prev => ({ ...prev, roster: [] }));
                  showToast('명단을 모두 비웠습니다.');
                }}
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                전체 비우기
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              {state.roster.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">등록된 학생이 없습니다.</div>
              ) : (
                state.roster.map(r => (
                  <div key={`${r.number}_${r.name}`} className="py-2 flex items-center justify-between text-sm">
                    <span className="font-bold text-[#1B2A4A]">{r.number}번 {r.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setState(prev => ({
                          ...prev,
                          roster: prev.roster.filter(x => !(x.number === r.number && x.name === r.name))
                        }))
                      }
                      className="text-xs font-bold text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg"
                    >
                      삭제
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && !activeReportStudent && (
        <div className="rounded-3xl bg-white border border-emerald-100 p-10 text-center text-sm font-bold text-slate-500 shadow-sm">
          등록된 학생이 없습니다. 먼저 학생을 등록하거나 학생이 로그인해 여권을 작성하면 보고서를 볼 수 있습니다.
        </div>
      )}

      {tab === 'ai' && activeReportStudent && (
        <div className="space-y-4">
          <div className="print:hidden flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setReportMode('class')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    reportMode === 'class' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  학급 전체 보고서
                </button>
                <button
                  type="button"
                  onClick={() => setReportMode('student')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    reportMode === 'student' ? 'bg-emerald-600 text-white' : 'text-slate-600'
                  }`}
                >
                  개별 학생 보고서
                </button>
              </div>
              {reportMode === 'student' && (
                <select
                  value={activeReportStudent.key}
                  onChange={e => setReportStudentKey(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-extrabold"
                >
                  {studentList.map(s => (
                    <option key={s.key} value={s.key}>{s.number}번 {s.name}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {reportMode === 'student' ? (
                <>
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => handleGenerateAI(activeReportStudent)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> {aiLoading ? '분석 중...' : 'AI 분석 생성'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteRecord(activeReportStudent.key, activeReportStudent.name)}
                    className="px-3.5 py-2 rounded-xl bg-rose-500 text-white text-xs font-extrabold hover:bg-rose-600 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> 기록 삭제
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setClassAiReport(buildClassAIReport(studentList, state.config));
                    showToast('학급 전체 분석 보고서를 생성했습니다.');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold hover:bg-emerald-700 inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" /> 학급 전체 분석 생성
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  const school = state.config.schoolName || activeReportStudent.schoolName || '디지털경제여권';
                  const title =
                    reportMode === 'class'
                      ? `${school}_${state.config.grade}학년_${state.config.classNum}반_학급전체보고서`
                      : `${activeReportStudent.grade}학년_${activeReportStudent.classNum}반_${activeReportStudent.number}번_${activeReportStudent.name}_경제성장보고서`;
                  try {
                    await downloadReportAsPDF(title, 'printable-report');
                    showToast('PDF 파일 다운로드를 시작했습니다.');
                  } catch {
                    showToast('PDF 변환에 실패해 인쇄 창을 엽니다.');
                    printReportElement(title, showToast);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-400 text-[#1B2A4A] text-xs font-extrabold hover:bg-amber-300 inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> PDF 저장 및 인쇄
              </button>
            </div>
          </div>

          {reportMode === 'student' ? (
            <div id="printable-report" className="rounded-3xl bg-white border border-slate-200 p-7 shadow-sm space-y-6">
              <div className="border-b-4 border-emerald-600 pb-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold text-emerald-700">🌍 디지털 경제 여권</div>
                  <h2 className="text-2xl font-black text-[#1B2A4A] mt-0.5">학생 경제 습관 성장 보고서</h2>
                </div>
                <div className="text-right text-xs font-bold text-slate-500">
                  출력일: {new Date().toLocaleDateString('ko-KR')}
                </div>
              </div>

              <table className="w-full text-xs border-collapse border border-slate-300">
                <tbody>
                  <tr>
                    <th className="bg-emerald-50 border border-slate-300 p-2 w-28">🎓 학년·반·번호</th>
                    <td className="border border-slate-300 p-2 font-bold">{activeReportStudent.grade}학년 {activeReportStudent.classNum}반 {activeReportStudent.number}번</td>
                    <th className="bg-emerald-50 border border-slate-300 p-2 w-24">👤 이름</th>
                    <td className="border border-slate-300 p-2 font-bold">{activeReportStudent.name}</td>
                  </tr>
                  <tr>
                    <th className="bg-emerald-50 border border-slate-300 p-2">🏫 학교</th>
                    <td className="border border-slate-300 p-2 font-bold">{activeReportStudent.schoolName || state.config.schoolName || '학교명 미입력'}</td>
                    <th className="bg-emerald-50 border border-slate-300 p-2">📅 발급연도</th>
                    <td className="border border-slate-300 p-2">{activeReportStudent.issuedYear}학년도</td>
                  </tr>
                </tbody>
              </table>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">1. 🏅 나의 경제 배지 기록</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-emerald-50">
                      <th className="border border-slate-300 p-2 w-28">나라</th>
                      <th className="border border-slate-300 p-2">질문 답변</th>
                      <th className="border border-slate-300 p-2">나의 약속</th>
                      <th className="border border-slate-300 p-2 w-16">달성</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COUNTRIES.map(c => {
                      const b = activeReportStudent.badges[c.id];
                      return (
                        <tr key={c.id}>
                          <td className="border border-slate-300 p-2 font-bold">{c.emoji} {c.name}</td>
                          <td className="border border-slate-300 p-2">{b?.answer || '미작성'}</td>
                          <td className="border border-slate-300 p-2">{b?.promise || '미작성'}</td>
                          <td className="border border-slate-300 p-2 text-center">{b?.completed ? '✅' : '-'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">2. 🌱 이달의 실천 미션 및 소감</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-emerald-50">
                      <th className="border border-slate-300 p-2 w-16">월</th>
                      <th className="border border-slate-300 p-2">실천 미션</th>
                      <th className="border border-slate-300 p-2">한 줄 소감</th>
                      <th className="border border-slate-300 p-2 w-16">완료</th>
                    </tr>
                  </thead>
                  <tbody>
                    {MONTHS_ORDER.filter(m => {
                      const mm = activeReportStudent.monthlyMissions[`${activeReportStudent.selectedYear}-${m}`];
                      return mm && (mm.missionText || mm.reflection || mm.completed);
                    }).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="border border-slate-300 p-3 text-center text-slate-400">작성된 월별 미션 기록이 없습니다.</td>
                      </tr>
                    ) : (
                      MONTHS_ORDER.filter(m => {
                        const mm = activeReportStudent.monthlyMissions[`${activeReportStudent.selectedYear}-${m}`];
                        return mm && (mm.missionText || mm.reflection || mm.completed);
                      }).map(m => {
                        const mm = activeReportStudent.monthlyMissions[`${activeReportStudent.selectedYear}-${m}`];
                        return (
                          <tr key={m}>
                            <td className="border border-slate-300 p-2 text-center font-bold">{m}월</td>
                            <td className="border border-slate-300 p-2">{mm.missionText || '-'}</td>
                            <td className="border border-slate-300 p-2">{mm.reflection || '-'}</td>
                            <td className="border border-slate-300 p-2 text-center">{mm.completed ? '🍎' : '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">3. 🏡 가족과 함께 미션 및 소감</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-emerald-50">
                      <th className="border border-slate-300 p-2 w-40">가족 미션</th>
                      <th className="border border-slate-300 p-2">가족과 함께한 소감</th>
                      <th className="border border-slate-300 p-2 w-16">완료</th>
                    </tr>
                  </thead>
                  <tbody>
                    {FAMILY_MISSIONS.filter(f => activeReportStudent.familyMissions[f.id]?.note || activeReportStudent.familyMissions[f.id]?.completed).length === 0 ? (
                      <tr>
                        <td colSpan={3} className="border border-slate-300 p-3 text-center text-slate-400">작성된 가족 미션 기록이 없습니다.</td>
                      </tr>
                    ) : (
                      FAMILY_MISSIONS.filter(f => activeReportStudent.familyMissions[f.id]?.note || activeReportStudent.familyMissions[f.id]?.completed).map(f => {
                        const fm = activeReportStudent.familyMissions[f.id];
                        return (
                          <tr key={f.id}>
                            <td className="border border-slate-300 p-2 font-bold">{f.emoji} {f.title}</td>
                            <td className="border border-slate-300 p-2">{fm.note || '-'}</td>
                            <td className="border border-slate-300 p-2 text-center">{fm.completed ? '✅' : '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">4. 🤖 AI 성장 분석 및 선생님 응원 메시지</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-emerald-50">
                      <th className="border border-slate-300 p-2 w-32">항목</th>
                      <th className="border border-slate-300 p-2 text-left">분석 내용 및 응원 메시지</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeReportStudent.aiReport ? (
                      parseReportSections(activeReportStudent.aiReport).map(sec => (
                        <tr key={sec.title}>
                          <td className="border border-slate-300 p-2.5 font-extrabold bg-slate-50 text-[#1B2A4A]">{sec.title}</td>
                          <td className="border border-slate-300 p-2.5 leading-relaxed whitespace-pre-line">{sec.content}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={2} className="border border-slate-300 p-4 text-center text-slate-400">
                          상단의 <strong>AI 분석 생성</strong> 버튼을 누르면 분석 내용과 선생님 응원 메시지가 나타납니다.
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="border border-slate-300 p-2.5 font-extrabold bg-amber-50 text-amber-900">💌 선생님 응원</td>
                      <td className="border border-slate-300 p-2">
                        <textarea
                          rows={2}
                          value={activeReportStudent.teacherComment || ''}
                          onChange={e =>
                            setState(prev => ({
                              ...prev,
                              students: {
                                ...prev.students,
                                [activeReportStudent.key]: {
                                  ...activeReportStudent,
                                  teacherComment: e.target.value
                                }
                              }
                            }))
                          }
                          placeholder="AI 분석 생성 버튼을 누르면 자동으로 작성됩니다. (직접 입력 가능)"
                          className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none print:border-none"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </section>
            </div>
          ) : (
            <div id="printable-report" className="rounded-3xl bg-white border border-slate-200 p-7 shadow-sm space-y-6">
              <div className="border-b-4 border-emerald-600 pb-4 flex items-center justify-between">
                <div>
                  <div className="text-xs font-extrabold text-emerald-700">🌍 디지털 경제 여권</div>
                  <h2 className="text-2xl font-black text-[#1B2A4A] mt-0.5">학급 전체 경제 습관 분석 보고서</h2>
                  <div className="text-xs font-bold text-slate-600 mt-1">
                    {state.config.schoolName || '학교명 미입력'} · {state.config.grade}학년 {state.config.classNum}반
                  </div>
                </div>
                <div className="text-right text-xs font-bold text-slate-500">
                  출력일: {new Date().toLocaleDateString('ko-KR')}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: '전체 학생', value: `${summary.total}명` },
                  { label: '배지 4종 완수', value: `${summary.badgeDone}명` },
                  { label: '월별 미션 참여', value: `${summary.monthlyDone}명` },
                  { label: '가족 미션 완주', value: `${summary.familyDone}명` }
                ].map(item => (
                  <div key={item.label} className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                    <div className="text-xl font-black text-emerald-700">{item.value}</div>
                    <div className="text-[11px] font-bold text-slate-600 mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">1. 📊 학생별 달성 현황</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-emerald-50">
                      <th className="border border-slate-300 p-2 w-16">번호</th>
                      <th className="border border-slate-300 p-2">이름</th>
                      <th className="border border-slate-300 p-2">경제 배지</th>
                      <th className="border border-slate-300 p-2">월별 미션</th>
                      <th className="border border-slate-300 p-2">가족 미션</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentList.map(s => {
                      const b = COUNTRIES.filter(c => s.badges[c.id]?.completed).length;
                      const m = Object.values(s.monthlyMissions).filter(x => x.completed).length;
                      const f = FAMILY_MISSIONS.filter(x => s.familyMissions[x.id]?.completed).length;
                      return (
                        <tr key={s.key}>
                          <td className="border border-slate-300 p-2 text-center font-bold">{s.number}번</td>
                          <td className="border border-slate-300 p-2 font-bold">{s.name}</td>
                          <td className="border border-slate-300 p-2 text-center">{b}/4</td>
                          <td className="border border-slate-300 p-2 text-center">{m}건</td>
                          <td className="border border-slate-300 p-2 text-center">{f}/8</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#1B2A4A] border-l-4 border-emerald-600 pl-2">2. 🤖 학급 전체 AI 분석</h3>
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <tbody>
                    {parseReportSections(classAiReport || buildClassAIReport(studentList, state.config)).map(sec => (
                      <tr key={sec.title}>
                        <td className="border border-slate-300 p-2.5 font-extrabold bg-slate-50 text-[#1B2A4A] w-32">{sec.title}</td>
                        <td className="border border-slate-300 p-2.5 leading-relaxed whitespace-pre-line">{sec.content}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            </div>
          )}
        </div>
      )}

      {detailStudent && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold text-[#1B2A4A]">
                {detailStudent.number}번 {detailStudent.name} 학생 작성 기록
              </h3>
              <button type="button" onClick={() => setDetailStudent(null)} className="p-1 rounded-full hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-sm text-blue-800">🏅 나의 경제 배지</h4>
              {COUNTRIES.map(c => {
                const b = detailStudent.badges[c.id];
                return (
                  <div key={c.id} className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-xs space-y-1">
                    <div className="font-extrabold text-[#1B2A4A]">{c.emoji} {c.name}</div>
                    <div className="text-slate-500">Q. {c.question}</div>
                    <div className="font-semibold">A. {b?.answer || '미작성'}</div>
                    <div className="text-blue-700 font-semibold">약속: {b?.promise || '미작성'}</div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-sm text-emerald-800">🌱 이달의 실천 미션 ({detailStudent.selectedYear}학년도)</h4>
              {MONTHS_ORDER.filter(m => {
                const mm = detailStudent.monthlyMissions[`${detailStudent.selectedYear}-${m}`];
                return mm && (mm.missionText || mm.reflection || mm.completed);
              }).length === 0 ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-400">작성된 월별 미션 기록이 없습니다.</div>
              ) : (
                MONTHS_ORDER.filter(m => {
                  const mm = detailStudent.monthlyMissions[`${detailStudent.selectedYear}-${m}`];
                  return mm && (mm.missionText || mm.reflection || mm.completed);
                }).map(m => {
                  const mm = detailStudent.monthlyMissions[`${detailStudent.selectedYear}-${m}`];
                  return (
                    <div key={m} className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 text-xs space-y-1">
                      <div className="font-extrabold text-[#1B2A4A]">{m}월 {mm.completed ? '🍎 완료' : '🌱 진행 중'}</div>
                      <div><span className="font-bold text-slate-600">미션:</span> {mm.missionText || '미작성'}</div>
                      <div><span className="font-bold text-slate-600">소감:</span> {mm.reflection || '미작성'}</div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-sm text-purple-800">📅 4가지 경제 습관 자기 성찰</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {REFLECTION_PERIODS.map(period => (
                  <div key={period} className="p-3 rounded-xl bg-purple-50/50 border border-purple-100 text-xs space-y-1">
                    <div className="font-extrabold text-purple-900">[{period}]</div>
                    {REFLECTION_HABITS.map(h => (
                      <div key={h.id} className="flex justify-between gap-2 text-[11px]">
                        <span className="text-slate-600 truncate">{h.label.split(' ')[0]}</span>
                        <span className="font-bold text-[#1B2A4A]">{detailStudent.reflections[`${h.id}-${period}`] || '-'}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-extrabold text-sm text-amber-800">🏡 가족과 함께 미션</h4>
              {FAMILY_MISSIONS.filter(f => detailStudent.familyMissions[f.id]?.note || detailStudent.familyMissions[f.id]?.completed).length === 0 ? (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-400">작성된 가족 미션 기록이 없습니다.</div>
              ) : (
                FAMILY_MISSIONS.filter(f => detailStudent.familyMissions[f.id]?.note || detailStudent.familyMissions[f.id]?.completed).map(f => {
                  const fm = detailStudent.familyMissions[f.id];
                  return (
                    <div key={f.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 text-xs space-y-1">
                      <div className="font-extrabold text-[#1B2A4A]">{f.emoji} {f.title} {fm.completed ? '✓ 완료' : ''}</div>
                      <div className="text-slate-700">{fm.note || '미작성'}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
- 7. 메인 App 컴포넌트
- ========================================================================== */

export default function App() {
  const [state, setState] = useState<AppState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AppState;
    } catch {
      // 무시
    }
    return DEFAULT_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 무시
    }
  }, [state]);

  const [role, setRole] = useState<'login' | 'student' | 'teacher'>('login');
  const [loginMode, setLoginMode] = useState<'student' | 'teacher'>('student');
  const [loginRegion, setLoginRegion] = useState<string>(state.config.region || '');
  const [loginSchool, setLoginSchool] = useState<string>('');
  const [loginGrade, setLoginGrade] = useState<string>(state.config.grade === '6' ? '6' : '5');
  const [loginClass, setLoginClass] = useState<string>(state.config.classNum || '1');
  const [loginNum, setLoginNum] = useState<number>(1);
  const [loginName, setLoginName] = useState<string>('');
  const [loginPw, setLoginPw] = useState<string>('');
  const [loginError, setLoginError] = useState<string>('');

  const [currentStudentKey, setCurrentStudentKey] = useState<string>('');
  const [studentView, setStudentView] = useState<'home' | 'badges' | 'monthly' | 'growth' | 'family'>('home');
  const [familySpread, setFamilySpread] = useState<1 | 2>(1);
  const [teacherTab, setTeacherTab] = useState<'overview' | 'settings' | 'roster' | 'ai'>('settings');

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const currentStudent = state.students[currentStudentKey];

  const updateCurrentStudent = (fn: (s: StudentProfile) => StudentProfile) => {
    setState(prev => {
      const cur = prev.students[currentStudentKey];
      if (!cur) return prev;
      return {
        ...prev,
        students: { ...prev.students, [currentStudentKey]: fn(cur) }
      };
    });
  };

  const handleStudentLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const cfgRegion = (state.config.region || '').trim();
    const cfgSchool = (state.config.schoolName || '').trim();
    const cfgGrade = (state.config.grade || '').trim();
    const cfgClass = (state.config.classNum || '').trim();
    if (!cfgRegion || !cfgSchool || !cfgGrade || !cfgClass) {
      setLoginError('선생님이 먼저 학급 기본 설정을 완료해야 학생 로그인이 가능합니다.');
      return;
    }

    const trimmedRegion = loginRegion.trim();
    const trimmedSchool = loginSchool.trim();
    const trimmedGrade = loginGrade.trim();
    const trimmedClass = loginClass.trim();
    const safeNum = Math.max(1, Number(loginNum) || 0);
    const trimmedName = loginName.trim();

    if (!trimmedRegion || !trimmedSchool || !trimmedGrade || !trimmedClass || !safeNum || !trimmedName) {
      setLoginError('지역·학교명·학년·반·번호·이름을 모두 입력해 주세요.');
      return;
    }

    if (
      trimmedRegion !== cfgRegion ||
      trimmedSchool !== cfgSchool ||
      trimmedGrade !== cfgGrade ||
      trimmedClass !== cfgClass
    ) {
      setLoginError('지역·학교명·학년·반 정보가 학급 설정과 일치하지 않습니다.');
      return;
    }

    if (state.roster.length > 0) {
      const inRoster = state.roster.some(
        r => r.number === safeNum && r.name.trim() === trimmedName
      );
      if (!inRoster) {
        setLoginError('등록된 학생 명단과 번호·이름이 일치하지 않습니다.');
        return;
      }
    }

    if (!loginPw || loginPw !== state.config.studentPassword) {
      setLoginError('비밀번호가 일치하지 않습니다.');
      return;
    }

    const key = `${safeNum}_${trimmedName}`;
    setState(prev => {
      const existing = prev.students[key];
      if (existing) {
        return {
          ...prev,
          students: {
            ...prev.students,
            [key]: {
              ...existing,
              region: cfgRegion,
              schoolName: cfgSchool,
              grade: cfgGrade,
              classNum: cfgClass
            }
          }
        };
      }
      return {
        ...prev,
        students: {
          ...prev.students,
          [key]: createEmptyStudent(safeNum, trimmedName, {
            ...prev.config,
            region: cfgRegion,
            schoolName: cfgSchool,
            grade: cfgGrade,
            classNum: cfgClass
          })
        }
      };
    });
    setCurrentStudentKey(key);
    setStudentView('home');
    setRole('student');
  };

  const handleTeacherLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (loginPw !== state.config.teacherPassword) {
      setLoginError('교사 비밀번호가 일치하지 않습니다.');
      return;
    }
    setTeacherTab('settings');
    setRole('teacher');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCurrentStudent(s => ({ ...s, photo: reader.result as string }));
        setPhotoModalOpen(false);
        showToast('여권 사진이 변경되었습니다!');
      }
    };
    reader.readAsDataURL(file);
  };

  const pageNumbers: Record<typeof studentView, [string, string]> = {
    home: ['01', '02'],
    badges: ['03', '04'],
    monthly: ['05', '06'],
    growth: ['07', '08'],
    family: familySpread === 1 ? ['09', '10'] : ['11', '12']
  };

  const badgeCount = currentStudent ? COUNTRIES.filter(c => currentStudent.badges[c.id]?.completed).length : 0;
  const monthlyCount = currentStudent ? Object.values(currentStudent.monthlyMissions).filter(m => m.completed).length : 0;
  const familyCount = currentStudent ? FAMILY_MISSIONS.filter(f => currentStudent.familyMissions[f.id]?.completed).length : 0;

  return (
    <div
      className="min-h-screen text-[#1B2A4A] transition-colors"
      style={{
        background: 'linear-gradient(135deg, #D8CFBF 0%, #C9BFA9 100%)',
        fontFamily: "'Gowun Dodum', 'Apple SD Gothic Neo', sans-serif"
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap');
        h1, h2, h3, h4 { font-family: 'Jua', 'Gowun Dodum', sans-serif; letter-spacing: 0.01em; }
        @keyframes confettiFall {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(105vh) rotate(720deg); opacity: 0; }
        }
        @keyframes fireworkBurst {
          0% { transform: scale(0.2); opacity: 1; }
          70% { transform: scale(1.8); opacity: 0.9; }
          100% { transform: scale(2.4); opacity: 0; }
        }
        @keyframes popIn {
          0% { transform: scale(0.8); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes stampSlam {
          0% { transform: scale(2.8) rotate(-22deg); opacity: 0; }
          55% { transform: scale(0.92) rotate(-8deg); opacity: 1; }
          75% { transform: scale(1.06) rotate(-11deg); opacity: 1; }
          100% { transform: scale(1) rotate(-10deg); opacity: 1; }
        }
      `}</style>

      {/* ==================== 인트로(로그인) ==================== */}
      {role === 'login' && (
        <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 rounded-[32px] overflow-hidden shadow-[0_30px_70px_rgba(15,29,58,0.45)] border-4 border-[#D4AF37]/80">
            <div className="p-8 sm:p-10 bg-gradient-to-br from-[#0F1D3A] via-[#1B2A4A] to-[#243B67] text-[#F3DE8A] flex flex-col justify-between space-y-6 relative overflow-hidden">
              <div className="flex items-center justify-between text-[11px] font-black tracking-[0.22em] opacity-80">
                <span>REPUBLIC OF ECONOMY</span>
                <span>✈️ PASSPORT</span>
              </div>
              <div className="text-center space-y-3 py-4">
                <div className="text-6xl drop-shadow-md">🌍</div>
                <h1 className="text-3xl sm:text-4xl font-black tracking-wide text-[#F7E59A]">디지털 경제 여권</h1>
                <p className="text-xs sm:text-sm text-sky-100/90 leading-relaxed">
                  선택·소비·저축·미래의 나라를 여행하며<br />나만의 멋진 경제 습관을 키워 보아요! ⭐
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {COUNTRIES.map(c => (
                  <div key={c.id} className="rounded-2xl bg-white/10 border border-[#D4AF37]/40 py-2 px-1">
                    <div className="text-2xl">{c.emoji}</div>
                    <div className="text-[10px] font-bold text-white mt-0.5">{c.name.replace('의 나라', '')}</div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setGuideModalOpen(true)}
                className="w-full py-2.5 rounded-2xl bg-white/15 border border-[#D4AF37]/60 text-[#F7E59A] text-xs font-extrabold hover:bg-white/25 transition inline-flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" /> 이용 안내말 보기
              </button>
            </div>

            <div className="p-8 sm:p-10 bg-[#FBF6EA] flex flex-col justify-center space-y-5">
              <div className="grid grid-cols-2 rounded-2xl bg-[#EAE0C8] p-1">
                <button
                  type="button"
                  onClick={() => { setLoginMode('student'); setLoginError(''); }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition ${
                    loginMode === 'student' ? 'bg-[#1B2A4A] text-[#F3DE8A] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  🎒 학생 로그인
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginMode('teacher'); setLoginError(''); }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition ${
                    loginMode === 'teacher' ? 'bg-[#1B2A4A] text-[#F3DE8A] shadow-sm' : 'text-slate-600'
                  }`}
                >
                  👩‍🏫 교사 로그인
                </button>
              </div>

              {loginMode === 'student' ? (
                <form onSubmit={handleStudentLogin} className="space-y-3">
                  <div className="grid grid-cols-5 gap-2">
                    <div className="col-span-2">
                      <label className="text-xs font-bold text-slate-600">지역</label>
                      <select
                        value={loginRegion}
                        onChange={e => setLoginRegion(e.target.value)}
                        className={`mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-2 py-2.5 text-sm outline-none focus:border-[#1B2A4A] ${
                          loginRegion === '' ? 'text-slate-400' : 'text-[#1B2A4A]'
                        }`}
                      >
                        <option value="" className="text-slate-400">지역명</option>
                        {REGIONS.map(r => (
                          <option key={r} value={r} className="text-[#1B2A4A]">{r}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-3">
                      <label className="text-xs font-bold text-slate-600">학교명</label>
                      <input
                        type="text"
                        value={loginSchool}
                        onChange={e => setLoginSchool(e.target.value)}
                        placeholder="한국초등학교"
                        className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-3.5 py-2.5 text-sm text-[#1B2A4A] placeholder:text-slate-400 outline-none focus:border-[#1B2A4A]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-xs font-bold text-slate-600">학년</label>
                      <select
                        value={loginGrade}
                        onChange={e => setLoginGrade(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-2 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                      >
                        <option value="5">5학년</option>
                        <option value="6">6학년</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">반</label>
                      <input
                        type="text"
                        value={loginClass}
                        onChange={e => setLoginClass(e.target.value)}
                        placeholder="반"
                        className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-2.5 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">번호</label>
                      <input
                        type="number"
                        min={1}
                        value={loginNum}
                        onChange={e => setLoginNum(Math.max(1, Number(e.target.value) || 1))}
                        placeholder="번호"
                        className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-2.5 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-600">이름</label>
                      <input
                        type="text"
                        value={loginName}
                        onChange={e => setLoginName(e.target.value)}
                        placeholder="이름"
                        className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-2.5 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">비밀번호</label>
                    <input
                      type="password"
                      value={loginPw}
                      onChange={e => setLoginPw(e.target.value)}
                      placeholder="비밀번호 입력"
                      className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                    />
                  </div>
                  {loginError && <div className="text-xs font-bold text-rose-600">{loginError}</div>}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-2xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-sm hover:bg-[#243B67] transition shadow-md"
                  >
                    ✈️ 내 경제 여권 펼치기
                  </button>
                </form>
              ) : (
                <form onSubmit={handleTeacherLogin} className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-600">교사 비밀번호</label>
                    <input
                      type="password"
                      value={loginPw}
                      onChange={e => setLoginPw(e.target.value)}
                      placeholder="비밀번호 입력"
                      className="mt-1 w-full rounded-xl border border-[#D6C5A3] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1B2A4A]"
                    />
                    <p className="mt-1.5 text-[11px] font-bold text-emerald-700">
                      교사 비밀번호: {state.config.teacherPassword || 'pass1234'}
                    </p>
                  </div>
                  {loginError && <div className="text-xs font-bold text-rose-600">{loginError}</div>}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-2xl bg-emerald-700 text-white font-extrabold text-sm hover:bg-emerald-800 transition shadow-md"
                  >
                    👩‍🏫 교사 대시보드 열기
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 학생 화면 ==================== */}
      {role === 'student' && currentStudent && (
        <div className="min-h-screen flex flex-col">
          <header className="px-4 sm:px-8 py-3 bg-[#0F1D3A] text-[#F3DE8A] flex items-center justify-between shadow-md">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">📘</span>
              <span className="font-extrabold text-base sm:text-lg">디지털 경제 여권</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStudentView('home')}
                className="px-3 py-1.5 rounded-xl bg-[#D4AF37] text-[#0F1D3A] text-xs font-extrabold hover:bg-[#E5C454] inline-flex items-center gap-1"
              >
                <Home className="w-3.5 h-3.5" /> 여권 홈
              </button>
              <button
                type="button"
                onClick={() => { setRole('login'); setLoginPw(''); }}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-white text-xs font-extrabold hover:bg-white/25 inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" /> 나가기
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6">
            <PassportBookShell leftPage={pageNumbers[studentView][0]} rightPage={pageNumbers[studentView][1]}>
              {studentView === 'home' && (
                <div className="grid grid-cols-12">
                  <div className="col-span-6 p-6 bg-gradient-to-br from-[#FBF6EA] via-[#FDF9F0] to-[#F1E7D2] border-r border-[#D6C5A3] space-y-5">
                    <div className="flex items-center justify-between border-b-2 border-[#1B2A4A]/15 pb-3 gap-2">
                      <div>
                        <div className="text-[10px] font-black tracking-[0.2em] text-[#8A754E]">REPUBLIC OF ECONOMY</div>
                        <h2 className="text-xl font-extrabold text-[#1B2A4A]">여권 / PASSPORT</h2>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[9px] font-bold text-slate-500">여권번호 / NO.</div>
                        <div className="text-xs font-black text-rose-700 tracking-wider">
                          EC{currentStudent.issuedYear}-{currentStudent.number}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-5 items-center">
                      <button
                        type="button"
                        onClick={() => setPhotoModalOpen(true)}
                        className="relative w-32 sm:w-36 h-40 rounded-2xl overflow-hidden border-4 border-[#D4AF37] shadow-md shrink-0 group bg-white"
                      >
                        <StudentPhotoDisplay photo={currentStudent.photo} />
                        <div className="absolute inset-x-0 bottom-0 bg-[#1B2A4A]/75 text-[#F3DE8A] text-[10px] font-extrabold py-1 text-center">
                          사진 변경
                        </div>
                      </button>

                      <div className="space-y-2.5 text-xs min-w-0">
                        <div>
                          <div className="text-[10px] text-slate-500 font-bold">성명 / Name</div>
                          <div className="text-xl font-black text-[#1B2A4A]">{currentStudent.name}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-bold">소속 / School</div>
                          <div className="font-extrabold text-[#1B2A4A]">{currentStudent.schoolName || '학교 미입력'}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-bold">학적 / Class</div>
                          <div className="font-extrabold text-[#1B2A4A]">{currentStudent.grade}학년 {currentStudent.classNum}반 {currentStudent.number}번</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-bold">발급연도 / Year</div>
                          <div className="font-extrabold text-amber-800">{currentStudent.issuedYear}학년도</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2">
                      <div className="rounded-2xl bg-white border border-blue-200 p-2.5 text-center">
                        <div className="text-base font-black text-blue-700">{badgeCount}/4</div>
                        <div className="text-[10px] font-bold text-slate-500">경제 배지</div>
                      </div>
                      <div className="rounded-2xl bg-white border border-emerald-200 p-2.5 text-center">
                        <div className="text-base font-black text-emerald-700">{monthlyCount}/12</div>
                        <div className="text-[10px] font-bold text-slate-500">월별 스탬프</div>
                      </div>
                      <div className="rounded-2xl bg-white border border-amber-200 p-2.5 text-center">
                        <div className="text-base font-black text-amber-700">{familyCount}/8</div>
                        <div className="text-[10px] font-bold text-slate-500">가족 미션</div>
                      </div>
                    </div>
                  </div>

                  <div className="col-span-6 p-6 bg-gradient-to-bl from-[#FBF6EA] via-[#FDF9F0] to-[#F3EAD5] space-y-4">
                    <div className="border-b-2 border-[#1B2A4A]/15 pb-3 text-right">
                      <div className="text-[10px] font-black tracking-[0.2em] text-[#8A754E]">PASSPORT MENU</div>
                      <h2 className="text-xl font-extrabold text-[#1B2A4A]">여권 여행 메뉴</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setStudentView('badges')}
                        className="rounded-2xl bg-white border-2 border-blue-200 p-4 text-left hover:shadow-md transition space-y-1"
                      >
                        <div className="text-3xl">🏅</div>
                        <div className="text-sm font-extrabold text-[#1B2A4A]">나의 경제 배지</div>
                        <div className="text-[11px] font-bold text-blue-700">
                          {badgeCount === 4 ? '✓ 미션 성공!' : `${badgeCount}/4 달성`}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentView('monthly')}
                        className="rounded-2xl bg-white border-2 border-emerald-200 p-4 text-left hover:shadow-md transition space-y-1"
                      >
                        <div className="text-3xl">🌱</div>
                        <div className="text-sm font-extrabold text-[#1B2A4A]">이달의 실천 미션</div>
                        <div className="text-[11px] font-bold text-emerald-700">{monthlyCount}개월 완료</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentView('growth')}
                        className="rounded-2xl bg-white border-2 border-purple-200 p-4 text-left hover:shadow-md transition space-y-1"
                      >
                        <div className="text-3xl">📅</div>
                        <div className="text-sm font-extrabold text-[#1B2A4A]">나의 성장 기록</div>
                        <div className="text-[11px] font-bold text-purple-700">달력 & 자기 성찰</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setFamilySpread(1); setStudentView('family'); }}
                        className="rounded-2xl bg-white border-2 border-amber-200 p-4 text-left hover:shadow-md transition space-y-1"
                      >
                        <div className="text-3xl">🏡</div>
                        <div className="text-sm font-extrabold text-[#1B2A4A]">가족과 함께</div>
                        <div className="text-[11px] font-bold text-amber-700">
                          {familyCount === 8 ? '✓ 완주 성공!' : `${familyCount}/8 완료`}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {studentView === 'badges' && (
                <BadgesView
                  student={currentStudent}
                  updateStudent={updateCurrentStudent}
                  onGoHome={() => setStudentView('home')}
                />
              )}
              {studentView === 'monthly' && (
                <MonthlyMissionView
                  student={currentStudent}
                  updateStudent={updateCurrentStudent}
                />
              )}
              {studentView === 'growth' && (
                <GrowthRecordView
                  student={currentStudent}
                  updateStudent={updateCurrentStudent}
                />
              )}
              {studentView === 'family' && (
                <FamilyMissionView
                  student={currentStudent}
                  updateStudent={updateCurrentStudent}
                  spreadPage={familySpread}
                  onChangeSpread={setFamilySpread}
                />
              )}
            </PassportBookShell>
          </main>
        </div>
      )}

      {/* ==================== 교사 화면 ==================== */}
      {role === 'teacher' && (
        <div className="min-h-screen bg-gradient-to-br from-[#F0F7F4] via-[#F6FAF8] to-[#E8F2EE]">
          <header className="print:hidden bg-gradient-to-r from-[#0F1D3A] via-[#1B2A4A] to-[#0D5C46] text-white px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3 shadow-lg border-b-2 border-[#D4AF37]/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 border border-[#D4AF37]/60 flex items-center justify-center text-2xl shadow-inner">
                👩‍🏫
              </div>
              <div>
                <div className="text-[10px] font-black tracking-[0.2em] text-[#F3DE8A]/90">TEACHER DASHBOARD</div>
                <span className="font-extrabold text-lg text-white">디지털 경제 여권 교사 대시보드</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 bg-white/10 backdrop-blur-xs p-1.5 rounded-2xl border border-white/15">
              {[
                { id: 'settings', label: '학급 기본 설정' },
                { id: 'roster', label: '학생 명단 관리' },
                { id: 'overview', label: '학급 현황' },
                { id: 'ai', label: 'AI 성장 보고서' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTeacherTab(t.id as typeof teacherTab)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                    teacherTab === t.id
                      ? 'bg-[#D4AF37] text-[#0F1D3A] shadow-sm'
                      : 'text-white/85 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => { setRole('login'); setLoginPw(''); }}
                className="ml-1 px-3.5 py-2 rounded-xl bg-rose-500/90 text-white text-xs font-extrabold hover:bg-rose-600 transition shadow-sm"
              >
                나가기
              </button>
            </div>
          </header>

          <main className="max-w-6xl mx-auto p-4 sm:p-6">
            <TeacherDashboardContent
              state={state}
              setState={setState}
              tab={teacherTab}
              setTab={setTeacherTab}
              showToast={showToast}
            />
          </main>
        </div>
      )}

      {/* ==================== 사진 선택 모달 ==================== */}
      {photoModalOpen && currentStudent && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-extrabold text-[#1B2A4A]">여권 사진 변경</h3>
              <button type="button" onClick={() => setPhotoModalOpen(false)} className="p-1 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    updateCurrentStudent(s => ({ ...s, photo: `avatar:${i}` }));
                    setPhotoModalOpen(false);
                    showToast('캐릭터 사진으로 변경했습니다!');
                  }}
                  className="aspect-[4/5] rounded-xl overflow-hidden border-2 border-slate-200 hover:border-[#D4AF37] transition"
                >
                  <PassportAvatarSVG index={i} />
                </button>
              ))}
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 rounded-xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-xs inline-flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" /> 내 기기에서 사진 올리기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 이용 안내말 모달 ==================== */}
      {guideModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FBF6EA] border-4 border-[#D4AF37] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#D6C5A3] pb-3">
              <h3 className="text-lg font-extrabold text-[#1B2A4A] inline-flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-600" /> 디지털 경제 여권 안내말
              </h3>
              <button
                type="button"
                onClick={() => setGuideModalOpen(false)}
                className="p-1 rounded-full hover:bg-[#EAE0C8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-[#1B2A4A]">
              <div className="rounded-2xl bg-white border border-blue-200 p-3.5 space-y-1">
                <div className="font-extrabold text-blue-800">🎒 학생 이용 방법</div>
                <p className="text-slate-600">
                  지역·학교명·학년·반·번호·이름을 정확히 입력하고 <strong>선생님이 알려준 비밀번호</strong>로 로그인하세요.
                  (지역·학교명·학년·반·번호·이름을 잘못 입력하면 로그인이 되지 않습니다.)
                  경제 배지, 이달의 실천 미션, 성장 기록, 가족 미션을 채우며 나만의 경제 습관을 키워 보아요!
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-emerald-200 p-3.5 space-y-1">
                <div className="font-extrabold text-emerald-800">👩‍🏫 교사 이용 방법</div>
                <p className="text-slate-600">
                  교사 비밀번호(<strong>pass1234</strong>)로 로그인한 후 <strong>반드시 학급 기본 설정</strong>을 진행하고,
                  특히 <strong>비밀번호를 변경한 뒤</strong> 학생이 로그인할 수 있도록 안내해 주세요.
                  이후 학생 명단 관리, 학급 현황 확인 및 AI 성장 보고서(PDF 저장·인쇄)를 이용할 수 있습니다.
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-900 font-bold">
                💡 모든 기록은 현재 브라우저에 자동 저장됩니다.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGuideModalOpen(false)}
              className="w-full py-2.5 rounded-2xl bg-[#1B2A4A] text-[#F3DE8A] font-extrabold text-sm hover:bg-[#243B67] transition"
            >
              확인했어요
            </button>
          </div>
        </div>
      )}

      {/* 토스트 알림 */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#1B2A4A] text-[#F3DE8A] text-xs font-extrabold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}