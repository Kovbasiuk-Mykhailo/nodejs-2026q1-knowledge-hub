import { describe, it, expect } from 'vitest';
import { TokenBlacklistService } from '../../auth/token-blacklist.service';

describe('TokenBlacklistService', () => {
  let service: TokenBlacklistService;

  beforeEach(() => {
    service = new TokenBlacklistService();
  });

  describe('add', () => {
    it('adds a token to the blacklist', () => {
      service.add('some.token.here');

      expect(service.has('some.token.here')).toBe(true);
    });

    it('can add multiple tokens', () => {
      service.add('token.one');
      service.add('token.two');

      expect(service.has('token.one')).toBe(true);
      expect(service.has('token.two')).toBe(true);
    });
  });

  describe('has', () => {
    it('returns false when token is not in blacklist', () => {
      expect(service.has('unknown.token')).toBe(false);
    });

    it('returns true when token was previously added', () => {
      const token = 'blacklisted.jwt.token';
      service.add(token);

      expect(service.has(token)).toBe(true);
    });

    it('returns false for token not added even if similar tokens exist', () => {
      service.add('token.a');

      expect(service.has('token.b')).toBe(false);
    });

    it('each new instance starts with empty blacklist', () => {
      const first = new TokenBlacklistService();
      first.add('some.token');

      const second = new TokenBlacklistService();

      expect(second.has('some.token')).toBe(false);
    });
  });
});
