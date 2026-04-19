import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';
import { TokenBlacklistService } from './token-blacklist.service';
import { SignupDto } from './dto/signup.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly tokenBlacklist: TokenBlacklistService,
  ) {}

  async signup(dto: SignupDto) {
    return this.userService.create({
      login: dto.login,
      password: dto.password,
    });
  }

  async login(dto: LoginDto) {
    const user = await this.userService.findByLogin(dto.login);
    if (!user) {
      throw new ForbiddenException('Invalid credentials');
    }
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new ForbiddenException('Invalid credentials');
    }
    return this.generateTokens({
      userId: user.id,
      login: user.login,
      role: user.role,
    });
  }

  async refresh(dto: RefreshDto) {
    if (!dto.refreshToken) {
      throw new UnauthorizedException('Refresh token is missing');
    }
    if (this.tokenBlacklist.has(dto.refreshToken)) {
      throw new ForbiddenException('Refresh token has been invalidated');
    }
    try {
      const payload = this.jwtService.verify<
        JwtPayload & { iat: number; exp: number }
      >(dto.refreshToken, { secret: process.env.JWT_SECRET_REFRESH_KEY });
      return this.generateTokens({
        userId: payload.userId,
        login: payload.login,
        role: payload.role,
      });
    } catch {
      throw new ForbiddenException('Refresh token is invalid or expired');
    }
  }

  async logout(refreshToken: string): Promise<void> {
    if (refreshToken) {
      this.tokenBlacklist.add(refreshToken);
    }
  }

  private generateTokens(payload: JwtPayload) {
    const accessToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET_KEY,
      expiresIn: process.env.TOKEN_EXPIRE_TIME,
    });
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET_REFRESH_KEY,
      expiresIn: process.env.TOKEN_REFRESH_EXPIRE_TIME,
    });
    return { accessToken, refreshToken };
  }
}
