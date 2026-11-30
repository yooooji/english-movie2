import {
  type ApiRequest,
  type ApiResponse,
  generateBeatTts,
  runPostHandler,
} from '../_lib/geminiService.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return runPostHandler(req, res, generateBeatTts, 'TTS generation error');
}
