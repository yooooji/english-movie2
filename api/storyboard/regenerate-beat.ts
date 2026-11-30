import {
  type ApiRequest,
  type ApiResponse,
  regenerateBeat,
  runPostHandler,
} from '../_lib/geminiService.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return runPostHandler(req, res, regenerateBeat, 'Regenerate beat error');
}
