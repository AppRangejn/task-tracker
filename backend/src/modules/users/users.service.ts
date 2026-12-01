import { Injectable, NotFoundException } from '@nestjs/common';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersRepository } from './users.repository';

const normalizeEmail = (email: string) => email.trim().toLowerCase();

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findByEmail(email: string): Promise<UserResponseDto | null> {
    const user = await this.usersRepository.findByEmail(normalizeEmail(email));
    return user ? UserResponseDto.fromEntity(user) : null;
  }

  async findAuthCredentialsByEmail(email: string) {
    return this.usersRepository.findAuthCredentialsByEmail(
      normalizeEmail(email),
    );
  }

  async findById(id: string): Promise<UserResponseDto | null> {
    const user = await this.usersRepository.findById(id);
    return user ? UserResponseDto.fromEntity(user) : null;
  }

  async findByIdOrThrow(id: string): Promise<UserResponseDto> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async create(data: {
    email: string;
    passwordHash: string;
    name: string;
  }): Promise<UserResponseDto> {
    const user = await this.usersRepository.create({
      ...data,
      email: normalizeEmail(data.email),
    });
    return UserResponseDto.fromEntity(user);
  }
}
