import type { APIRoute } from 'astro';
import { u } from '../lib/data';

// 매주 월요일 아침, 새 측정 결과를 보러 오라는 달력 알림. 가입도 메일 주소도 받지 않는다.
export const GET: APIRoute = ({ site }) => {
  const home = new URL(u('/'), site).href;
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AI 간식 검수일지//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', 'UID:weekly@ai-snack-inspection', 'DTSTAMP:20261229T000000Z',
    'DTSTART;TZID=Asia/Seoul:20270104T090000', 'DTEND;TZID=Asia/Seoul:20270104T091000', 'RRULE:FREQ=WEEKLY;BYDAY=MO',
    'SUMMARY:이번 주 AI 추천 간식 검수 결과 보기', `DESCRIPTION:새 측정으로 다시 찍은 통과·반려 도장을 확인하세요. ${home}`, `URL:${home}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
  return new Response(body, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
};
