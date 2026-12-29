import { app, initialize } from "../server/neon.js";

let ready;

export default async function handler(request, response) {
  ready ||= initialize();
  await ready;
  return app(request, response);
}
