import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SchoolService {
  constructor(private prismaService: PrismaService) {}

  async createSchool(data: { name: string; address: string; email: string; phone: string }) {
    // Check if email already exists
    const existingSchool = await this.prismaService.school.findUnique({
      where: { email: data.email },
    });

    if (existingSchool) {
      throw new ConflictException('School with this email already exists');
    }

    return this.prismaService.school.create({
      data,
    });
  }

  async getAllSchools() {
    return this.prismaService.school.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async getSchoolById(id: string) {
    const school = await this.prismaService.school.findUnique({
      where: { id },
    });

    if (!school) {
      throw new NotFoundException('School not found');
    }

    return school;
  }

  async updateSchool(id: string, data: { name?: string; address?: string; email?: string; phone?: string }) {
    // Check if school exists
    await this.getSchoolById(id);

    // Check if email is being updated and if it conflicts
    if (data.email) {
      const existingSchool = await this.prismaService.school.findUnique({
        where: { email: data.email },
      });

      if (existingSchool && existingSchool.id !== id) {
        throw new ConflictException('School with this email already exists');
      }
    }

    return this.prismaService.school.update({
      where: { id },
      data,
    });
  }

  async deleteSchool(id: string) {
    // Check if school exists
    await this.getSchoolById(id);

    return this.prismaService.school.delete({
      where: { id },
    });
  }
}
