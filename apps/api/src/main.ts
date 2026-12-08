import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import type { Env } from './config/env.js';

const app = setupApp(await NestFactory.create(AppModule));
const port = app.get(ConfigService<Env, true>).get('PORT', { infer: true });
await app.listen(port);
