import { describe, it, expect } from 'vitest';
import { parseYouTubeId, splitTranscript } from './video';

describe('parseYouTubeId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ])('%s', (url, id) => expect(parseYouTubeId(url)).toBe(id));
  it('YouTube 以外は null', () => {
    expect(parseYouTubeId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(parseYouTubeId('hello')).toBeNull();
  });
});

describe('splitTranscript', () => {
  it('句読点で1文ずつに分ける', () => {
    expect(splitTranscript('Hello everyone. Today we talk\nabout coffee! Do you like it?').map((s) => s.text))
      .toEqual(['Hello everyone.', 'Today we talk about coffee!', 'Do you like it?']);
  });
  it('YouTube の文字起こし形式（時刻の行）から開始時刻を取る', () => {
    const r = splitTranscript('0:00\nHi there.\n0:03\nWelcome to my channel.\n1:05\nLet\'s start.');
    expect(r).toEqual([
      { text: 'Hi there.', start: 0 },
      { text: 'Welcome to my channel.', start: 3 },
      { text: "Let's start.", start: 65 },
    ]);
  });
  it('SRT 形式も読める', () => {
    const srt = '1\n00:00:01,000 --> 00:00:03,000\nGood morning.\n\n2\n00:00:04,500 --> 00:00:06,000\nHow are you?';
    expect(splitTranscript(srt)).toEqual([{ text: 'Good morning.', start: 1 }, { text: 'How are you?', start: 4.5 }]);
  });
  it('句読点のない自動字幕は約12語ずつ区切る', () => {
    const words = Array.from({ length: 30 }, (_, i) => 'w' + i).join(' ');
    const r = splitTranscript(words);
    expect(r.length).toBe(3);
    expect(r[0].text.split(' ').length).toBe(12);
  });
  it('[Music] などの注記と空行は除く', () => {
    expect(splitTranscript('[Music]\n\nOkay. [Applause] Thanks.').map((s) => s.text)).toEqual(['Okay.', 'Thanks.']);
  });
});

describe('splitTranscript（行の途中から始まる文）', () => {
  it('その行の時刻で近似する', () => {
    expect(splitTranscript('0:01\nHello everyone. Welcome back\n0:05\nto my channel!')).toEqual([
      { text: 'Hello everyone.', start: 1 }, { text: 'Welcome back to my channel!', start: 1 },
    ]);
  });
});
