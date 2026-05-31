export const config = {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
    logLevel: process.env.LOG_LEVEL || 'info', // 'debug', 'info', 'warn', 'error'
    // Add other configurations like database connection strings, external service endpoints
};
