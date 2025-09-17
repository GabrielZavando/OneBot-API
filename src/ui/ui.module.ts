import { Module } from '@nestjs/common';
import { UiService } from './ui.service';
import { UiController } from './ui.controller';
import { WidgetScriptService } from './services/widget-script.service';
import { WidgetAssetsService } from './services/widget-assets.service';
import { FirebaseModule } from '../firebase/firebase.module';
import { AuthModule } from '../auth/auth.module';

/**
 * Módulo de UI y gestión de widgets
 * Maneja configuración, preview y delivery de widgets
 */
@Module({
  imports: [FirebaseModule, AuthModule],
  providers: [
    UiService,
    WidgetScriptService,
    WidgetAssetsService,
  ],
  controllers: [UiController],
  exports: [
    UiService,
    WidgetScriptService,
    WidgetAssetsService,
  ],
})
export class UiModule {}