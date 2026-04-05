import { Injectable } from '@nestjs/common';
import { User } from '../user.entity';
import { IUserRepository } from './user-repository.interface';

@Injectable()
export class InMemoryUserRepository implements IUserRepository {
  private users: User[] = [];

  findAll(): User[] {
    return this.users;
  }

  findById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  save(user: User): User {
    const idx = this.users.findIndex((u) => u.id === user.id);
    if (idx === -1) {
      this.users.push(user);
    } else {
      this.users[idx] = user;
    }
    return user;
  }

  delete(id: string): void {
    this.users = this.users.filter((u) => u.id !== id);
  }

  findByIds(ids: string[]): User[] {
    return this.users.filter((u) => ids.includes(u.id));
  }
}
