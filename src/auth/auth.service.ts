import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { Role } from './types/role.enum';

@Injectable()
export class AuthService {
  constructor(
    private prismaService: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prismaService.user.findUnique({
      where: { email },
      include: {
        userPermissions: {
          include: { permission: true },
        },
      },
    });

    if (user && (await bcrypt.compare(password, user.password))) {
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.userPermissions.map((up) => up.permission.name),
      };
    }

    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async register(email: string, password: string, name: string, role: Role) {
    const hashedPassword = await bcrypt.hash(password, 10);
    
    return this.prismaService.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        role,
      },
    });
  }
}
