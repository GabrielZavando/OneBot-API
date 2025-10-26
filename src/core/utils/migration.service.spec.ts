import { Test, TestingModule } from '@nestjs/testing';
import { FirebaseService } from '../../firebase/firebase.service';
import { LoggerService } from './logger.service';
import { MigrationService } from './migration.service';

describe('MigrationService', () => {
  let service: MigrationService;
  let firebaseService: FirebaseService;
  let loggerService: LoggerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MigrationService,
        {
          provide: FirebaseService,
          useValue: {
            collection: jest.fn(),
            createBatch: jest.fn(),
            firestore: {
              batch: jest.fn(),
            },
          },
        },
        {
          provide: LoggerService,
          useValue: {
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<MigrationService>(MigrationService);
    firebaseService = module.get<FirebaseService>(FirebaseService);
    loggerService = module.get<LoggerService>(LoggerService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('runMigrations', () => {
    it('should call migrateUsers and migrateProfiles', async () => {
      const migrateUsersSpy = jest.spyOn(service as any, 'migrateUsers').mockResolvedValue(undefined);
      const migrateProfilesSpy = jest.spyOn(service as any, 'migrateProfiles').mockResolvedValue(undefined);

      await service.runMigrations();

      expect(migrateUsersSpy).toHaveBeenCalled();
      expect(migrateProfilesSpy).toHaveBeenCalled();
      expect(loggerService.log).toHaveBeenCalledWith('Starting database migrations', 'MigrationService');
      expect(loggerService.log).toHaveBeenCalledWith('All migrations completed successfully', 'MigrationService');
    });

    it('should handle errors during migration', async () => {
      const error = new Error('Migration failed');
      jest.spyOn(service as any, 'migrateUsers').mockRejectedValue(error);

      await expect(service.runMigrations()).rejects.toThrow(error);
      expect(loggerService.error).toHaveBeenCalledWith('Migration failed', error.stack, 'MigrationService');
    });
  });
});