import { Test, TestingModule } from '@nestjs/testing';
import { SimulatorService } from '../src/simulator/simulator.service';

describe('SimulatorService', () => {
  let service: SimulatorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SimulatorService],
    }).compile();

    service = module.get<SimulatorService>(SimulatorService);
  });

  describe('simulateExternalLoad', () => {
    // Test 1: Adds latency
    it('should add latency before resolving or rejecting', async () => {
      const startTime = Date.now();
      
      try {
        await service.simulateExternalLoad(false);
      } catch (e) {
        // Ignore failures
      }
      
      const duration = Date.now() - startTime;
      expect(duration).toBeGreaterThanOrEqual(200);
    }, 5000);

    // Test 2: Always fails when forceError is true
    it('should always throw error when forceError is true', async () => {
      for (let i = 0; i < 3; i++) {
        try {
          await service.simulateExternalLoad(true);
          expect(true).toBe(false); // Should never reach here
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
          expect(error.message).toBe('External card-issuing service failed');
        }
      }
    });

    // Test 3: Can succeed when forceError is false
    it('should have probability of success when forceError is false', async () => {
      let successCount = 0;
      const attempts = 5;

      for (let i = 0; i < attempts; i++) {
        try {
          await service.simulateExternalLoad(false);
          successCount++;
        } catch (e) {
          // Failure is expected probabilistically
        }
      }

      // With 70% success rate, we expect at least 1 success out of 5
      expect(successCount).toBeGreaterThan(0);
      expect(successCount).toBeLessThanOrEqual(attempts);
    }, 15000);

    // Test 4: Throws Error with correct message
    it('should throw specific error message on failure', async () => {
      // Keep trying until we get a failure
      for (let i = 0; i < 100; i++) {
        try {
          await service.simulateExternalLoad(false);
        } catch (error) {
          expect(error.message).toBe('External card-issuing service failed');
          return;
        }
      }
      // If we get here, we just found a success (still valid)
    });

    // Test 5: Both success and failure paths execute asynchronously
    it('should execute asynchronously', async () => {
      const result1 = service.simulateExternalLoad(true);
      const result2 = service.simulateExternalLoad(false);

      // Both should be promises
      expect(result1).toBeInstanceOf(Promise);
      expect(result2).toBeInstanceOf(Promise);
    });
  });
});
