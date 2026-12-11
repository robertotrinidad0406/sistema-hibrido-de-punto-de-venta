import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30_000;

type AttemptState = {
  failedAttempts: number;
  lockedUntil?: number;
};

@Injectable()
export class SignInAttemptsService {
  private readonly attempts = new Map<string, AttemptState>();

  assertCanAttempt(email: string, now = Date.now()): void {
    const state = this.attempts.get(email);
    if (!state?.lockedUntil) {
      return;
    }

    if (state.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((state.lockedUntil - now) / 1000);
      const unit = retryAfterSeconds === 1 ? 'second' : 'seconds';
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: `Too many failed sign-in attempts. Try again in ${retryAfterSeconds} ${unit}.`,
          error: 'Too Many Requests',
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    this.attempts.delete(email);
  }

  recordFailure(email: string, now = Date.now()): void {
    const state = this.attempts.get(email) ?? { failedAttempts: 0 };
    state.failedAttempts += 1;

    if (state.failedAttempts === MAX_FAILED_ATTEMPTS) {
      state.failedAttempts = 0;
      state.lockedUntil = now + LOCK_DURATION_MS;
    }

    this.attempts.set(email, state);
  }

  recordSuccess(email: string): void {
    this.attempts.delete(email);
  }
}
