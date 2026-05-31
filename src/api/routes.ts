import { Router } from 'express';
import { WorkflowController } from './controllers/WorkflowController';
import Ajv from 'ajv';
import workflowSchema from './schemas/workflow-definition.json';

export function setupRoutes(controller: WorkflowController): Router {
    const router = Router();
    const ajv = new Ajv();
    const validateWorkflow = ajv.compile(workflowSchema);

    // Middleware for workflow validation
    const validateWorkflowDefinition = (req: any, res: any, next: any) => {
        if (!validateWorkflow(req.body)) {
            return res.status(400).json({
                message: 'Invalid workflow definition',
                errors: validateWorkflow.errors
            });
        }
        next();
    };

    router.post('/workflows', validateWorkflowDefinition, (req, res) => controller.registerWorkflow(req, res));
    router.post('/workflows/:workflowId/start', (req, res) => controller.startWorkflow(req, res));
    router.get('/workflows', (req, res) => controller.getAllWorkflows(req, res));
    router.get('/workflows/:workflowId', (req, res) => controller.getWorkflow(req, res));

    router.post('/wasm-modules', (req, res) => controller.registerWasmModule(req, res));
    router.get('/instances/:instanceId', (req, res) => controller.getWorkflowInstance(req, res));
    router.get('/instances', (req, res) => controller.getAllWorkflowInstances(req, res));

    return router;
}
