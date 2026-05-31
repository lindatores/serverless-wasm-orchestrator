import { config } from '../config';

export class Logger {
    private prefix: string;
    private logLevelOrder: { [key: string]: number } = {
        'debug': 0,
        'info': 1,
        'warn': 2,
        'error': 3,
    };
    private currentLogLevel: number;

    constructor(prefix: string = 'App') {
        this.prefix = prefix;
        this.currentLogLevel = this.logLevelOrder[config.logLevel.toLowerCase()] || 1; // Default to 'info'
    }

    private log(level: string, message: string, ...args: any[]): void {
        if (this.logLevelOrder[level] >= this.currentLogLevel) {
            const timestamp = new Date().toISOString();
            console.log(`[${timestamp}] [${level.toUpperCase()}] [${this.prefix}] ${message}`, ...args);
        }
    }

    public debug(message: string, ...args: any[]): void {
        this.log('debug', message, ...args);
    }

    public info(message: string, ...args: any[]): void {
        this.log('info', message, ...args);
    }

    public warn(message: string, ...args: any[]): void {
        this.log('warn', message, ...args);
    }

    public error(message: string, ...args: any[]): void {
        this.log('error', message, ...args);
    }
}
