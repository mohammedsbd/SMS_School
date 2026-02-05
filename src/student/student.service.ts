import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StudentProfile } from '@prisma/client';

@Injectable()
export class StudentService {
  constructor(private prisma: PrismaService) {}

  async getStudentProfile(userId: string): Promise<StudentProfile | null> {
    return this.prisma.studentProfile.findUnique({
      where: { userId },
    });
  }

  async updateStudentProfile(
    userId: string,
    data: {
      address?: string;
      phone?: string;
      emergencyContact?: string;
    },
  ): Promise<StudentProfile> {
    return this.prisma.studentProfile.update({
      where: { userId },
      data,
    });
  }
}
