import { Request, Response } from 'express';
import { Orchestrator } from '../../core/Orchestrator';
import { Logger } from '../../utils/logger';
import { WorkflowDefinition } from '../../types/workflow';
import { WasmModuleConfig } from '../../types/wasm';
import { WorkflowStateManager } from '../../core/WorkflowStateManager';

export class WorkflowController {
    private orchestrator: Orchestrator;
    private stateManager: WorkflowStateManager; // Access state manager for instance details
    private logger = new Logger('WorkflowController');

    constructor(orchestrator: Orchestrator, stateManager: WorkflowStateManager) {
        this.orchestrator = orchestrator;
        this.stateManager = stateManager;
    }

    public async registerWorkflow(req: Request, res: Response): Promise<void> {
        try {
            const workflow: WorkflowDefinition = req.body;
            this.orchestrator.registerWorkflow(workflow);
            res.status(201).json({ message: `Workflow '${workflow.id}' registered successfully.` });
        } catch (error: any) {
            this.logger.error(`Error registering workflow: ${error.message}`);
            res.status(500).json({ message: 'Failed to register workflow', error: error.message });
        }
    }

    public async registerWasmModule(req: Request, res: Response): Promise<void> {
        try {
            const wasmConfig: WasmModuleConfig = req.body;
            this.orchestrator.registerWasmModule(wasmConfig);
            res.status(201).json({ message: `Wasm module '${wasmConfig.id}' registered successfully.` });
        } catch (error: any) {
            this.logger.error(`Error registering Wasm module: ${error.message}`);
            res.status(500).json({ message: 'Failed to register Wasm module', error: error.message });
        }
    }

    public async startWorkflow(req: Request, res: Response): Promise<void> {
        try {
            const { workflowId } = req.params;
            const initialContext = req.body || {}; // Optional initial context
            const instance = await this.orchestrator.startWorkflow(workflowId, initialContext);
            res.status(202).json({
                message: `Workflow '${workflowId}' instance '${instance.id}' started.`,
                instanceId: instance.id,
                status: instance.status
            });
        } catch (error: any) {
            this.logger.error(`Error starting workflow: ${error.message}`);
            res.status(500).json({ message: 'Failed to start workflow', error: error.message });
        }
    }

    public async getWorkflowInstance(req: Request, res: Response): Promise<void> {
        try {
            const { instanceId } = req.params;
            const instance = await this.stateManager.getInstance(instanceId);
            if (instance) {
                res.status(200).json(instance);
            } else {
                res.status(404).json({ message: `Workflow instance '${instanceId}' not found.` });
            }
        } catch (error: any) {
            this.logger.error(`Error getting workflow instance: ${error.message}`);
            res.status(500).json({ message: 'Failed to retrieve workflow instance', error: error.message });
        }
    }

    public async getAllWorkflowInstances(req: Request, res: Response): Promise<void> {
        try {
            const instances = await this.stateManager.getAllInstances();
            res.status(200).json(instances);
        } catch (error: any) {
            this.logger.error(`Error getting all workflow instances: ${error.message}`);
            res.status(500).json({ message: 'Failed to retrieve all workflow instances', error: error.message });
        }
    }

    public async getAllWorkflows(req: Request, res: Response): Promise<void> {
        try {
            // In a real scenario, the orchestrator would have a method to list registered workflows.
            // For simplicity, let's get them from an internal map (needs to be exposed or passed).
            // Or, modify Orchestrator to have a `getRegisteredWorkflows` method.
            // For now, let's just return a placeholder.
            res.status(501).json({ message: "Not yet implemented: List all registered workflows." });
        } catch (error: any) {
            this.logger.error(`Error getting all workflows: ${error.message}`);
            res.status(500).json({ message: 'Failed to retrieve all workflows', error: error.message });
        }
    }

    public async getWorkflow(req: Request, res: Response): Promise<void> {
        try {
            const { workflowId } = req.params;
            // Similar to getAllWorkflows, need a method in Orchestrator to retrieve a specific definition.
            res.status(501).json({ message: `Not yet implemented: Get workflow definition for '${workflowId}'.` });
        } catch (error: any) {
            this.logger.error(`Error getting workflow '${workflowId}': ${error.message}`);
            res.status(500).json({ message: 'Failed to retrieve workflow definition', error: error.message });
        }
    }
}
