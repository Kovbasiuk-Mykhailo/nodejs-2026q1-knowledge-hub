import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { User } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UserRole } from '../common/enums/user-role.enum';
import {
  IUserRepository,
  USER_REPOSITORY,
} from './repositories/user-repository.interface';
import { ListQuery, PaginatedResult } from '../common/dto/list-query';

type SafeUser = Omit<User, 'password'>;

@Injectable()
export class UserService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
  ) {}

  private omitPassword({ password: _password, ...safe }: User): SafeUser {
    return safe;
  }

  async findAll(
    query: ListQuery = {},
  ): Promise<SafeUser[] | PaginatedResult<SafeUser>> {
    const result = await this.userRepository.findAll(query);
    if (Array.isArray(result)) {
      return result.map(this.omitPassword);
    }
    return { ...result, data: result.data.map(this.omitPassword) };
  }

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return this.omitPassword(user);
  }

  async create(dto: CreateUserDto): Promise<SafeUser> {
    const now = Date.now();
    const user: User = {
      id: randomUUID(),
      login: dto.login,
      password: dto.password,
      role: dto.role ?? UserRole.VIEWER,
      createdAt: now,
      updatedAt: now,
    };
    const saved = await this.userRepository.save(user);
    return this.omitPassword(saved);
  }

  async updatePassword(id: string, dto: UpdatePasswordDto): Promise<SafeUser> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    if (user.password !== dto.oldPassword) {
      throw new ForbiddenException('Old password is incorrect');
    }
    user.password = dto.newPassword;
    user.updatedAt = Date.now();
    const saved = await this.userRepository.save(user);
    return this.omitPassword(saved);
  }

  async remove(id: string): Promise<void> {
    const user = await this.userRepository.findById(id);
    if (!user) throw new NotFoundException(`User ${id} not found`);
    await this.userRepository.delete(id);
  }
}
