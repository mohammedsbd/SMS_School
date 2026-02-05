import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Enrollment, StudentProfile, EnrollmentStatus } from '@prisma/client';

@Injectable()
export class RegistrarService {
  constructor(private prisma: PrismaService) {}

  async getEnrollmentRequests(
    schoolId: string,
    filters: {
      status?: EnrollmentStatus;
      academicYear?: string;
      className?: string;
    },
  ): Promise<Enrollment[]> {
    const where: any = { schoolId };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.academicYear) {
      where.academicYear = filters.academicYear;
    }

    if (filters.className) {
      where.student = {
        studentProfile: {
          className: filters.className,
        },
      };
    }

    return this.prisma.enrollment.findMany({
      where,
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
    enrollmentId: string,
    schoolId: string,
    status: EnrollmentStatus,
    rejectionReason?: string,
    className?: string,
    section?: string,
    rollNumber?: string,
  ): Promise<Enrollment> {
    // Verify enrollment belongs to the school
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });

    if (!enrollment || enrollment.schoolId !== schoolId) {
      throw new Error('Enrollment not found or access denied');
    }

    // Update enrollment status
    const updatedEnrollment = await this.prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        status,
        rejectionReason: rejectionReason || null,
      },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });

    // If approved, update student profile with academic placement
    if (status === 'APPROVED' && enrollment.student?.studentProfile) {
      await this.prisma.studentProfile.update({
        where: { id: enrollment.student.studentProfile.id },
        data: {
          enrollmentStatus: status,
          className: className || undefined,
          section: section || undefined,
          rollNumber: rollNumber || undefined,
        },
      });
    } else if (enrollment.student?.studentProfile) {
      // Update enrollment status in profile for other statuses
      await this.prisma.studentProfile.update({
        where: { id: enrollment.student.studentProfile.id },
        data: { enrollmentStatus: status },
      });
    }

    return updatedEnrollment;
  }

  async getEnrolledStudents(
    schoolId: string,
    filters: {
      search?: string;
      className?: string;
      section?: string;
      academicYear?: string;
    },
  ): Promise<StudentProfile[]> {
    const where: any = {
      schoolId,
      enrollmentStatus: 'APPROVED',
    };

    if (filters.className) {
      where.className = filters.className;
    }

    if (filters.section) {
      where.section = filters.section;
    }

    if (filters.academicYear) {
      where.academicYear = filters.academicYear;
    }

    let students = await this.prisma.studentProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { studentId: 'asc' },
    });

    // Apply search filter if provided
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      students = students.filter(student =>
        student.user.name.toLowerCase().includes(searchLower) ||
        student.studentId.toLowerCase().includes(searchLower) ||
        student.rollNumber?.toLowerCase().includes(searchLower)
      );
    }

    return students;
  }

  async getStudentProfile(studentId: string, schoolId: string): Promise<StudentProfile | null> {
    return this.prisma.studentProfile.findFirst({
      where: {
        studentId,
        schoolId,
        enrollmentStatus: 'APPROVED',
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async updateStudentProfile(
    studentId: string,
    schoolId: string,
    data: {
      address?: string;
      phone?: string;
      emergencyContact?: string;
      guardianName?: string;
      guardianPhone?: string;
      guardianEmail?: string;
      className?: string;
      section?: string;
      rollNumber?: string;
    },
  ): Promise<StudentProfile> {
    const studentProfile = await this.prisma.studentProfile.findFirst({
      where: {
        studentId,
        schoolId,
        enrollmentStatus: 'APPROVED',
      },
    });

    if (!studentProfile) {
      throw new Error('Student not found or access denied');
    }

    return this.prisma.studentProfile.update({
      where: { id: studentProfile.id },
      data,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });
  }

  async deleteStudent(studentId: string, schoolId: string): Promise<void> {
    const studentProfile = await this.prisma.studentProfile.findFirst({
      where: {
        studentId,
        schoolId,
        enrollmentStatus: 'APPROVED',
      },
    });

    if (!studentProfile) {
      throw new Error('Student not found or access denied');
    }

    // First, delete any enrollments associated with the student
    await this.prisma.enrollment.deleteMany({
      where: {
        studentId: studentProfile.userId,
        schoolId,
      },
    });

    // Then delete the student profile
    await this.prisma.studentProfile.delete({
      where: { id: studentProfile.id },
    });
  }

  async getEnrollmentById(enrollmentId: string, schoolId: string): Promise<Enrollment | null> {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
    });

    if (!enrollment || enrollment.schoolId !== schoolId) {
      return null;
    }

    return enrollment;
  }

  async deleteEnrollment(enrollmentId: string, schoolId: string): Promise<void> {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
    });

    if (!enrollment || enrollment.schoolId !== schoolId) {
      throw new Error('Enrollment not found or access denied');
    }

    await this.prisma.enrollment.delete({
      where: { id: enrollmentId },
    });
  }

  async getAcademicYears(schoolId: string): Promise<string[]> {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { schoolId },
      select: { academicYear: true },
      distinct: ['academicYear'],
      orderBy: { academicYear: 'desc' },
    });

    return enrollments.map(enrollment => enrollment.academicYear);
  }

  async getClasses(schoolId: string, academicYear?: string): Promise<string[]> {
    const where: any = { schoolId, enrollmentStatus: 'APPROVED' };
    
    if (academicYear) {
      where.academicYear = academicYear;
    }

    const studentProfiles = await this.prisma.studentProfile.findMany({
      where,
      select: { className: true },
      distinct: ['className'],
      orderBy: { className: 'asc' },
    });

    return studentProfiles
      .map(profile => profile.className)
      .filter((className): className is string => className !== null && className !== undefined);
  }
}

