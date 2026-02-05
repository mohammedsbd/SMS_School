import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { Role } from './types/role.enum';
import { LocalAuthGuard } from './guards/local-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  async login(@Request() req) {
    return this.authService.login(req.user);
  }

  @Post('register')
  async register(
    @Body() body: { email: string; password: string; name: string; role: Role },
  ) {
    try {
      const user = await this.authService.register(
        body.email,
        body.password,
        body.name,
        body.role,
      );
      return { id: user.id, email: user.email, name: user.name, role: user.role };
    } catch (error) {
      throw new HttpException(
        'Registration failed: ' + error.message,
        HttpStatus.BAD_REQUEST,
      );
    }
  }
}
