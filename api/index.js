import { createApplication } from '../dist/bootstrap.js';

let applicationPromise;

async function getExpressHandler() {
  if (!applicationPromise) {
    applicationPromise = createApplication()
      .then(async (app) => {
        await app.init();
        return app.getHttpAdapter().getInstance();
      })
      .catch((error) => {
        applicationPromise = undefined;
        throw error;
      });
  }

  return applicationPromise;
}

export default async function handler(request, response) {
  const expressHandler = await getExpressHandler();
  expressHandler(request, response);
}
