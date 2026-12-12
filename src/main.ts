import { createApplication } from './bootstrap.js';

const app = await createApplication();
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.');
}
await app.listen(port, '0.0.0.0');
