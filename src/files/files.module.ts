import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { DocumentProcessor } from './services/document-processor.service';
import { FirebaseModule } from '../firebase/firebase.module';
import { VectorstoreModule } from '../vectorstore/vectorstore.module';

@Module({
  imports: [FirebaseModule, VectorstoreModule],
  controllers: [FilesController],
  providers: [FilesService, DocumentProcessor],
  exports: [FilesService],
})
export class FilesModule {}
