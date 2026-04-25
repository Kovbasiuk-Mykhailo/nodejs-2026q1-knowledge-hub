import { describe, it, expect } from 'vitest';
import { BadRequestException, ParseUUIDPipe } from '@nestjs/common';

describe('ParseUUIDPipe', () => {
  let pipe: ParseUUIDPipe;

  beforeEach(() => {
    pipe = new ParseUUIDPipe();
  });

  describe('valid UUIDs', () => {
    it('passes through a valid UUID v4', async () => {
      const uuid = 'a1b2c3d4-e5f6-4890-abcd-ef1234567890';
      const result = await pipe.transform(uuid, { type: 'param' });
      expect(result).toBe(uuid);
    });

    it('passes through a valid UUID v1', async () => {
      const uuid = '550e8400-e29b-11d4-a716-446655440000';
      const result = await pipe.transform(uuid, { type: 'param' });
      expect(result).toBe(uuid);
    });

    it('passes through uppercase UUID', async () => {
      const uuid = 'A1B2C3D4-E5F6-4890-ABCD-EF1234567890';
      const result = await pipe.transform(uuid, { type: 'param' });
      expect(result).toBe(uuid);
    });
  });

  describe('invalid inputs', () => {
    it('throws BadRequestException for a non-UUID string', async () => {
      await expect(
        pipe.transform('not-a-uuid', { type: 'param' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for an empty string', async () => {
      await expect(pipe.transform('', { type: 'param' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException for a plain number string', async () => {
      await expect(pipe.transform('12345', { type: 'param' })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws BadRequestException for UUID with wrong format', async () => {
      await expect(
        pipe.transform('a1b2c3d4-e5f6-7890-abcd', { type: 'param' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException for random text', async () => {
      await expect(
        pipe.transform('hello-world', { type: 'param' }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
