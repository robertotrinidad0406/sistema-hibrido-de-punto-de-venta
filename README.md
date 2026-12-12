<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

Backend NestJS para un punto de venta y comercio electrónico híbrido, con PostgreSQL y Prisma.

## Project setup

```bash
$ pnpm install
```

## Configure PostgreSQL and Prisma

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a PostgreSQL database, set `JWT_SECRET` to a random secret of at least 32 bytes, and set the three seed passwords.
3. Generate the Prisma client and apply the migrations:

```bash
pnpm prisma:generate
pnpm prisma:migrate
pnpm prisma:seed
```

Open Prisma Studio with `pnpm prisma:studio`. To verify the catalog through the API, start the server with `pnpm start:dev` and request `GET /health/catalog`.

The schema and the purpose of each table are documented in [docs/modelo-de-datos.md](./docs/modelo-de-datos.md). PostgreSQL `CHECK` constraints and the partial unique index enforcing one open register per user are included in migrations because Prisma schema syntax does not model them.

## Desplegar en Render o Vercel

La aplicación se puede desplegar como servidor persistente en Render o como una función Node.js en Vercel. Ambos usan el mismo bootstrap NestJS, Swagger y validación.

### Antes del primer despliegue

1. Crea una base PostgreSQL administrada accesible desde la plataforma. La URL local de `.env` con `localhost` no funcionará desde Vercel ni Render. Si ambas plataformas deben compartir los mismos usuarios y datos, usa la misma base y una URL externa segura; habilita TLS según el proveedor.
2. Cambia cualquier contraseña de base de datos que hayas compartido y crea un usuario PostgreSQL dedicado a la aplicación, no uses el usuario administrador `postgres`.
3. Genera un `JWT_SECRET` aleatorio con al menos 32 bytes, por ejemplo `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`.
4. Antes de que la API reciba tráfico, aplica las migraciones una vez contra la BD de producción: configura temporalmente `DATABASE_URL` localmente con la URL de nube y ejecuta `pnpm exec prisma migrate deploy`. No ejecutes `migrate dev` en producción.
5. Si ejecutas el seed de demostración, define también `SEED_ADMIN_PASSWORD`, `SEED_CASHIER_PASSWORD` y `SEED_CUSTOMER_PASSWORD`. El seed crea además datos de ejemplo del catálogo.

No subas `.env` al repositorio. Define `DATABASE_URL`, `JWT_SECRET` y `CORS_ORIGINS` en los ajustes de variables de entorno de cada plataforma. `CORS_ORIGINS` es una lista separada por comas con los orígenes completos del frontend, sin rutas, por ejemplo `https://mi-tienda.vercel.app,http://localhost:5173`. Si Vercel y Render usan la misma base y necesitan validar los mismos JWT, configura el mismo `JWT_SECRET` en ambos.

### Render

El archivo [render.yaml](./render.yaml) define el servicio web, el comando de compilación/arranque y la comprobación de disponibilidad. Conecta el repositorio en Render usando **Blueprint** y completa las variables secretas solicitadas. El servicio escucha en `0.0.0.0` usando el `PORT` asignado por Render.

- Build: `corepack enable && pnpm install --frozen-lockfile --prod=false && pnpm build`
- Start: `pnpm start:prod`
- Health check: `GET /ready` (comprueba la conexión a PostgreSQL).
- `GET /health` comprueba solo que el proceso HTTP está vivo.

### Vercel

El archivo [vercel.json](./vercel.json) reescribe las rutas hacia una función Node compartida. [api/index.js](./api/index.js) inicia la aplicación NestJS compilada en `dist`; la función conserva la instancia durante invocaciones calientes.

Importa este repositorio como proyecto Vercel con el directorio raíz del proyecto. Configura `DATABASE_URL`, `JWT_SECRET` y `CORS_ORIGINS` en **Settings → Environment Variables** para cada entorno que despliegues. El build genera Prisma Client y compila NestJS; Swagger se publica en `/docs` y el documento JSON en `/docs-json`.

Como Vercel escala funciones bajo demanda, utiliza una URL PostgreSQL con pooler compatible con Prisma y limita el tamaño del pool según las conexiones que permita tu proveedor. No uses `localhost` para la base.

El límite de intentos fallidos del login vive en memoria de cada proceso. En varias instancias no es un límite global; para producción con tráfico distribuido, migra ese estado a almacenamiento compartido.

## Swagger y autenticación

Con el servidor en ejecución, abre `http://localhost:3000/docs` para explorar y probar las rutas. El documento OpenAPI en JSON está en `http://localhost:3000/docs-json`. En Swagger, usa **Authorize** y pega el token de acceso para las rutas protegidas.

El inicio de sesión usa Passport Local (`email` y `password`) y entrega un JWT. En Thunder Client, envía `POST http://localhost:3000/auth/sign-in`, `Content-Type: application/json` y este body:

```json
{
  "email": "cliente1@gmail.com",
  "password": "<SEED_CUSTOMER_PASSWORD configurada en .env>"
}
```

La respuesta contiene `accessToken` (JWT con vigencia de 15 minutos). En las solicitudes protegidas selecciona **Auth > Bearer** y pega ese valor sin escribir `Bearer` en el campo del token. El seed crea `admin1@gmail.com`, `cajero1@gmail.com` y `cliente1@gmail.com`; sus contraseñas se leen de `SEED_ADMIN_PASSWORD`, `SEED_CASHIER_PASSWORD` y `SEED_CUSTOMER_PASSWORD` en `.env`. No guardes estas contraseñas en el repositorio. El email del cajero se normalizó a `cajero1@gmail.com` porque el valor solicitado `cajero1gmail.com` no tiene `@`.

Las contraseñas nuevas y las cuentas del seed se guardan con bcrypt. Las cuentas existentes con hashes del algoritmo anterior se convierten a bcrypt después de un inicio de sesión válido; una contraseña heredada de más de 72 bytes debe cambiarse para poder migrarla a bcrypt.

El inicio de sesión permite cinco fallos consecutivos por correo; después responde `429 Too Many Requests` y exige esperar 30 segundos. Si vuelve a fallar en los siguientes cinco intentos, se aplica otro bloqueo de 30 segundos. Un inicio correcto reinicia el contador. Los contadores son locales al proceso y se reinician al reiniciar el servidor; en despliegues con varias instancias se necesita almacenamiento compartido para aplicar el límite globalmente.

## Cash register and point-of-sale API

After signing in, send the access token as `Authorization: Bearer <token>`. Cash and sales endpoints are available to administrators and cashiers:

- `POST /cash/register/open` with `{"openingAmount":"100.00"}` opens one register per user.
- `GET /cash/register/current` returns the signed-in user's open register.
- `POST /cash/register/movements` records a `deposit`, `withdrawal` or signed `adjustment`. Withdrawals are stored as negative cash movements.
- `POST /sales` accepts `paymentMethod`, optional `customerId`, and product `items`. Stock deduction, sale lines and inventory movements commit together.
- `POST /cash/register/close` with `{"closingAmount":"125.00"}` closes the register and reports expected cash and variance. Only cash sales and recorded cash movements affect expected physical cash; card, bank transfer and QR sales do not.

## Ecommerce cart and orders

Sign in with a customer account and send its bearer token. Para probar direcciones en Thunder Client:

- `GET http://localhost:3000/customers/me/addresses` lista las direcciones.
- `POST http://localhost:3000/customers/me/addresses` crea una dirección. Body JSON:

```json
{
  "street": "Calle Principal 123",
  "city": "Santa Cruz",
  "department": "Santa Cruz",
  "reference": "Frente al parque",
  "isDefault": true
}
```

- `PUT http://localhost:3000/customers/me/addresses/{addressId}` reemplaza los campos de dirección. Envía `street` y `city`; los campos opcionales omitidos (`department`, `reference`) se limpian.
- `PATCH http://localhost:3000/customers/me/addresses/{addressId}` edita parcialmente la dirección. Por ejemplo, body `{"city":"La Paz"}`.
- `DELETE http://localhost:3000/customers/me/addresses/{addressId}` la elimina si no está asociada a un pedido.

`PUT` reemplaza la dirección y `PATCH` cambia solo los campos enviados. Para crear una cuenta de cliente en lugar de usar la cuenta sembrada, envía `POST /auth/sign-up` con `name`, `email`, `password` (mínimo 8 caracteres) y `phone` opcional.

- `POST /auth/sign-up` registers a customer with `name`, `email`, `password` and optional `phone`, and creates a linked customer profile automatically.
- `GET /customers/me/addresses` lists the signed-in customer's delivery addresses.
- `POST /customers/me/addresses` creates an address with `street`, `city`, optional `department` and `reference`, and optional `isDefault`.
- `PATCH /customers/me/addresses/:addressId` updates the address and can mark it as the default.
- `DELETE /customers/me/addresses/:addressId` removes an address when it is not linked to existing orders.
- `GET /cart` reads the caller's active cart; `POST /cart/items` adds `{ "productId": 1, "quantity": 2 }`.
- `PATCH /cart/items/:productId` updates a quantity; `DELETE /cart/items/:productId` removes the line.
- `POST /orders/checkout` accepts an `addressId`, with optional `paymentMethod` and `notes`. It checks address ownership and current product availability, stores product-only totals and address/price snapshots, and decreases inventory in one transaction. Adding to the cart does not reserve stock.
- `GET /orders/mine` lists only the caller's orders. `POST /orders/:id/cancel` cancels a pending order and returns stock exactly once.

Checkout creates a pending order. An optional payment method records the intended method; it does not mark the order as paid or process a payment. PostgreSQL migrations enforce one active cart per customer.

## Integrar MockPay

La documentación pública de [MockPay](https://site-mock-payment.funvaltech.cloud/) describe una pasarela sandbox. Su API está en `https://api-mock-payment.funvaltech.cloud`.

1. Registra el comercio en la consola de MockPay con el nombre del negocio, una `return_url` y `cancel_url` de tu frontend, y una `webhook_url` HTTPS pública de tu backend. La consola devuelve `publicKey` y `secretKey`.
2. Guarda `secretKey` solo como secreto del servidor (por ejemplo, en el gestor de secretos del proveedor cloud); nunca en el frontend, `.env.example` ni Git. La API crea un checkout con `POST /api/v1/payments`, `Authorization: Bearer <secretKey>` y JSON con `amount`, `currency` y `metadata.order_id`. La respuesta contiene `id` y `checkout_url`; el frontend redirige al usuario a esa URL.
3. Persiste el ID de transacción de MockPay vinculado al pedido. El webhook reporta `event`, `id`, `amount`, `currency`, `status`, `failure_reason` y `metadata.order_id`; procesa el evento de forma idempotente y confirma que transacción, pedido, monto y moneda coincidan. La guía consultada no documenta una firma del webhook; antes de marcar `paid`, valida el estado consultando la API de MockPay desde el backend. Nunca confíes en la redirección `return_url` para confirmar el pago.
4. Antes de activar la integración en producción, agrega y aplica una migración PostgreSQL para guardar el ID/estado de pago con una restricción única, implementa el endpoint público de webhook y define cómo liberar el inventario de pedidos que fallen o queden pendientes. El checkout actual crea pedidos pendientes y descuenta existencias antes del cobro.

La prueba sandbox indica que números de tarjeta que empiezan en `4242` simulan pago exitoso, `4000` simulan fondos insuficientes y otros números son rechazados. El backend de este proyecto todavía no inicia pagos ni procesa webhooks: requiere la clave del comercio y persistencia de pagos en la base de datos desplegada.

## Compile and run the project

```bash
# development
$ pnpm start

# watch mode
$ pnpm start:dev

# production mode
$ pnpm start:prod
```

## Run tests

```bash
# unit tests
$ pnpm test

# e2e tests
$ pnpm test:e2e

# test coverage
$ pnpm test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ pnpm add -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
