import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // ── Users ────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { login: 'admin' },
    update: {},
    create: {
      login: 'admin',
      password: 'admin123',
      role: 'admin',
    },
  });

  const editor = await prisma.user.upsert({
    where: { login: 'nestjs_editor' },
    update: {},
    create: {
      login: 'nestjs_editor',
      password: 'editor123',
      role: 'editor',
    },
  });

  // ── Categories ────────────────────────────────────────────────────────────
  const [coreCategory, securityCategory, advancedCategory] = await Promise.all([
    prisma.category.upsert({
      where: { id: 'a1000000-0000-4000-8000-000000000001' },
      update: {},
      create: {
        id: 'a1000000-0000-4000-8000-000000000001',
        name: 'NestJS Core',
        description:
          'Fundamentals of the NestJS framework: modules, controllers, providers and DI',
      },
    }),
    prisma.category.upsert({
      where: { id: 'a2000000-0000-4000-8000-000000000002' },
      update: {},
      create: {
        id: 'a2000000-0000-4000-8000-000000000002',
        name: 'API Security',
        description:
          'Authentication, authorisation, guards and best practices for securing REST APIs',
      },
    }),
    prisma.category.upsert({
      where: { id: 'a3000000-0000-4000-8000-000000000003' },
      update: {},
      create: {
        id: 'a3000000-0000-4000-8000-000000000003',
        name: 'Advanced Patterns',
        description:
          'CQRS, event-driven architecture, interceptors and advanced NestJS techniques',
      },
    }),
  ]);

  // ── Tags ──────────────────────────────────────────────────────────────────
  const tagNames = ['nestjs', 'rest-api', 'typescript', 'prisma', 'jwt'];
  const tags = await Promise.all(
    tagNames.map((name) =>
      prisma.tag.upsert({ where: { name }, update: {}, create: { name } }),
    ),
  );
  const [nestjsTag, restTag, tsTag, prismaTag, jwtTag] = tags;

  // ── Articles ──────────────────────────────────────────────────────────────
  const articles = await Promise.all([
    prisma.article.upsert({
      where: { id: 'b1000000-0000-4000-8000-000000000001' },
      update: {},
      create: {
        id: 'b1000000-0000-4000-8000-000000000001',
        title: 'Building Your First REST API with NestJS',
        content:
          'NestJS is a progressive Node.js framework for building efficient and scalable server-side applications. ' +
          'In this guide we scaffold a project, define controllers and providers, and expose our first REST endpoints ' +
          'using the @Controller and @Get/@Post/@Put/@Delete decorators.',
        status: 'published',
        authorId: editor.id,
        categoryId: coreCategory.id,
        tags: {
          connect: [{ id: nestjsTag.id }, { id: restTag.id }, { id: tsTag.id }],
        },
      },
    }),
    prisma.article.upsert({
      where: { id: 'b2000000-0000-4000-8000-000000000002' },
      update: {},
      create: {
        id: 'b2000000-0000-4000-8000-000000000002',
        title: 'Dependency Injection and Modules in NestJS',
        content:
          'NestJS uses a powerful module system inspired by Angular. Every application has at least one root module. ' +
          'Providers decorated with @Injectable() are managed by the NestJS IoC container, enabling loose coupling ' +
          'and easy unit testing through constructor injection.',
        status: 'published',
        authorId: editor.id,
        categoryId: coreCategory.id,
        tags: { connect: [{ id: nestjsTag.id }, { id: tsTag.id }] },
      },
    }),
    prisma.article.upsert({
      where: { id: 'b3000000-0000-4000-8000-000000000003' },
      update: {},
      create: {
        id: 'b3000000-0000-4000-8000-000000000003',
        title: 'JWT Authentication in NestJS with Guards',
        content:
          'Securing a REST API starts with authentication. This article walks through integrating @nestjs/jwt, ' +
          'implementing an AuthGuard, and protecting routes using the @UseGuards() decorator. ' +
          'We also cover refresh token rotation and storing tokens securely.',
        status: 'published',
        authorId: admin.id,
        categoryId: securityCategory.id,
        tags: {
          connect: [
            { id: nestjsTag.id },
            { id: jwtTag.id },
            { id: restTag.id },
          ],
        },
      },
    }),
    prisma.article.upsert({
      where: { id: 'b4000000-0000-4000-8000-000000000004' },
      update: {},
      create: {
        id: 'b4000000-0000-4000-8000-000000000004',
        title: 'Role-Based Access Control (RBAC) with NestJS',
        content:
          'RBAC allows you to restrict API endpoints based on user roles such as ADMIN, EDITOR and VIEWER. ' +
          'We implement a custom @Roles() decorator, a RolesGuard that reads roles metadata, ' +
          'and wire everything together with the Reflector service.',
        status: 'draft',
        authorId: admin.id,
        categoryId: securityCategory.id,
        tags: { connect: [{ id: nestjsTag.id }, { id: jwtTag.id }] },
      },
    }),
    prisma.article.upsert({
      where: { id: 'b5000000-0000-4000-8000-000000000005' },
      update: {},
      create: {
        id: 'b5000000-0000-4000-8000-000000000005',
        title: 'Database Integration with Prisma ORM in NestJS',
        content:
          'Prisma is the preferred ORM for NestJS projects. This article covers creating a PrismaService ' +
          'that extends PrismaClient, defining a global PrismaModule, and using the Prisma Client ' +
          'inside repositories to perform type-safe CRUD operations against PostgreSQL.',
        status: 'published',
        authorId: editor.id,
        categoryId: coreCategory.id,
        tags: {
          connect: [
            { id: nestjsTag.id },
            { id: prismaTag.id },
            { id: tsTag.id },
          ],
        },
      },
    }),
    prisma.article.upsert({
      where: { id: 'b6000000-0000-4000-8000-000000000006' },
      update: {},
      create: {
        id: 'b6000000-0000-4000-8000-000000000006',
        title: 'CQRS Pattern and Event Sourcing in NestJS',
        content:
          'The @nestjs/cqrs package brings Command Query Responsibility Segregation to NestJS. ' +
          'Commands mutate state through CommandHandlers while Queries retrieve data through QueryHandlers. ' +
          'Combined with EventBus and Sagas, this enables event-driven microservice architectures.',
        status: 'archived',
        authorId: null,
        categoryId: advancedCategory.id,
        tags: { connect: [{ id: nestjsTag.id }, { id: tsTag.id }] },
      },
    }),
  ]);

  // ── Comments ──────────────────────────────────────────────────────────────
  await Promise.all([
    prisma.comment.upsert({
      where: { id: 'c1000000-0000-4000-8000-000000000001' },
      update: {},
      create: {
        id: 'c1000000-0000-4000-8000-000000000001',
        content:
          'This is exactly what I needed to get started. The decorator approach is very clean!',
        articleId: articles[0].id,
        authorId: null,
      },
    }),
    prisma.comment.upsert({
      where: { id: 'c2000000-0000-4000-8000-000000000002' },
      update: {},
      create: {
        id: 'c2000000-0000-4000-8000-000000000002',
        content:
          'The DI system really shines in large codebases. Great explanation of module scoping.',
        articleId: articles[1].id,
        authorId: admin.id,
      },
    }),
    prisma.comment.upsert({
      where: { id: 'c3000000-0000-4000-8000-000000000003' },
      update: {},
      create: {
        id: 'c3000000-0000-4000-8000-000000000003',
        content:
          'Would love to see a follow-up on refresh token rotation and blacklisting.',
        articleId: articles[2].id,
        authorId: editor.id,
      },
    }),
    prisma.comment.upsert({
      where: { id: 'c4000000-0000-4000-8000-000000000004' },
      update: {},
      create: {
        id: 'c4000000-0000-4000-8000-000000000004',
        content:
          'Combining Prisma with NestJS repositories gives a really elegant architecture.',
        articleId: articles[4].id,
        authorId: admin.id,
      },
    }),
  ]);

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
