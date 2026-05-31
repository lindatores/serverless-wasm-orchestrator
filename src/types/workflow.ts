export type StepType = "function" | "wasm" | "parallel" | "conditional";

export interface WorkflowStep {
    id: string;
    type: StepType;
    name: string;
    description?: string;
    dependsOn?: string[]; // Step IDs this step depends on
    config?: any; // Configuration specific to the step type (e.g., function name, Wasm module id, conditions)
    onComplete?: string; // Next step ID or a completion handler
    onError?: string; // Error handling step ID
}

export interface WorkflowDefinition {
    id: string;
    name: string;
    description?: string;
    version: string;
    initialState: any; // Initial context data
    steps: WorkflowStep[];
    wasmModules?: { [moduleId: string]: { path: string; exportName: string } }; // Wasm modules available to this workflow
}

export interface WorkflowInstance {
    id: string;
    workflowId: string;
    status: "RUNNING" | "PAUSED" | "COMPLETED" | "FAILED";
    currentStepId?: string;
    context: WorkflowContext;
    history: WorkflowStepExecution[]; // For auditing
    startTime: Date;
    endTime?: Date;
}

export interface WorkflowContext {
    [key: string]: any; // Dynamic context for workflow execution
}

export interface WorkflowStepExecution {
    stepId: string;
    status: "SUCCESS" | "FAILED";
    output?: any;
    error?: any;
    timestamp: Date;
}
