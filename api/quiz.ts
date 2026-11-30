import {
  type ApiRequest,
  type ApiResponse,
  generateQuiz,
  runPostHandler,
} from './_lib/geminiService.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return runPostHandler(req, res, generateQuiz, 'Quiz generation error');
}
