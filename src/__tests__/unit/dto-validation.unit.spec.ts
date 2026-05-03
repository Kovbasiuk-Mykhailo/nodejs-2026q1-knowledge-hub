import 'reflect-metadata';
import { describe, it, expect } from 'vitest';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { SignupDto } from '../../auth/dto/signup.dto';
import { LoginDto } from '../../auth/dto/login.dto';
import { RefreshDto } from '../../auth/dto/refresh.dto';
import { CreateUserDto } from '../../user/dto/create-user.dto';
import { UpdatePasswordDto } from '../../user/dto/update-password.dto';
import { CreateArticleDto } from '../../article/dto/create-article.dto';
import { ArticleQueryDto } from '../../article/dto/article-query.dto';
import { CreateCategoryDto } from '../../category/dto/create-category.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { SortingDto } from '../../common/dto/sorting.dto';
import { UserRole } from '../../common/enums/user-role.enum';
import { ArticleStatus } from '../../common/enums/article-status.enum';
import { CreateCommentDto } from '../../comment/dto/create-comment.dto';
import { UserQueryDto } from '../../user/dto/user-query.dto';

const hasErrors = async (DtoClass: any, data: object) => {
  const instance = plainToInstance(DtoClass, data);
  const errors = await validate(instance as object);
  return errors.length > 0;
};

const isValid = async (DtoClass: any, data: object) =>
  !(await hasErrors(DtoClass, data));

describe('DTO Validation', () => {
  describe('SignupDto', () => {
    it('passes with valid login and password', async () => {
      expect(
        await isValid(SignupDto, { login: 'alice', password: 'secret' }),
      ).toBe(true);
    });

    it('fails when login is missing', async () => {
      expect(await hasErrors(SignupDto, { password: 'secret' })).toBe(true);
    });

    it('fails when password is missing', async () => {
      expect(await hasErrors(SignupDto, { login: 'alice' })).toBe(true);
    });

    it('fails when login is empty string', async () => {
      expect(
        await hasErrors(SignupDto, { login: '', password: 'secret' }),
      ).toBe(true);
    });

    it('fails when password is empty string', async () => {
      expect(await hasErrors(SignupDto, { login: 'alice', password: '' })).toBe(
        true,
      );
    });
  });

  describe('LoginDto', () => {
    it('passes with valid credentials', async () => {
      expect(await isValid(LoginDto, { login: 'bob', password: 'pass' })).toBe(
        true,
      );
    });

    it('fails when login is missing', async () => {
      expect(await hasErrors(LoginDto, { password: 'pass' })).toBe(true);
    });

    it('fails when password is missing', async () => {
      expect(await hasErrors(LoginDto, { login: 'bob' })).toBe(true);
    });
  });

  describe('RefreshDto', () => {
    it('passes with a refresh token', async () => {
      expect(
        await isValid(RefreshDto, { refreshToken: 'some.token.here' }),
      ).toBe(true);
    });

    it('passes when refreshToken is absent (optional)', async () => {
      expect(await isValid(RefreshDto, {})).toBe(true);
    });
  });

  describe('CreateUserDto', () => {
    it('passes with required fields only', async () => {
      expect(
        await isValid(CreateUserDto, { login: 'user1', password: 'pass' }),
      ).toBe(true);
    });

    it('passes with all fields', async () => {
      expect(
        await isValid(CreateUserDto, {
          login: 'user1',
          password: 'pass',
          role: UserRole.EDITOR,
        }),
      ).toBe(true);
    });

    it('fails with invalid role enum', async () => {
      expect(
        await hasErrors(CreateUserDto, {
          login: 'user1',
          password: 'pass',
          role: 'superadmin',
        }),
      ).toBe(true);
    });

    it('fails when login is missing', async () => {
      expect(await hasErrors(CreateUserDto, { password: 'pass' })).toBe(true);
    });

    it('fails when password is missing', async () => {
      expect(await hasErrors(CreateUserDto, { login: 'user1' })).toBe(true);
    });
  });

  describe('UpdatePasswordDto', () => {
    it('passes with both password fields', async () => {
      expect(
        await isValid(UpdatePasswordDto, {
          oldPassword: 'old',
          newPassword: 'new',
        }),
      ).toBe(true);
    });

    it('fails when oldPassword is missing', async () => {
      expect(await hasErrors(UpdatePasswordDto, { newPassword: 'new' })).toBe(
        true,
      );
    });

    it('fails when newPassword is missing', async () => {
      expect(await hasErrors(UpdatePasswordDto, { oldPassword: 'old' })).toBe(
        true,
      );
    });
  });

  describe('CreateArticleDto', () => {
    it('passes with required fields', async () => {
      expect(
        await isValid(CreateArticleDto, {
          title: 'My Article',
          content: 'Content here',
        }),
      ).toBe(true);
    });

    it('passes with all fields including valid enum and UUIDs', async () => {
      expect(
        await isValid(CreateArticleDto, {
          title: 'My Article',
          content: 'Content',
          status: ArticleStatus.PUBLISHED,
          authorId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
          categoryId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567891',
          tags: ['nestjs', 'typescript'],
        }),
      ).toBe(true);
    });

    it('fails when title is missing', async () => {
      expect(await hasErrors(CreateArticleDto, { content: 'Content' })).toBe(
        true,
      );
    });

    it('fails when content is missing', async () => {
      expect(await hasErrors(CreateArticleDto, { title: 'Title' })).toBe(true);
    });

    it('fails with invalid status enum value', async () => {
      expect(
        await hasErrors(CreateArticleDto, {
          title: 'T',
          content: 'C',
          status: 'pending',
        }),
      ).toBe(true);
    });

    it('fails with invalid authorId UUID', async () => {
      expect(
        await hasErrors(CreateArticleDto, {
          title: 'T',
          content: 'C',
          authorId: 'not-a-uuid',
        }),
      ).toBe(true);
    });

    it('fails with invalid categoryId UUID', async () => {
      expect(
        await hasErrors(CreateArticleDto, {
          title: 'T',
          content: 'C',
          categoryId: 'bad-id',
        }),
      ).toBe(true);
    });
  });

  describe('ArticleQueryDto', () => {
    it('passes with no filters', async () => {
      expect(await isValid(ArticleQueryDto, {})).toBe(true);
    });

    it('passes with valid status', async () => {
      expect(
        await isValid(ArticleQueryDto, { status: ArticleStatus.DRAFT }),
      ).toBe(true);
    });

    it('fails with invalid status enum', async () => {
      expect(
        await hasErrors(ArticleQueryDto, { status: 'invalid_status' }),
      ).toBe(true);
    });

    it('fails with invalid categoryId UUID', async () => {
      expect(
        await hasErrors(ArticleQueryDto, { categoryId: 'not-a-uuid' }),
      ).toBe(true);
    });

    it('passes with valid categoryId UUID', async () => {
      expect(
        await isValid(ArticleQueryDto, {
          categoryId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
        }),
      ).toBe(true);
    });

    it('fails with invalid sortBy field', async () => {
      expect(
        await hasErrors(ArticleQueryDto, { sortBy: 'unknown_field' }),
      ).toBe(true);
    });

    it('passes with valid sortBy field', async () => {
      expect(await isValid(ArticleQueryDto, { sortBy: 'title' })).toBe(true);
    });
  });

  describe('CreateCategoryDto', () => {
    it('passes with required fields', async () => {
      expect(
        await isValid(CreateCategoryDto, {
          name: 'Tech',
          description: 'Technology',
        }),
      ).toBe(true);
    });

    it('fails when name is missing', async () => {
      expect(await hasErrors(CreateCategoryDto, { description: 'Tech' })).toBe(
        true,
      );
    });

    it('fails when description is missing', async () => {
      expect(await hasErrors(CreateCategoryDto, { name: 'Tech' })).toBe(true);
    });
  });

  describe('PaginationDto', () => {
    it('passes with valid page and limit', async () => {
      expect(await isValid(PaginationDto, { page: 1, limit: 10 })).toBe(true);
    });

    it('passes when fields are absent (optional)', async () => {
      expect(await isValid(PaginationDto, {})).toBe(true);
    });

    it('fails when page is 0 (Min(1))', async () => {
      expect(await hasErrors(PaginationDto, { page: 0 })).toBe(true);
    });

    it('fails when page is negative', async () => {
      expect(await hasErrors(PaginationDto, { page: -1 })).toBe(true);
    });

    it('fails when limit is 0 (IsPositive)', async () => {
      expect(await hasErrors(PaginationDto, { limit: 0 })).toBe(true);
    });

    it('fails when limit is negative', async () => {
      expect(await hasErrors(PaginationDto, { limit: -5 })).toBe(true);
    });
  });

  describe('SortingDto', () => {
    it('passes with valid order asc', async () => {
      expect(await isValid(SortingDto, { order: 'asc' })).toBe(true);
    });

    it('passes with valid order desc', async () => {
      expect(await isValid(SortingDto, { order: 'desc' })).toBe(true);
    });

    it('fails with invalid order value', async () => {
      expect(await hasErrors(SortingDto, { order: 'random' })).toBe(true);
    });

    it('passes when fields are absent', async () => {
      expect(await isValid(SortingDto, {})).toBe(true);
    });
  });

  describe('CreateCommentDto', () => {
    it('passes with all required fields', async () => {
      expect(
        await isValid(CreateCommentDto, {
          content: 'Great article!',
          articleId: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
        }),
      ).toBe(true);
    });

    it('passes with optional authorId as UUID', async () => {
      expect(
        await isValid(CreateCommentDto, {
          content: 'Nice post',
          articleId: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
          authorId: 'b2c3d4e5-f6a7-4890-bcde-f12345678901',
        }),
      ).toBe(true);
    });

    it('fails when content is missing', async () => {
      expect(
        await hasErrors(CreateCommentDto, {
          articleId: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
        }),
      ).toBe(true);
    });

    it('fails when articleId is missing', async () => {
      expect(await hasErrors(CreateCommentDto, { content: 'Hello' })).toBe(
        true,
      );
    });

    it('fails when articleId is not a valid UUID', async () => {
      expect(
        await hasErrors(CreateCommentDto, {
          content: 'Hello',
          articleId: 'not-a-uuid',
        }),
      ).toBe(true);
    });

    it('fails when authorId is not a valid UUID', async () => {
      expect(
        await hasErrors(CreateCommentDto, {
          content: 'Hello',
          articleId: 'a1b2c3d4-e5f6-4890-abcd-ef1234567890',
          authorId: 'invalid-id',
        }),
      ).toBe(true);
    });
  });

  describe('UserQueryDto', () => {
    it('passes with no filters', async () => {
      expect(await isValid(UserQueryDto, {})).toBe(true);
    });

    it('passes with valid sortBy field', async () => {
      expect(await isValid(UserQueryDto, { sortBy: 'login' })).toBe(true);
    });

    it('passes with all valid sortBy options', async () => {
      const validFields = ['id', 'login', 'role', 'createdAt', 'updatedAt'];
      for (const field of validFields) {
        expect(await isValid(UserQueryDto, { sortBy: field })).toBe(true);
      }
    });

    it('fails with invalid sortBy field', async () => {
      expect(await hasErrors(UserQueryDto, { sortBy: 'unknownField' })).toBe(
        true,
      );
    });

    it('passes with valid pagination', async () => {
      expect(await isValid(UserQueryDto, { page: 1, limit: 20 })).toBe(true);
    });

    it('fails with invalid page value', async () => {
      expect(await hasErrors(UserQueryDto, { page: 0 })).toBe(true);
    });
  });
});
