/**
 * Logger Service
 * 
 * Provides environment-aware logging functionality.
 * Automatically filters logs based on environment configuration.
 */
import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3
}

@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private readonly logLevel: LogLevel;
  private readonly isConsoleLoggingEnabled: boolean;
  private readonly isPerformanceLoggingEnabled: boolean;

  constructor() {
    this.logLevel = this.getLogLevel(environment.logging?.level || 'error');
    this.isConsoleLoggingEnabled = environment.logging?.enableConsoleLogging ?? false;
    this.isPerformanceLoggingEnabled = environment.logging?.enablePerformanceLogging ?? false;
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(`🔧 ${message}`, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(`ℹ️ ${message}`, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(`⚠️ ${message}`, ...args);
    }
  }

  error(message: string, error?: Error | any, ...args: any[]): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      if (error) {
        console.error(`❌ ${message}`, error, ...args);
      } else {
        console.error(`❌ ${message}`, ...args);
      }
    }
  }

  performance(operation: string, startTime: number, endTime?: number): void {
    if (this.isPerformanceLoggingEnabled) {
      const duration = (endTime || performance.now()) - startTime;
      console.debug(`📊 ${operation} took ${duration.toFixed(2)}ms`);
    }
  }

  success(message: string, ...args: any[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.log(`✅ ${message}`, ...args);
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return this.isConsoleLoggingEnabled && level >= this.logLevel;
  }

  private getLogLevel(level: string): LogLevel {
    switch (level.toLowerCase()) {
      case 'debug':
        return LogLevel.DEBUG;
      case 'info':
        return LogLevel.INFO;
      case 'warn':
        return LogLevel.WARN;
      case 'error':
      default:
        return LogLevel.ERROR;
    }
  }
}