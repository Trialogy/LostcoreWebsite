import { currentAdmin, getDb } from '../lib/auth-store.js';
import { errorResponse, json } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  try {
    return json(res, 200, { authenticated: await currentAdmin(await getDb(), req) });
  } catch (error) { return errorResponse(res, error); }
}
