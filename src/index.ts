import express from 'express';
import { Logger } from './utils/logger';
import { Orchestrator } from './core/Orchestrator';
import { WorkflowStateManager } from './core/WorkflowStateManager';
import { WasmRuntime } from './core/WasmRuntime';
import { setupRoutes } from './api/routes';
import { WorkflowController } from './api/controllers/WorkflowController';
import { config } from './config';
import { WorkflowDefinition } from './types/workflow';
import { WasmModuleConfig } from './types/wasm';
import * as fs from 'fs';
import * as path from 'path';

const logger = new Logger('Main');
const app = express();
const PORT = config.port;

// Initialize core components
const stateManager = new WorkflowStateManager();
const wasmRuntime = new WasmRuntime();
const orchestrator = new Orchestrator(stateManager, wasmRuntime);

// Setup API controllers and routes
const workflowController = new WorkflowController(orchestrator, stateManager);
app.use(express.json()); // Middleware to parse JSON request bodies
app.use('/api', setupRoutes(workflowController));

// Optional: Load example workflows and Wasm modules on startup
async function loadExamples() {
    try {
        // Load sample workflow
        const sampleWorkflowPath = path.join(__dirname, '../examples/sample-workflow.json');
        if (fs.existsSync(sampleWorkflowPath)) {
            const workflowDef: WorkflowDefinition = JSON.parse(fs.readFileSync(sampleWorkflowPath, 'utf-8'));
            orchestrator.registerWorkflow(workflowDef);
            logger.info(`Loaded sample workflow: ${workflowDef.id}`);
        }

        // Load sample Wasm module
        const sampleWasmModulePath = path.join(__dirname, '../examples/sample-wasm-module.wasm'); // Pre-compiled .wasm
        const wasmConfig: WasmModuleConfig = {
            id: 'data-transformer',
            filePath: sampleWasmModulePath,
            exportName: 'process_json_data' // Assuming this export exists in the .wasm
        };
        if (fs.existsSync(sampleWasmModulePath)) {
            orchestrator.registerWasmModule(wasmConfig);
            logger.info(`Loaded sample Wasm module: ${wasmConfig.id}`);
        } else {
            logger.warn(`Sample Wasm module not found at ${sampleWasmModulePath}. Please compile 'examples/sample-wasm-module.wat' or provide a .wasm file.`);
        }

    } catch (error: any) {
        logger.error(`Error loading examples: ${error.message}`);
    }
}

// Start the server
const server = app.listen(PORT, async () => {
    logger.info(`Serverless Function Orchestrator running on port ${PORT}`);
    logger.info(`API Documentation: /api (routes)`);
    
    await loadExamples(); // Load examples after server starts
});

// Handle process termination gracefully
process.on('SIGTERM', () => {
    logger.info('SIGTERM signal received: closing HTTP server');
    server.close(() => { // Use the stored server instance
        logger.info('HTTP server closed');
        process.exit(0);
    });
});
