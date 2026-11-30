import {
  type ApiRequest,
  type ApiResponse,
  generateStoryboard,
  runPostHandler,
} from './_lib/geminiService.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return runPostHandler(
    req,
    res,
    generateStoryboard,
    'Storyboard generation error'
  );
}
