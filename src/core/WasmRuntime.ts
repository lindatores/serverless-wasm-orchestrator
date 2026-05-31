import { readFile } from 'fs/promises';
import { WasmModuleConfig } from '../types/wasm';
import { Logger } from '../utils/logger';

export class WasmRuntime {
    private logger = new Logger('WasmRuntime');
    private loadedModules: Map<string, WebAssembly.Module> = new Map();
    // private instanceCache: Map<string, WebAssembly.Instance> = new Map(); // Not used for this implementation due to state isolation needs

    constructor() {
        // Note: In a real serverless environment, Wasm execution might be delegated
        // to a separate container or runtime. For this project, we'll use Node.js's
        // built-in WebAssembly support.
    }

    /**
     * Loads a WebAssembly module from a given file path.
     * Caches the compiled module for reusability.
     * @param moduleId Unique identifier for the module.
     * @param filePath Path to the .wasm file.
     */
    public async loadModule(moduleId: string, filePath: string): Promise<WebAssembly.Module> {
        if (this.loadedModules.has(moduleId)) {
            this.logger.debug(`Module '${moduleId}' already loaded.`);
            return this.loadedModules.get(moduleId)!;
        }

        try {
            const wasmBytes = await readFile(filePath);
            const module = await WebAssembly.compile(wasmBytes);
            this.loadedModules.set(moduleId, module);
            this.logger.info(`Module '${moduleId}' loaded successfully from ${filePath}.`);
            return module;
        } catch (error) {
            this.logger.error(`Failed to load Wasm module '${moduleId}' from ${filePath}: ${error}`);
            throw new Error(`Wasm module load error: ${error}`);
        }
    }

    /**
     * Executes a specific function within a WebAssembly module.
     * Handles string conversion for input/output using Wasm memory if the Wasm module exports
     * 'allocate', 'deallocate', and 'get_output_len' alongside the main function.
     * @param moduleId Identifier for the Wasm module.
     * @param exportName The name of the exported function to call.
     * @param input Data to pass to the Wasm function (will be JSON stringified).
     * @param imports Host functions/globals for the Wasm module (optional).
     * @returns The result from the Wasm function (JSON parsed).
     */
    public async executeFunction(
        moduleId: string,
        exportName: string,
        input: any,
        imports: WebAssembly.Imports = {}
    ): Promise<any> {
        const module = this.loadedModules.get(moduleId);
        if (!module) {
            throw new Error(`Wasm module '${moduleId}' not loaded.`);
        }

        // Always create a new instance to ensure state isolation between executions.
        const instance = await WebAssembly.instantiate(module, imports);
        const exports = instance.exports;

        // Ensure required memory management functions are exported by Wasm module
        const memory = exports.memory as WebAssembly.Memory;
        const allocate = exports.allocate as Function;
        const deallocate = exports.deallocate as Function;
        const processJson = exports[exportName] as Function; // The actual hook function
        const getOutputLen = exports.get_output_len as Function; // Function to get output length

        if (!memory || !allocate || !deallocate || typeof processJson !== 'function' || typeof getOutputLen !== 'function') {
            this.logger.error(`Wasm module '${moduleId}' missing required exports (memory, allocate, deallocate, ${exportName}, get_output_len) for JSON processing.`);
            throw new Error("Wasm module not correctly configured for JSON processing via memory.");
        }

        this.logger.debug(`Executing Wasm function '${exportName}' in module '${moduleId}' with input: ${JSON.stringify(input)}`);

        const encoder = new TextEncoder();
        const decoder = new TextDecoder();

        const inputString = JSON.stringify(input);
        const inputBytes = encoder.encode(inputString);

        // Allocate memory in Wasm for the input string
        const inputPtr = allocate(inputBytes.length);
        const view = new Uint8Array(memory.buffer);
        view.set(inputBytes, inputPtr);

        // Execute the Wasm function, passing input pointer and length
        const outputPtr = processJson(inputPtr, inputBytes.length);

        // Get the length of the output string from Wasm
        const outputLen = getOutputLen(outputPtr);

        let outputString = '';
        if (outputPtr !== 0 && outputLen > 0) {
            const outputBytes = view.subarray(outputPtr, outputPtr + outputLen);
            outputString = decoder.decode(outputBytes);
        } else {
            this.logger.warn(`Wasm function '${exportName}' in module '${moduleId}' returned empty/null output.`);
        }
        
        // Deallocate Wasm memory used for input and output
        deallocate(inputPtr, inputBytes.length);
        if (outputPtr !== 0) {
            deallocate(outputPtr, outputLen);
        }

        this.logger.debug(`Wasm output: ptr=${outputPtr}, len=${outputLen}, content='${outputString}'`);

        try {
            return JSON.parse(outputString);
        } catch (parseError) {
            this.logger.error(`Failed to parse Wasm output as JSON: ${parseError}. Output: '${outputString}'`);
            return outputString; // Return raw string if JSON parsing fails
        }
    }
}
