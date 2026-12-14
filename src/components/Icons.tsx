/** 線の太い、角の丸いオリジナルアイコン（絵文字の代わり） */
import type { ReactNode } from 'react';

const S = ({ children, fill = 'none' }: { children: ReactNode; fill?: string }) => (
  <svg viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const IcHome = () => <S><path d="M3.5 11 12 4l8.5 7" /><path d="M6 9.5V20h4.5v-5h3v5H18V9.5" /></S>;
export const IcLearn = () => <S><path d="M4 5.5c3-1.3 5.6-1 8 .8 2.4-1.8 5-2.1 8-.8V19c-3-1.2-5.6-1-8 .8-2.4-1.8-5-2-8-.8z" /><path d="M12 6.3v13.5" /></S>;
export const IcStats = () => <S><path d="M4 20h16" /><rect x="5.5" y="12" width="3" height="5.5" rx="1" /><rect x="10.5" y="8" width="3" height="9.5" rx="1" /><rect x="15.5" y="4.5" width="3" height="13" rx="1" /></S>;
export const IcGear = () => <S><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2" /><circle cx="12" cy="12" r="6.5" /></S>;
export const IcFlame = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c.8 3.4 5.5 5.6 5.5 11a5.5 5.5 0 0 1-11 0c0-2.4 1.2-3.8 2.4-5 .2 1.6.9 2.7 2 3.1C10.5 8.6 11 5 12 2.5z" fill="#FF6B6B" stroke="#23215E" strokeWidth="2" strokeLinejoin="round" /><path d="M12 13.5c1.6 1.4 2.3 2.6 2.3 3.8a2.3 2.3 0 0 1-4.6 0c0-1.3.9-2.3 2.3-3.8z" fill="#FFD23F" stroke="#23215E" strokeWidth="1.6" strokeLinejoin="round" /></svg>;
export const IcStar = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" fill="#FFD23F" stroke="#23215E" strokeWidth="2" strokeLinejoin="round" /></svg>;
export const IcPlay = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
export const IcBolt = () => <S><path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z" /></S>;

// モードのアイコン
export const IcEar = () => <S><path d="M7 9.5a5 5 0 0 1 10 0c0 3-3 3.8-3 6.5a3 3 0 0 1-5.5 1.7" /><path d="M10 10a2 2 0 0 1 4 0c0 1.2-1 1.6-1.4 2.4" /></S>;
export const IcCards = () => <S><rect x="3.5" y="6.5" width="12" height="14" rx="2.5" /><path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v11" /><path d="M7 12h5M7 15.5h3" /></S>;
export const IcChat = () => <S><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z" /><path d="M8.5 10h.01M12 10h.01M15.5 10h.01" strokeWidth="3" /></S>;
export const IcBlocks = () => <S><rect x="3.5" y="13" width="7" height="7" rx="1.5" /><rect x="13.5" y="13" width="7" height="7" rx="1.5" /><rect x="8.5" y="4" width="7" height="7" rx="1.5" /></S>;
export const IcVideo = () => <S><rect x="3" y="5" width="18" height="13" rx="3" /><path d="M10 9v5l4.5-2.5z" fill="currentColor" /><path d="M8 21h8" /></S>;
export const IcPen = () => <S><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5z" /><path d="M13.5 7l3 3" /></S>;
export const IcMic = () => <S><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></S>;
export const IcSpeaker = () => <S><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></S>;
export const IcQuiz = () => <S><rect x="3.5" y="3.5" width="17" height="17" rx="4" /><path d="M9.5 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.4v.5" /><path d="M12 16.8h.01" strokeWidth="3" /></S>;
export const IcLink = () => <S><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></S>;
export const IcBook = () => <S><path d="M5 4.5h11.5A2.5 2.5 0 0 1 19 7v13H7.5A2.5 2.5 0 0 1 5 17.5z" /><path d="M5 17.5A2.5 2.5 0 0 1 7.5 15H19" /><path d="M9 8.5h6" /></S>;
export const IcShuffle = () => <S><path d="M4 7h3.5c4.5 0 4.5 10 9 10H20" /><path d="M4 17h3.5c1.6 0 2.6-1.2 3.4-2.7M13.2 9.7C14 8.2 15 7 16.5 7H20" /><path d="M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" /></S>;
export const StarShape = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" fill={on ? '#FFD23F' : '#E3E6F2'} stroke="#23215E" strokeWidth="2" strokeLinejoin="round" /></svg>;
