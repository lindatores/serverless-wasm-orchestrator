# Serverless Function Orchestration Engine with WebAssembly Hooks in TypeScript\n\n[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)\n[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)\n[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)\n[![WebAssembly](https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white)](https://webassembly.org/)\n[![GitHub Actions](https://img.shields.io/badge/CI/CD-GitHub%20Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)](https://github.com/your-username/serverless-wasm-orchestrator/actions)\n[![Test Coverage](https://img.shields.io/badge/coverage-80%25%2B-brightgreen)](./coverage)\n\n---\n\n## 🚀 Introduction\n\nThe "Serverless Function Orchestration Engine with WebAssembly Hooks in TypeScript" is a powerful and flexible solution designed to streamline complex multi-step serverless workflows. It provides a robust framework for defining, executing, and monitoring long-running business processes that involve various serverless functions.\n\nA key innovation of this engine is the integration of **WebAssembly (Wasm) hooks**. These hooks allow developers to inject high-performance, sandboxed, and language-agnostic custom logic directly into workflow steps. Whether it's complex data transformation, real-time validation, or proprietary business logic, Wasm modules provide a secure and efficient way to extend the engine's capabilities without redeploying the core orchestration logic or relying solely on external serverless functions for every micro-operation.\n\nBuilt with TypeScript, the project emphasizes type safety, maintainability, and scalability, making it suitable for modern cloud-native applications.\n\n## ✨ Features\n\n*   **Workflow Definition**: Define complex workflows using a clear, JSON-based schema, specifying steps, dependencies, and error handling.\n*   **Serverless Function Integration**: Seamlessly integrate and invoke existing serverless functions (simulated in this example) as workflow steps.\n*   **WebAssembly (Wasm) Hooks**: Execute custom, high-performance logic within workflow steps using pre-compiled Wasm modules.\n    *   **Data Transformation**: Modify or enrich workflow context data using Wasm.\n    *   **Validation**: Perform rapid, isolated data validation.\n    *   **Extensibility**: Add business-specific computations without changing core engine logic.\n*   **State Management**: Persist and manage the state of long-running workflow instances.\n*   **Event-Driven Execution**: Steps execute based on dependencies and completion events.\n*   **API-Driven**: Interact with the engine via a RESTful API for workflow management and invocation.\n*   **Observability**: Basic logging for tracking workflow execution and debugging.\n*   **TypeScript-First**: Strong typing across the entire codebase for enhanced reliability and developer experience.\n\n## 🏗️ Architecture Overview\n\nThe engine comprises several key components working in concert to manage and execute workflows:\n\n```mermaid\ngraph TD\n    A[API Gateway / Client] --> B(Express.js API)\n    B --> C{WorkflowController}\n    C --> D(Orchestrator)\n    D -- Registers/Invokes --> E[Serverless Functions]\n    D -- Executes Wasm Hooks --> F[WasmRuntime]\n    F -- Loads .wasm files --> G[WebAssembly Modules (.wasm)]\n    D -- Manages State --> H(WorkflowStateManager)\n    H -- Persists to --> I[Database / In-memory Store]\n    subgraph Core Components\n        D\n        F\n        H\n    end\n    subgraph API Layer\n        B\n        C\n    end\n    subgraph External Services\n        E\n        G\n        I\n    end\n```\n\n*   **Express.js API**: Provides a RESTful interface for external systems to interact with the orchestration engine.\n*   **WorkflowController**: Handles incoming API requests, delegates to the `Orchestrator`, and returns responses.\n*   **Orchestrator**: The central brain of the engine. It interprets workflow definitions, manages the flow of execution, and coordinates interactions between `Serverless Functions` and `WasmRuntime`.\n*   **WasmRuntime**: Responsible for loading, instantiating, and executing WebAssembly modules. It provides a sandboxed environment for running Wasm hooks and facilitates data exchange between TypeScript and Wasm.\n*   **WorkflowStateManager**: Handles the persistence of workflow instances, including their current status, context data, and execution history. (Currently an in-memory store, but designed for database integration).\n*   **Serverless Functions**: External functions (e.g., AWS Lambda, Azure Functions) invoked as steps in a workflow. (Simulated in this project).\n*   **WebAssembly Modules (.wasm)**: Pre-compiled binaries containing custom logic, used as high-performance hooks within workflow steps.\n\n## ⚙️ Getting Started\n\nThese instructions will get you a copy of the project up and running on your local machine for development and testing purposes.\n\n### Prerequisites\n\n*   Node.js (v18 or higher)\n*   npm (v9 or higher)\n*   Git\n*   (Optional for compiling `.wat` files to `.wasm`): `wat2wasm` tool (from WebAssembly Binary Toolkit, `wabt`). You can install it via `npm install -g @wasmtime/wasi` or by downloading `wabt` binaries.\n\n### Installation\n\n1.  **Clone the repository:**\n    ```bash\n    git clone https://github.com/your-username/serverless-wasm-orchestrator.git\n    cd serverless-wasm-orchestrator\n    ```\n\n2.  **Install dependencies:**\n    ```bash\n    npm install\n    ```\n\n3.  **Build the TypeScript project:**\n    ```bash\n    npm run build\n    ```\n\n4.  **Prepare the example Wasm module (if you want to recompile or ensure it exists):**\n    The project includes `examples/sample-wasm-module.wat`. You need to compile this into `examples/sample-wasm-module.wasm`.\n    If you have `wat2wasm` installed globally, run:\n    ```bash\n    wat2wasm examples/sample-wasm-module.wat -o examples/sample-wasm-module.wasm\n    ```\n    If `examples/sample-wasm-module.wasm` already exists (e.g., from the repository), this step is optional unless you modify the `.wat` file.\n\n## 🚀 Usage\n\n### 1. Start the Orchestration Engine\n\n```bash\nnpm start\n```\nThe server will start on `http://localhost:3000` (or the port defined in `src/config/index.ts` or `PORT` environment variable).\nThe engine will automatically load `examples/sample-workflow.json` and the corresponding `examples/sample-wasm-module.wasm` on startup.\n\n### 2. Register a Workflow Definition\n\nWorkflow definitions describe the sequence of steps and their configurations.\n(The `user-onboarding` workflow is automatically loaded from `examples/sample-workflow.json` on startup, but you can register new ones via API).\n\n**Request:** `POST /api/workflows`\n**Body:** (example from `examples/sample-workflow.json`)\n```json\n{
    "id": "user-onboarding",
    "name": "New User Onboarding Workflow",
    "description": "Automates the onboarding process for new users including data validation and notification.",
    "version": "1.0.0",
    "initialState": {
        "userId": "usr_123",
        "email": "test@example.com",
        "registrationDate": "2023-01-01T12:00:00Z",
        "preferences": {}
    },
    "steps": [
        {
            "id": "step1_validate_input",
            "type": "function",
            "name": "Validate User Input",
            "description": "Invokes a serverless function to validate initial user data.",
            "config": {
                "functionName": "validateInput"
            },
            "onError": "step_error_handler"
        },
        {
            "id": "step2_transform_data",
            "type": "wasm",
            "name": "Transform User Data with Wasm Hook",
            "description": "Uses a WebAssembly module to transform or enrich user data based on specific rules.",
            "dependsOn": ["step1_validate_input"],
            "config": {
                "moduleId": "data-transformer",
                "exportName": "process_json_data"
            },
            "onError": "step_error_handler"
        },
        {
            "id": "step3_provision_resources",
            "type": "function",
            "name": "Provision User Resources",
            "description": "Invokes a serverless function to set up user-specific resources.",
            "dependsOn": ["step2_transform_data"],
            "config": {
                "functionName": "provisionUserResources"
            },
            "onError": "step_error_handler"
        },
        {
            "id": "step4_send_welcome_email",
            "type": "function",
            "name": "Send Welcome Email",
            "description": "Sends a welcome email to the newly onboarded user.",
            "dependsOn": ["step3_provision_resources"],
            "config": {
                "functionName": "sendEmail"
            }
        },
        {
            "id": "step_error_handler",
            "type": "function",
            "name": "Handle Workflow Error",
            "description": "Invokes an error handling function if any preceding step fails.",
            "config": {
                "functionName": "logErrorAndNotifyAdmin"
            }
        }
    ],
    "wasmModules": {
        "data-transformer": {
            "path": "examples/sample-wasm-module.wasm",
            "exportName": "process_json_data"
        }
    }
}\n```\n\n### 3. Register a WebAssembly Module\n\n(The `data-transformer` Wasm module is automatically loaded from `examples/sample-wasm-module.wasm` on startup, but you can register new ones).\n\n**Request:** `POST /api/wasm-modules`\n**Body:**\n```json\n{
    "id": "data-transformer",
    "filePath": "examples/sample-wasm-module.wasm",
    "exportName": "process_json_data"
}\n```\n*Note: The `filePath` is relative to the project root for development. In production, this might be a cloud storage path or a mounted volume.*\n\n### 4. Start a Workflow Instance\n\nOnce a workflow and its associated Wasm modules are registered, you can start a new instance.\n\n**Request:** `POST /api/workflows/user-onboarding/start`\n**Body:** (Optional initial context data, which will merge with `initialState` from the workflow definition)\n```json\n{
    "userId": "new_user_456",
    "email": "john.doe@example.com",
    "age": 30
}\n```\n\n**Response (Example):**\n```json\n{
    "message": "Workflow 'user-onboarding' instance 'a1b2c3d4-e5f6-7890-1234-567890abcdef' started.",
    "instanceId": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
    "status": "RUNNING"
}\n```\n\n### 5. Check Workflow Instance Status\n\nYou can monitor the progress of a running workflow instance.\n\n**Request:** `GET /api/instances/:instanceId` (replace `:instanceId` with the ID from the `startWorkflow` response)\n**Example:** `GET /api/instances/a1b2c3d4-e5f6-7890-1234-567890abcdef`\n\n**Response (Example):**\n```json\n{
    "id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
    "workflowId": "user-onboarding",
    "status": "COMPLETED",
    "context": {
        "userId": "new_user_456",
        "email": "john.doe@example.com",
        "age": 30,
        "processed": true,
        "data": { "userId": "new_user_456", "email": "john.doe@example.com", "age": 30, "timestamp": "2023-11-20T12:34:56.789Z" },
        "wasmProcessed": true
    },
    "history": [
        {
            "stepId": "step1_validate_input",
            "status": "SUCCESS",
            "output": { "isValid": true },
            "timestamp": "2023-11-20T12:34:56.000Z"
        },
        {
            "stepId": "step2_transform_data",
            "status": "SUCCESS",
            "output": { "wasmProcessed": true },
            "timestamp": "2023-11-20T12:34:56.100Z"
        },
        {
            "stepId": "step3_provision_resources",
            "status": "SUCCESS",
            "output": { "success": true, "message": "Function 'provisionUserResources' executed..." },
            "timestamp": "2023-11-20T12:34:56.200Z"
        },
        {
            "stepId": "step4_send_welcome_email",
            "status": "SUCCESS",
            "output": { "success": true, "message": "Function 'sendEmail' executed..." },
            "timestamp": "2023-11-20T12:34:56.300Z"
        }
    ],
    "startTime": "2023-11-20T12:34:55.900Z",
    "endTime": "2023-11-20T12:34:56.300Z"
}\n```\n\n## 🛠️ Development\n\n### Running Tests\n\nTo execute the unit and integration tests:\n```bash\nnpm test\n```\n\n### Linting and Formatting\n\nMaintain code quality and consistency:\n```bash\nnpm run lint\nnpm run format\n```\n\n## 🤝 Contributing\n\nWe welcome contributions! Please feel free to open issues, submit pull requests, or suggest improvements.\nBefore contributing, please read the [CONTRIBUTING.md](CONTRIBUTING.md) (not provided in this initial JSON, but a good practice).\n\n## 📄 License\n\nThis project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.\n\n## ✉️ Contact\n\nFor any questions or feedback, please open an issue on GitHub or reach out to [your-email@example.com](mailto:your-email@example.com).\n