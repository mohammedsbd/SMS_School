import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard } from '../auth/guards/roles.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Permissions } from '../auth/decorators/permissions.decorator';
import { Role } from '../auth/types/role.enum';
import { SchoolService } from './school.service';

@Controller('schools')
@UseGuards(AuthGuard('jwt'), RolesGuard, PermissionsGuard)
@Roles(Role.SUPER_ADMIN)
export class SchoolController {
  constructor(private schoolService: SchoolService) {}

  @Post()
  @Permissions('manage_schools')
  async createSchool(
    @Body() body: { name: string; address: string; email: string; phone: string },
  ) {
    try {
      const school = await this.schoolService.createSchool(body);
      return school;
    } catch (error) {
      throw new HttpException(
        'Failed to create school: ' + error.message,
        HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Get()
  @Permissions('manage_schools')
  async getAllSchools() {
    try {
      const schools = await this.schoolService.getAllSchools();
      return schools;
    } catch (error) {
      throw new HttpException(
        'Failed to get schools: ' + error.message,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':id')
  @Permissions('manage_schools')
  async getSchoolById(@Param('id') id: string) {
    try {
      const school = await this.schoolService.getSchoolById(id);
      return school;
    } catch (error) {
      throw new HttpException(
        'Failed to get school: ' + error.message,
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Put(':id')
  @Permissions('manage_schools')
  async updateSchool(
    @Param('id') id: string,
    @Body() body: { name?: string; address?: string; email?: string; phone?: string },
  ) {
    try {
      const school = await this.schoolService.updateSchool(id, body);
      return school;
    } catch (error) {
      throw new HttpException(
        'Failed to update school: ' + error.message,
        error.status || HttpStatus.BAD_REQUEST,
      );
    }
  }

  @Delete(':id')
  @Permissions('manage_schools')
  async deleteSchool(@Param('id') id: string) {
    try {
      await this.schoolService.deleteSchool(id);
      return { message: 'School deleted successfully' };
    } catch (error) {
      throw new HttpException(
        'Failed to delete school: ' + error.message,
        error.status || HttpStatus.BAD_REQUEST,
      );
    }
  }
}
