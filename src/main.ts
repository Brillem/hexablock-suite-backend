import { LoggingCommandServiceDecorator } from './application/aspects/LoggingCommandServiceDecorator.js';
import type { ICommandService } from './application/ports/ICommandService.js';
import type { HealthStatus } from './domain/health/HealthStatus.js';
import { HealthCheckUseCase } from './application/use-cases/HealthCheckUseCase.js';
import { HealthController } from './adapters/controllers/HealthController.js';
import { environment } from './infrastructure/config/env.js';
import { PostgresDatabaseClient } from './infrastructure/database/PostgresDatabaseClient.js';
import { ConsoleLogger } from './infrastructure/drivers/ConsoleLogger.js';
import { HealthCheckDriver } from './infrastructure/drivers/HealthCheckDriver.js';
import { createApp } from './infrastructure/http/app.js';
import { SQLUserRepositoryAdapter } from './adapters/persistence/sql/SQLUserRepositoryAdapter.js';
import { RegisterUserUseCase } from './application/use-cases/RegisterUserUseCase.js';
import { LoginUseCase } from './application/use-cases/LoginUseCase.js';
import { AuthController } from './adapters/controllers/AuthController.js';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from './infrastructure/security/JwtTokenService.js';
import { JwtAuthMiddleware } from './infrastructure/http/middleware/jwt-auth.js';
import { SQLLevelRepositoryAdapter } from './adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { ListLevelsUseCase } from './application/use-cases/ListLevelsUseCase.js';
import { GetLevelUseCase } from './application/use-cases/GetLevelUseCase.js';
import { PutLevelUseCase } from './application/use-cases/PutLevelUseCase.js';
import { FitLevelValidator } from './domain/levels/FitLevelValidator.js';
import { SortLevelValidator } from './domain/levels/SortLevelValidator.js';
import { LevelController } from './adapters/controllers/LevelController.js';
import { AuthorizationCommandServiceDecorator } from './application/aspects/AuthorizationCommandServiceDecorator.js';
import type { ILevelValidator } from './domain/levels/ILevelValidator.js';
import type { FitLevelConfig } from './domain/levels/FitLevelConfig.js';
import type { SortLevelConfig } from './domain/levels/SortLevelConfig.js';
import { SQLProgressRepositoryAdapter } from './adapters/persistence/sql/SQLProgressRepositoryAdapter.js';
import { GetAllProgressUseCase } from './application/use-cases/GetAllProgressUseCase.js';
import { GetGameProgressUseCase } from './application/use-cases/GetGameProgressUseCase.js';
import { SyncProgressUseCase } from './application/use-cases/SyncProgressUseCase.js';
import { ProgressController } from './adapters/controllers/ProgressController.js';
import { LeaderboardController } from './adapters/controllers/LeaderboardController.js';
import { SQLLeaderboardRepositoryAdapter } from './adapters/persistence/sql/SQLLeaderboardRepositoryAdapter.js';
import { GetLeaderboardUseCase } from './application/use-cases/GetLeaderboardUseCase.js';
import { HighScoreRankingPolicy } from './domain/leaderboard/HighScoreRankingPolicy.js';
import { StarsRankingPolicy } from './domain/leaderboard/StarsRankingPolicy.js';
import { FewestMovesRankingPolicy } from './domain/leaderboard/FewestMovesRankingPolicy.js';

async function startServer(): Promise<void> {
  const databaseClient = new PostgresDatabaseClient(environment.DATABASE_URL);
  await databaseClient.connect();

  const logger = new ConsoleLogger();
  const healthCheckUseCase = new HealthCheckUseCase(new HealthCheckDriver(databaseClient));
  const healthCheckService: ICommandService<void, HealthStatus> =
    new LoggingCommandServiceDecorator(healthCheckUseCase, logger, 'HealthCheck');
  const userRepository = new SQLUserRepositoryAdapter(databaseClient);
  const passwordHasher = new BcryptPasswordHasher(environment.BCRYPT_SALT_ROUNDS);
  const tokenService = new JwtTokenService(environment.JWT_SECRET);
  const registerService = new LoggingCommandServiceDecorator(
    new RegisterUserUseCase(userRepository, passwordHasher, tokenService),
    logger,
    'RegisterUser',
  );
  const loginService = new LoggingCommandServiceDecorator(
    new LoginUseCase(userRepository, passwordHasher, tokenService),
    logger,
    'Login',
  );
  const levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
  const listLevelsService = new LoggingCommandServiceDecorator(
    new ListLevelsUseCase(levelRepository),
    logger,
    'ListLevels',
  );
  const getLevelService = new LoggingCommandServiceDecorator(
    new GetLevelUseCase(levelRepository),
    logger,
    'GetLevel',
  );
  const levelValidators: ILevelValidator<unknown>[] = [
    new FitLevelValidator(),
    new SortLevelValidator(),
  ];
  const putLevelService = new LoggingCommandServiceDecorator(
    new AuthorizationCommandServiceDecorator(
      new PutLevelUseCase<FitLevelConfig | SortLevelConfig>(levelRepository, levelValidators),
      ['admin'],
    ),
    logger,
    'PutLevel',
  );
  const progressRepository = new SQLProgressRepositoryAdapter(databaseClient);
  const leaderboardRepository = new SQLLeaderboardRepositoryAdapter(databaseClient);
  const getLeaderboardService = new LoggingCommandServiceDecorator(
    new AuthorizationCommandServiceDecorator(
      new GetLeaderboardUseCase(leaderboardRepository, levelRepository, [
        new HighScoreRankingPolicy(),
        new StarsRankingPolicy(),
        new FewestMovesRankingPolicy(),
      ]),
      ['player', 'admin'],
    ),
    logger,
    'GetLeaderboard',
  );
  const getAllProgressService = new LoggingCommandServiceDecorator(
    new AuthorizationCommandServiceDecorator(
      new GetAllProgressUseCase(progressRepository),
      ['player', 'admin'],
    ),
    logger,
    'GetAllProgress',
  );
  const getGameProgressService = new LoggingCommandServiceDecorator(
    new AuthorizationCommandServiceDecorator(
      new GetGameProgressUseCase(progressRepository),
      ['player', 'admin'],
    ),
    logger,
    'GetGameProgress',
  );
  const syncProgressService = new LoggingCommandServiceDecorator(
    new AuthorizationCommandServiceDecorator(
      new SyncProgressUseCase(progressRepository, levelRepository),
      ['player', 'admin'],
    ),
    logger,
    'SyncProgress',
  );
  const app = createApp(
    new HealthController(healthCheckService),
    logger,
    new AuthController(registerService, loginService),
    new LevelController(listLevelsService, getLevelService, putLevelService),
    new JwtAuthMiddleware(tokenService),
    new ProgressController(
      getAllProgressService,
      getGameProgressService,
      syncProgressService,
    ),
    new LeaderboardController(getLeaderboardService),
    environment.CORS_ORIGIN,
  );
  const server = app.listen(environment.PORT, '0.0.0.0', () => {
    console.info(`HexaBlock Suite API listening on port ${environment.PORT}.`);
  });

  let isShuttingDown = false;
  const shutdown = (signal: NodeJS.Signals): void => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.info(`Received ${signal}; shutting down HTTP server and database pool.`);
    server.close((error) => {
      if (error) {
        console.error('Failed to close the HTTP server cleanly.', error);
        process.exitCode = 1;
      }

      void databaseClient
        .disconnect()
        .then(() => {
          if (!error) {
            console.info('Database pool closed.');
          }
        })
        .catch((disconnectError: unknown) => {
          console.error('Failed to close the database pool cleanly.', disconnectError);
          process.exitCode = 1;
        });
    });
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

void startServer().catch((error: unknown) => {
  console.error('Failed to start the API server.', error);
  process.exitCode = 1;
});
