import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('returns file categories from the database', () => {
    return request(app.getHttpServer())
      .get('/file-categories')
      .expect(200)
      .expect((response) => {
        expect(Array.isArray(response.body)).toBe(true);
      });
  });

  it('rejects invalid category identifiers', () => {
    return request(app.getHttpServer())
      .get('/file-categories/not-a-uuid')
      .expect(400);
  });

  afterEach(async () => {
    await app.close();
  });
});
