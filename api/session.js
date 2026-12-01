import { errorResponse, json } from '../lib/http.js';
import { currentUser, getDb } from '../lib/auth-store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET' });
  try {
    const user = await currentUser(await getDb(), req);
    return json(res, 200, { authenticated: !!user, user: user ? { name: user.name, email: user.email } : null });
  } catch (error) { return errorResponse(res, error); }
}
