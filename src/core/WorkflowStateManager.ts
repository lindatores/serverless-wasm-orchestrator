import { WorkflowInstance } from '../types/workflow';
import { Logger } from '../utils/logger';

/**
 * Manages the persistence and retrieval of workflow instances.
 * In a real application, this would interact with a database (e.g., DynamoDB, PostgreSQL).
 * For this example, an in-memory store is used.
 */
export class WorkflowStateManager {
    private instances: Map<string, WorkflowInstance> = new Map();
    private logger = new Logger('WorkflowStateManager');

    /**
     * Saves or updates a workflow instance.
     * @param instance The workflow instance to save.
     */
    public async saveInstance(instance: WorkflowInstance): Promise<void> {
        this.instances.set(instance.id, instance);
        this.logger.debug(`Workflow instance '${instance.id}' saved. Current status: ${instance.status}`);
        // In a real application, database write operations would occur here.
    }

    /**
     * Retrieves a workflow instance by its ID.
     * @param id The ID of the workflow instance.
     * @returns The workflow instance, or undefined if not found.
     */
    public async getInstance(id: string): Promise<WorkflowInstance | undefined> {
        const instance = this.instances.get(id);
        if (instance) {
            this.logger.debug(`Workflow instance '${id}' retrieved.`);
        }
        return instance;
    }

    /**
     * Retrieves all workflow instances.
     * @returns An array of all workflow instances.
     */
    public async getAllInstances(): Promise<WorkflowInstance[]> {
        this.logger.debug('Retrieving all workflow instances.');
        return Array.from(this.instances.values());
    }

    /**
     * Clears all stored instances (for testing/cleanup).
     */
    public async clearAllInstances(): Promise<void> {
        this.instances.clear();
        this.logger.info('All workflow instances cleared from state manager.');
    }
}
