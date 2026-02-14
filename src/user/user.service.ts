// users.service.ts
import { Injectable, ConflictException } from '@nestjs/common';
import { Prisma, User as PrismaUser } from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserInput, User } from './user.type';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private toUser(u: PrismaUser): User {
    return {
      id: u.id,
      email: u.email,
      passwordHash: u.passwordHash,
      name: u.name,
      role: u.role,
    };
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const normalized = email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { email: normalized },
    });

    return user ? this.toUser(user) : undefined;
  }

  async create(data: CreateUserInput): Promise<User> {
    const email = data.email.trim().toLowerCase();
    const name = data.name.trim();
    const role = data.role;

    try {
      const user = await this.prisma.user.create({
        data: { email, passwordHash: data.passwordHash, name, role },
      });
      return this.toUser(user);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException('Email already exists');
      }
      throw err;
    }
  }

  async findById(id: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    return user ? this.toUser(user) : undefined;
  }
}

