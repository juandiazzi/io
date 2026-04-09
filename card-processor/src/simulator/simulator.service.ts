import { Injectable } from '@nestjs/common';

const SUCCESS_RATE = 0.7; // 70% success probability

@Injectable()
export class SimulatorService {
  /**
   * Simulates an external card-issuing service call.
   * - Adds realistic latency (200–500 ms)
   * - Fails randomly based on SUCCESS_RATE
   * - Always fails when forceError = true (useful for DLQ testing)
   */
  async simulateExternalLoad(forceError: boolean): Promise<void> {
    const latency = 200 + Math.floor(Math.random() * 301);
    await new Promise<void>((resolve) => setTimeout(resolve, latency));

    if (forceError || Math.random() > SUCCESS_RATE) {
      throw new Error('External card-issuing service failed');
    }
  }
}
