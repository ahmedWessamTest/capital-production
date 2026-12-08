import { reqHandler } from '../dist/e-commerce-rose/server/server.mjs';

export default async function handler(req, res) {
  return reqHandler(req, res);
}
