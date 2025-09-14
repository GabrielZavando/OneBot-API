import { Body, Controller, Post, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { FirebaseAuthGuard } from './guards/firebase-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(FirebaseAuthGuard) // Solo requiere un token válido
    async register(@Req() req: any, @Body() body: { email?: string; displayName?: string }) {
      // El flujo esperado: el cliente crea el usuario con Firebase JS SDK y nos envía
      // el idToken en la cabecera Authorization: `Bearer <idToken>`.
      // Aquí tomamos ese token y sincronizamos/creamos el documento en Firestore.
      const authHeader = req.headers?.authorization || '';
      const [, token] = authHeader.split(' ');

      // Si no hay token, FirebaseAuthGuard ya habría lanzado, pero comprobamos por seguridad
      if (!token) {
        return { error: 'Missing token' };
      }

      // El displayName del frontend se mapea directamente al displayName del backend
      return this.authService.verifyAndSyncUser(token, body.displayName);
    }

  @Post('verify')
  async verifyToken(@Body() body: { token: string; displayName?: string }) {
    // El displayName del frontend se mapea directamente al displayName del backend
    return this.authService.verifyAndSyncUser(body.token, body.displayName);
  }

  @Post('login')
  @UseGuards(FirebaseAuthGuard)
  async login(@Req() req: any, @Body() body: { displayName?: string }) {
    const authHeader = req.headers?.authorization || '';
    const [, token] = authHeader.split(' ');
    if (!token) return { error: 'Missing token' };
    return this.authService.loginWithToken(token, body.displayName);
  }
}
