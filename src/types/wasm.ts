export type WasmHookType = "pre-execution" | "post-execution" | "data-transform";

export interface WasmModuleConfig {
    id: string;
    filePath: string; // Path to the .wasm file
    exportName: string; // The function to call within the Wasm module
    imports?: { [moduleName: string]: { [funcName: string]: Function } }; // Host functions for Wasm
}
