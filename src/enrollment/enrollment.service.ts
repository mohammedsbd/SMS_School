import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Enrollment, Prisma, EnrollmentStatus } from '@prisma/client';

@Injectable()
export class EnrollmentService {
  constructor(private prisma: PrismaService) {}

  async createEnrollment(data: Prisma.EnrollmentCreateInput): Promise<Enrollment> {
    return this.prisma.enrollment.create({
      data,
    });
  }

  async createEnrollmentWithProfile(
    userId: string,
    schoolId: string,
    academicYear: string,
    grade: number,
    personalDetails: {
      dateOfBirth?: string;
      gender?: string;
      address?: string;
      phone?: string;
      emergencyContact?: string;
    },
    guardianDetails: {
      guardianName?: string;
      guardianPhone?: string;
      guardianEmail?: string;
    },
    documents?: any,
  ): Promise<Enrollment> {
    // Validate dateOfBirth if provided
    if (personalDetails.dateOfBirth) {
      const date = new Date(personalDetails.dateOfBirth);
      if (isNaN(date.getTime())) {
        throw new Error('Invalid date of birth provided');
      }
    }

    // Validate that the school exists
    const school = await this.prisma.school.findUnique({
      where: { id: schoolId },
    });
    if (!school) {
      throw new Error('School not found');
    }

    // Check if student profile already exists
    let studentProfile = await this.prisma.studentProfile.findUnique({
      where: { userId },
    });

    if (!studentProfile) {
      // Generate a unique student ID
      const studentId = `STU${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

      // Create student profile if it doesn't exist
      studentProfile = await this.prisma.studentProfile.create({
        data: {
          userId,
          schoolId,
          studentId,
          academicYear,
          enrollmentStatus: 'PENDING',
          dateOfBirth: personalDetails.dateOfBirth ? new Date(personalDetails.dateOfBirth) : undefined,
          gender: personalDetails.gender,
          address: personalDetails.address,
          phone: personalDetails.phone,
          emergencyContact: personalDetails.emergencyContact,
          guardianName: guardianDetails.guardianName,
          guardianPhone: guardianDetails.guardianPhone,
          guardianEmail: guardianDetails.guardianEmail,
          documents,
        },
      });
    }

    // Create enrollment request
    return this.prisma.enrollment.create({
      data: {
        studentId: userId,
        schoolId,
        academicYear,
        grade,
        documents,
      },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });
  }

  async getEnrollmentById(id: string): Promise<Enrollment | null> {
    return this.prisma.enrollment.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });
  }

  async getEnrollmentsByStudentId(studentId: string): Promise<Enrollment[]> {
    return this.prisma.enrollment.findMany({
      where: { studentId },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getEnrollmentsBySchoolId(schoolId: string): Promise<Enrollment[]> {
    return this.prisma.enrollment.findMany({
      where: { schoolId },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateEnrollmentStatus(
    id: string,
    status: EnrollmentStatus,
    rejectionReason?: string,
  ): Promise<Enrollment> {
    const data: Prisma.EnrollmentUpdateInput = { status };
    if (rejectionReason) {
      data.rejectionReason = rejectionReason;
    }

    // Update enrollment status
    const enrollment = await this.prisma.enrollment.update({
      where: { id },
      data,
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });

    // Update student profile enrollment status if it exists
    if (enrollment.student?.studentProfile) {
      await this.prisma.studentProfile.update({
        where: { id: enrollment.student.studentProfile.id },
        data: { enrollmentStatus: status },
      });
    }

    // If approved, use grade for auto-assignment (future implementation)
    if (status === 'APPROVED') {
      // TODO: Implement auto-assignment of class and section based on grade
    }

    return enrollment;
  }

  async updateEnrollmentAcademicPlacement(
    id: string,
    className?: string,
    section?: string,
  ): Promise<Enrollment> {
    // First, get the enrollment to find associated student profile
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { student: { include: { studentProfile: true } } },
    });

    if (!enrollment?.student?.studentProfile) {
      throw new Error('Student profile not found');
    }

    // Update student profile with academic placement
    await this.prisma.studentProfile.update({
      where: { id: enrollment.student.studentProfile.id },
      data: {
        ...(className && { className }),
        ...(section && { section }),
      },
    });

    // Return updated enrollment
    const updatedEnrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: { student: { include: { studentProfile: true } } },
    });

    if (!updatedEnrollment) {
      throw new Error('Enrollment not found');
    }

    return updatedEnrollment;
  }

  async deleteEnrollment(id: string): Promise<Enrollment> {
    return this.prisma.enrollment.delete({
      where: { id },
    });
  }
}
