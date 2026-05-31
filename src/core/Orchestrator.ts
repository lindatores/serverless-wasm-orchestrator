import { WorkflowDefinition, WorkflowInstance, WorkflowContext, WorkflowStep, WorkflowStepExecution, StepType } from '../types/workflow';
import { WasmModuleConfig } from '../types/wasm';
import { Logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowStateManager } from './WorkflowStateManager';
import { WasmRuntime } from './WasmRuntime';

export class Orchestrator {
    private workflows: Map<string, WorkflowDefinition> = new Map();
    private wasmModules: Map<string, WasmModuleConfig> = new Map();
    private logger = new Logger('Orchestrator');
    private stateManager: WorkflowStateManager;
    private wasmRuntime: WasmRuntime;

    constructor(stateManager: WorkflowStateManager, wasmRuntime: WasmRuntime) {
        this.stateManager = stateManager;
        this.wasmRuntime = wasmRuntime;
    }

    /**
     * Registers a new workflow definition.
     * @param workflow The workflow definition.
     */
    public registerWorkflow(workflow: WorkflowDefinition): void {
        if (this.workflows.has(workflow.id)) {
            this.logger.warn(`Workflow '${workflow.id}' already registered. Overwriting.`);
        }
        this.workflows.set(workflow.id, workflow);
        this.logger.info(`Workflow '${workflow.id}' registered.`);

        // Pre-load Wasm modules defined in the workflow
        if (workflow.wasmModules) {
            for (const moduleId in workflow.wasmModules) {
                const config = workflow.wasmModules[moduleId];
                this.registerWasmModule({ id: moduleId, ...config });
            }
        }
    }

    /**
     * Registers a WebAssembly module.
     * @param config The Wasm module configuration.
     */
    public registerWasmModule(config: WasmModuleConfig): void {
        if (this.wasmModules.has(config.id)) {
            this.logger.warn(`Wasm module '${config.id}' already registered. Overwriting.`);
        }
        this.wasmModules.set(config.id, config);
        this.wasmRuntime.loadModule(config.id, config.filePath)
            .then(() => this.logger.info(`Wasm module '${config.id}' pre-loaded.`))
            .catch(error => this.logger.error(`Failed to pre-load Wasm module '${config.id}': ${error}`));
    }

    /**
     * Starts a new instance of a registered workflow.
     * @param workflowId The ID of the workflow to start.
     * @param initialContext Initial data for the workflow context.
     * @returns The newly created workflow instance.
     */
    public async startWorkflow(workflowId: string, initialContext: WorkflowContext = {}): Promise<WorkflowInstance> {
        const workflow = this.workflows.get(workflowId);
        if (!workflow) {
            throw new Error(`Workflow '${workflowId}' not found.`);
        }

        const instanceId = uuidv4();
        const initialState: WorkflowInstance = {
            id: instanceId,
            workflowId: workflowId,
            status: "RUNNING",
            context: { ...workflow.initialState, ...initialContext },
            history: [],
            startTime: new Date(),
        };

        await this.stateManager.saveInstance(initialState);
        this.logger.info(`Workflow instance '${instanceId}' started for workflow '${workflowId}'.`);

        // Start execution from the first step (or steps without dependencies)
        this.executeNextSteps(initialState.id, workflow, initialState.context);

        return initialState;
    }

    /**
     * Continues the execution of a workflow instance.
     * This method is typically called by an internal event loop or a message queue consumer.
     * @param instanceId The ID of the workflow instance.
     * @param workflow The workflow definition.
     * @param currentContext The current context of the workflow instance.
     */
    private async executeNextSteps(instanceId: string, workflow: WorkflowDefinition, currentContext: WorkflowContext): Promise<void> {
        const instance = await this.stateManager.getInstance(instanceId);
        if (!instance || instance.status !== "RUNNING") {
            this.logger.warn(`Workflow instance '${instanceId}' is not running or not found. Skipping execution.`);
            return;
        }

        const runnableSteps = workflow.steps.filter(step =>
            !instance.history.some(exec => exec.stepId === step.id) && // Not yet executed
            (step.dependsOn === undefined || step.dependsOn.every(depId =>
                instance.history.some(exec => exec.stepId === depId && exec.status === "SUCCESS")
            )) // All dependencies met
        );

        if (runnableSteps.length === 0) {
            // Check if all steps are completed
            if (instance.history.length === workflow.steps.length) {
                instance.status = "COMPLETED";
                instance.endTime = new Date();
                this.logger.info(`Workflow instance '${instanceId}' completed.`);
            } else {
                // This state could mean waiting for external events or a deadlock (error)
                this.logger.warn(`Workflow instance '${instanceId}' has no runnable steps, but not all steps completed.`);
                // Potentially, mark as PAUSED or FAILED after a timeout
            }
            await this.stateManager.saveInstance(instance);
            return;
        }

        // Execute steps in parallel if multiple are runnable
        await Promise.all(runnableSteps.map(step => this.executeStep(instance, workflow, step)));
        
        // After parallel execution, check if there are new runnable steps
        // This might lead to re-triggering this function from the step completion
        // For now, let's re-evaluate after all parallel steps are processed.
        await this.executeNextSteps(instanceId, workflow, currentContext);
    }

    /**
     * Executes a single step within a workflow instance.
     * @param instance The workflow instance.
     * @param workflow The workflow definition.
     * @param step The step to execute.
     */
    private async executeStep(instance: WorkflowInstance, workflow: WorkflowDefinition, step: WorkflowStep): Promise<void> {
        this.logger.debug(`Executing step '${step.id}' for instance '${instance.id}'.`);
        let stepOutput: any;
        let stepStatus: WorkflowStepExecution["status"] = "SUCCESS";
        let stepError: any;

        try {
            switch (step.type) {
                case "function":
                    // In a real serverless setup, this would invoke an actual serverless function (e.g., AWS Lambda, Azure Function).
                    // For this example, we'll simulate a simple function call.
                    this.logger.info(`Simulating function execution for step '${step.name}'.`);
                    stepOutput = await this.simulateServerlessFunction(step.config?.functionName, instance.context);
                    break;
                case "wasm":
                    if (!step.config || !step.config.moduleId || !step.config.exportName) {
                        throw new Error(`Wasm step '${step.id}' is missing moduleId or exportName in config.`);
                    }
                    const wasmModuleConfig = this.wasmModules.get(step.config.moduleId);
                    if (!wasmModuleConfig) {
                        throw new Error(`Wasm module '${step.config.moduleId}' not registered for step '${step.id}'.`);
                    }
                    this.logger.info(`Executing Wasm hook '${step.config.exportName}' from module '${wasmModuleConfig.id}' for step '${step.id}'.`);
                    stepOutput = await this.wasmRuntime.executeFunction(
                        wasmModuleConfig.id,
                        wasmModuleConfig.exportName,
                        instance.context // Pass current context to Wasm hook
                        // Additional imports for WASI or host functions could be passed here
                    );
                    // The Wasm hook might return a transformed context or specific data
                    instance.context = { ...instance.context, ...stepOutput }; // Merge Wasm output into context
                    break;
                case "parallel":
                    // A 'parallel' step might trigger multiple sub-steps concurrently
                    // This would need more sophisticated handling for child workflow instances or direct parallel execution tracking.
                    this.logger.warn(`Parallel step type '${step.id}' not fully implemented.`);
                    break;
                case "conditional":
                    // A 'conditional' step would evaluate a condition based on context and branch to different 'onComplete' paths.
                    this.logger.warn(`Conditional step type '${step.id}' not fully implemented.`);
                    break;
                default:
                    throw new Error(`Unknown step type: ${step.type}`);
            }
        } catch (error: any) {
            this.logger.error(`Error executing step '${step.id}' for instance '${instance.id}': ${error.message}`);
            stepStatus = "FAILED";
            stepError = error.message;
            // Handle error flow: move to onError step if defined
            if (step.onError) {
                this.logger.info(`Transitioning to error handling step '${step.onError}'.`);
                // This implies changing currentStepId and re-evaluating next steps.
                // For now, let's just mark the instance as failed.
                instance.status = "FAILED";
            } else {
                instance.status = "FAILED"; // Mark instance as failed if no specific error handler
            }
        } finally {
            const executionRecord: WorkflowStepExecution = {
                stepId: step.id,
                status: stepStatus,
                output: stepOutput,
                error: stepError,
                timestamp: new Date(),
            };
            instance.history.push(executionRecord);

            // Update context if the step explicitly provided a context update in its output,
            // or if it was handled by the Wasm hook directly (as implemented above for Wasm).
            // For 'function' type, assume `stepOutput` should be merged if it's an object.
            if (step.type === "function" && typeof stepOutput === 'object' && stepOutput !== null) {
                instance.context = { ...instance.context, ...stepOutput };
            }

            await this.stateManager.saveInstance(instance);
            this.logger.debug(`Step '${step.id}' for instance '${instance.id}' completed with status: ${stepStatus}.`);

            // If step completed successfully and has an `onComplete` configured,
            // that logic could also influence the next step directly.
            // For simplicity, `executeNextSteps` re-evaluates all dependencies.
            // If `step.onComplete` implies a direct transition, this logic would go here.
            // For now, `executeNextSteps` handles general flow.
        }
    }

    /**
     * Simulates a call to a serverless function.
     * In a real scenario, this would use an AWS SDK, Azure SDK, etc.
     * @param functionName The name of the serverless function.
     * @param payload The payload to send to the function.
     * @returns The result from the simulated function.
     */
    private async simulateServerlessFunction(functionName: string | undefined, payload: WorkflowContext): Promise<any> {
        this.logger.debug(`Simulating invocation of serverless function: ${functionName}`);
        // Simulate async operation
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Example of a simple function logic
        if (functionName === "processData") {
            return { processed: true, data: { ...payload, timestamp: new Date().toISOString() } };
        } else if (functionName === "validateInput") {
            if (payload.value > 100) {
                throw new Error("Validation failed: value too high.");
            }
            return { isValid: true };
        }
        return { success: true, message: `Function '${functionName}' executed with data: ${JSON.stringify(payload)}` };
    }
}
