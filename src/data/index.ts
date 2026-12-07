import wordsJson from './words.json';
import phrasesJson from './phrases.json';
import patternsJson from './patterns.json';
import listeningJson from './listening.json';
import soundJson from './soundLessons.json';

export type Level = 0 | 1 | 2;

export interface Word {
  id: string; word: string; pos: string; meaning: string;
  chunk: string; chunkJa: string; rank: number; level: Level;
}
export type Scene = 'greeting' | 'daily' | 'work' | 'travel' | 'smalltalk';
export interface Phrase {
  id: string; scene: Scene; level: Level; ja: string; en: string;
  slot?: { en: string; ja: string; options: { en: string; ja: string }[] };
}
export interface Pattern {
  id: string; group: string; name: string; form: string; explain: string;
  examples: { en: string; ja: string }[]; level: Level;
}
export interface ListeningItem { id: string; level: Level; en: string; ja: string; focus: string }
export interface SoundLesson {
  id: string; type: string; title: string; explain: string;
  examples: { en: string; note: string }[];
}

export const WORDS = wordsJson as Word[];
export const PHRASES = phrasesJson as Phrase[];
export const PATTERNS = patternsJson as Pattern[];
export const LISTENING = listeningJson as ListeningItem[];
export const SOUND_LESSONS = soundJson as SoundLesson[];

export const SCENE_LABEL: Record<Scene, string> = {
  greeting: 'あいさつ・自己紹介',
  daily: '日常会話',
  work: '仕事（営業・電話・メール）',
  travel: '旅行',
  smalltalk: '雑談',
};

export const LEVEL_LABELS = ['入門', '初級', '初中級'];
