import { Body, Controller, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('verify')
  async verifyToken(@Req() req: any, @Body() body: { token?: string; displayName?: string }) {
    // Permite token en body o en Authorization header
    const authHeader = req.headers?.authorization || '';
    const [, headerToken] = authHeader.split(' ');
    const token = body.token || headerToken;
    if (!token) return { error: 'Missing token' };
    return this.authService.verifyAndSyncUser(token, body.displayName);
  }
}
