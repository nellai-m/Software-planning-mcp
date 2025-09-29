import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { McpError, ErrorCode } from '@modelcontextprotocol/sdk/types.js';
import { Storage } from './storage.js';
import { SEQUENTIAL_THINKING_PROMPT, formatPlanAsTodos } from './prompts.js';
import { Goal, Todo } from './types.js';

export class SoftwarePlanningServer {
  private server: Server;
  private storage: Storage;
  private currentGoal: Goal | null = null;

  constructor() {
    this.server = new Server(
      {
        name: 'software-planning-tool',
        version: '0.1.0',
      },
      {
        capabilities: {
          resources: {},
          tools: {},
        },
      }
    );

    this.storage = new Storage();

    this.setupResourceHandlers();
    this.setupToolHandlers();
  }

  private setupResourceHandlers() {
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: [
        {
          uri: 'current-goal',
          name: 'Current Goal',
          description: 'The currently active goal being planned',
          mimeType: 'application/json',
        },
        {
          uri: 'implementation-plan',
          name: 'Implementation Plan',
          description: 'The current implementation plan with todos and details',
          mimeType: 'application/json',
        },
      ],
    }));

    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      switch (request.params.uri) {
        case 'current-goal':
          if (!this.currentGoal) {
            throw new McpError(ErrorCode.InvalidRequest, 'No active goal');
          }
          return {
            contents: [
              {
                uri: request.params.uri,
                mimeType: 'application/json',
                text: JSON.stringify(this.currentGoal, null, 2),
              },
            ],
          };

        case 'implementation-plan':
          if (!this.currentGoal) {
            throw new McpError(ErrorCode.InvalidRequest, 'No active goal');
          }
          const plan = await this.storage.getPlan(this.currentGoal.id);
          if (!plan) {
            throw new McpError(ErrorCode.InvalidRequest, 'No plan found for current goal');
          }
          return {
            contents: [
              {
                uri: request.params.uri,
                mimeType: 'application/json',
                text: JSON.stringify(plan, null, 2),
              },
            ],
          };

        default:
          throw new McpError(ErrorCode.InvalidRequest, `Unknown resource: ${request.params.uri}`);
      }
    });
  }

  private setupToolHandlers() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Core Planning Tools
        {
          name: 'start_planning',
          description: 'Start a new planning session for a software development goal',
          inputSchema: {
            type: 'object',
            properties: {
              goal: {
                type: 'string',
                description: 'The software development goal to plan',
              },
              title: {
                type: 'string',
                description: 'Optional title for the goal',
              },
              category: {
                type: 'string',
                description: 'Category for the goal',
              },
              tags: {
                type: 'array',
                items: { type: 'string' },
                description: 'Tags for the goal',
              },
              priority: {
                type: 'string',
                enum: ['low', 'medium', 'high', 'critical'],
                description: 'Priority level for the goal',
              },
            },
            required: ['goal'],
          },
        },
        {
          name: 'save_plan',
          description: 'Save the current implementation plan',
          inputSchema: {
            type: 'object',
            properties: {
              plan: {
                type: 'string',
                description: 'The implementation plan to save',
              },
            },
            required: ['plan'],
          },
        },
        {
          name: 'add_todo',
          description: 'Add a new todo item to the current plan',
          inputSchema: {
            type: 'object',
            properties: {
              title: {
                type: 'string',
                description: 'Title of the todo',
              },
              description: {
                type: 'string',
                description: 'Description of the todo',
              },
              complexity: {
                type: 'number',
                minimum: 0,
                maximum: 10,
                description: 'Complexity score (0-10)',
              },
              codeExample: {
                type: 'string',
                description: 'Optional code example',
              },
              priority: {
                type: 'string',
                enum: ['low', 'medium', 'high', 'critical'],
                description: 'Priority level',
              },
              tags: {
                type: 'array',
                items: { type: 'string' },
                description: 'Tags for the todo',
              },
              dependencies: {
                type: 'array',
                items: { type: 'string' },
                description: 'IDs of todos this depends on',
              },
              assignee: {
                type: 'string',
                description: 'Person assigned to this todo',
              },
              estimatedHours: {
                type: 'number',
                description: 'Estimated hours to complete',
              },
            },
            required: ['title', 'description', 'complexity'],
          },
        },
        {
          name: 'remove_todo',
          description: 'Remove a todo item from the current plan',
          inputSchema: {
            type: 'object',
            properties: {
              todoId: {
                type: 'string',
                description: 'ID of the todo to remove',
              },
            },
            required: ['todoId'],
          },
        },
        {
          name: 'get_todos',
          description: 'Get all todos in the current plan',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'update_todo_status',
          description: 'Update the completion status of a todo',
          inputSchema: {
            type: 'object',
            properties: {
              todoId: {
                type: 'string',
                description: 'ID of the todo to update',
              },
              isComplete: {
                type: 'boolean',
                description: 'Whether the todo is complete',
              },
            },
            required: ['todoId', 'isComplete'],
          },
        },
        
        // Goal Management Tools
        {
          name: 'get_all_goals',
          description: 'Get all goals in the system',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'get_goal',
          description: 'Get a specific goal by ID',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal to retrieve',
              },
            },
            required: ['goalId'],
          },
        },
        {
          name: 'update_goal',
          description: 'Update a goal',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal to update',
              },
              updates: {
                type: 'object',
                description: 'Updates to apply to the goal',
              },
            },
            required: ['goalId', 'updates'],
          },
        },
        {
          name: 'delete_goal',
          description: 'Delete a goal and its associated plan',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal to delete',
              },
            },
            required: ['goalId'],
          },
        },
        {
          name: 'search_goals',
          description: 'Search goals with filters',
          inputSchema: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'Search query',
              },
              filters: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  status: { type: 'string' },
                  priority: { type: 'string' },
                  tags: { type: 'array', items: { type: 'string' } },
                },
                description: 'Filters to apply',
              },
            },
            required: ['query'],
          },
        },
        
        // Todo Management Tools
        {
          name: 'bulk_update_todos',
          description: 'Update multiple todos at once',
          inputSchema: {
            type: 'object',
            properties: {
              updates: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    updates: { type: 'object' },
                  },
                  required: ['id', 'updates'],
                },
                description: 'Array of todo updates',
              },
            },
            required: ['updates'],
          },
        },
        
        // Plan Management Tools
        {
          name: 'get_all_plans',
          description: 'Get all implementation plans',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'update_plan',
          description: 'Update a plan',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal whose plan to update',
              },
              updates: {
                type: 'object',
                description: 'Updates to apply to the plan',
              },
            },
            required: ['goalId', 'updates'],
          },
        },
        
        // Milestone Management Tools
        {
          name: 'add_milestone',
          description: 'Add a milestone to a plan',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              title: {
                type: 'string',
                description: 'Title of the milestone',
              },
              description: {
                type: 'string',
                description: 'Description of the milestone',
              },
              targetDate: {
                type: 'string',
                description: 'Target completion date',
              },
              todos: {
                type: 'array',
                items: { type: 'string' },
                description: 'IDs of todos in this milestone',
              },
            },
            required: ['goalId', 'title', 'description', 'targetDate'],
          },
        },
        {
          name: 'update_milestone',
          description: 'Update a milestone',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              milestoneId: {
                type: 'string',
                description: 'ID of the milestone',
              },
              updates: {
                type: 'object',
                description: 'Updates to apply',
              },
            },
            required: ['goalId', 'milestoneId', 'updates'],
          },
        },
        
        // Resource Management Tools
        {
          name: 'add_resource',
          description: 'Add a resource to a plan',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              name: {
                type: 'string',
                description: 'Name of the resource',
              },
              type: {
                type: 'string',
                enum: ['person', 'tool', 'service', 'other'],
                description: 'Type of resource',
              },
              description: {
                type: 'string',
                description: 'Description of the resource',
              },
              cost: {
                type: 'number',
                description: 'Cost of the resource',
              },
              availability: {
                type: 'string',
                enum: ['available', 'limited', 'unavailable'],
                description: 'Availability status',
              },
            },
            required: ['goalId', 'name', 'type', 'description', 'availability'],
          },
        },
        
        // Risk Management Tools
        {
          name: 'add_risk',
          description: 'Add a risk to a plan',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              title: {
                type: 'string',
                description: 'Title of the risk',
              },
              description: {
                type: 'string',
                description: 'Description of the risk',
              },
              probability: {
                type: 'string',
                enum: ['low', 'medium', 'high'],
                description: 'Probability of occurrence',
              },
              impact: {
                type: 'string',
                enum: ['low', 'medium', 'high'],
                description: 'Impact if it occurs',
              },
              mitigation: {
                type: 'string',
                description: 'Mitigation strategy',
              },
              status: {
                type: 'string',
                enum: ['open', 'mitigated', 'accepted'],
                description: 'Current status',
              },
            },
            required: ['goalId', 'title', 'description', 'probability', 'impact', 'mitigation'],
          },
        },
        
        // Template Management Tools
        {
          name: 'create_template',
          description: 'Create a plan template',
          inputSchema: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description: 'Name of the template',
              },
              description: {
                type: 'string',
                description: 'Description of the template',
              },
              category: {
                type: 'string',
                description: 'Category of the template',
              },
              todos: {
                type: 'array',
                items: { type: 'object' },
                description: 'Todo templates',
              },
              milestones: {
                type: 'array',
                items: { type: 'object' },
                description: 'Milestone templates',
              },
              resources: {
                type: 'array',
                items: { type: 'object' },
                description: 'Resource templates',
              },
              risks: {
                type: 'array',
                items: { type: 'object' },
                description: 'Risk templates',
              },
              assumptions: {
                type: 'array',
                items: { type: 'string' },
                description: 'Default assumptions',
              },
              constraints: {
                type: 'array',
                items: { type: 'string' },
                description: 'Default constraints',
              },
            },
            required: ['name', 'description', 'category'],
          },
        },
        {
          name: 'get_all_templates',
          description: 'Get all plan templates',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'create_plan_from_template',
          description: 'Create a plan from a template',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              templateId: {
                type: 'string',
                description: 'ID of the template',
              },
            },
            required: ['goalId', 'templateId'],
          },
        },
        
        // Category and Tag Management
        {
          name: 'add_category',
          description: 'Add a new category',
          inputSchema: {
            type: 'object',
            properties: {
              category: {
                type: 'string',
                description: 'Name of the category',
              },
            },
            required: ['category'],
          },
        },
        {
          name: 'add_tag',
          description: 'Add a new tag',
          inputSchema: {
            type: 'object',
            properties: {
              tag: {
                type: 'string',
                description: 'Name of the tag',
              },
            },
            required: ['tag'],
          },
        },
        {
          name: 'get_categories',
          description: 'Get all categories',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'get_tags',
          description: 'Get all tags',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        
        // Progress Tracking
        {
          name: 'update_goal_progress',
          description: 'Update goal progress percentage',
          inputSchema: {
            type: 'object',
            properties: {
              goalId: {
                type: 'string',
                description: 'ID of the goal',
              },
              progress: {
                type: 'number',
                minimum: 0,
                maximum: 100,
                description: 'Progress percentage (0-100)',
              },
            },
            required: ['goalId', 'progress'],
          },
        },
        
        // Export/Import
        {
          name: 'export_data',
          description: 'Export all data',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'import_data',
          description: 'Import data',
          inputSchema: {
            type: 'object',
            properties: {
              data: {
                type: 'object',
                description: 'Data to import',
              },
            },
            required: ['data'],
          },
        },
      ],
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      switch (request.params.name) {
        case 'start_planning': {
          const { goal, title, category, tags, priority } = request.params.arguments as { 
            goal: string; 
            title?: string; 
            category?: string; 
            tags?: string[]; 
            priority?: 'low' | 'medium' | 'high' | 'critical';
          };
          this.currentGoal = await this.storage.createGoal(
            title || goal,
            goal,
            category || 'Development',
            tags || [],
            priority || 'medium'
          );
          await this.storage.createPlan(this.currentGoal.id);

          return {
            content: [
              {
                type: 'text',
                text: SEQUENTIAL_THINKING_PROMPT,
              },
            ],
          };
        }

        case 'save_plan': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const { plan } = request.params.arguments as { plan: string };
          const todos = formatPlanAsTodos(plan);
          
          for (const todo of todos) {
            await this.storage.addTodo(this.currentGoal.id, todo);
          }

          return {
            content: [
              {
                type: 'text',
                text: `Successfully saved ${todos.length} todo items to the implementation plan.`,
              },
            ],
          };
        }

        case 'add_todo': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const args = request.params.arguments as any;
          const todo = {
            title: args.title,
            description: args.description,
            complexity: args.complexity,
            codeExample: args.codeExample,
            priority: args.priority || 'medium',
            tags: args.tags || [],
            dependencies: args.dependencies || [],
            assignee: args.assignee,
            estimatedHours: args.estimatedHours,
          };
          const newTodo = await this.storage.addTodo(this.currentGoal.id, todo);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(newTodo, null, 2),
              },
            ],
          };
        }

        case 'remove_todo': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const { todoId } = request.params.arguments as { todoId: string };
          await this.storage.removeTodo(this.currentGoal.id, todoId);

          return {
            content: [
              {
                type: 'text',
                text: `Successfully removed todo ${todoId}`,
              },
            ],
          };
        }

        case 'get_todos': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const todos = await this.storage.getTodos(this.currentGoal.id);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(todos, null, 2),
              },
            ],
          };
        }

        case 'update_todo_status': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const { todoId, isComplete } = request.params.arguments as {
            todoId: string;
            isComplete: boolean;
          };
          const updatedTodo = await this.storage.updateTodoStatus(
            this.currentGoal.id,
            todoId,
            isComplete
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedTodo, null, 2),
              },
            ],
          };
        }

        // Goal Management Handlers
        case 'get_all_goals': {
          const goals = await this.storage.getAllGoals();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(goals, null, 2),
              },
            ],
          };
        }

        case 'get_goal': {
          const { goalId } = request.params.arguments as { goalId: string };
          const goal = await this.storage.getGoal(goalId);
          if (!goal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              `No goal found with id ${goalId}`
            );
          }
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(goal, null, 2),
              },
            ],
          };
        }

        case 'update_goal': {
          const { goalId, updates } = request.params.arguments as {
            goalId: string;
            updates: any;
          };
          const updatedGoal = await this.storage.updateGoal(goalId, updates);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedGoal, null, 2),
              },
            ],
          };
        }

        case 'delete_goal': {
          const { goalId } = request.params.arguments as { goalId: string };
          await this.storage.deleteGoal(goalId);
          return {
            content: [
              {
                type: 'text',
                text: `Successfully deleted goal ${goalId}`,
              },
            ],
          };
        }

        case 'search_goals': {
          const { query, filters } = request.params.arguments as {
            query: string;
            filters?: any;
          };
          const goals = await this.storage.searchGoals(query, filters);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(goals, null, 2),
              },
            ],
          };
        }

        // Plan Management Handlers
        case 'get_all_plans': {
          const plans = await this.storage.getAllPlans();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(plans, null, 2),
              },
            ],
          };
        }

        case 'update_plan': {
          const { goalId, updates } = request.params.arguments as {
            goalId: string;
            updates: any;
          };
          const updatedPlan = await this.storage.updatePlan(goalId, updates);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedPlan, null, 2),
              },
            ],
          };
        }

        // Milestone Management Handlers
        case 'add_milestone': {
          const { goalId, title, description, targetDate, todos } = request.params.arguments as {
            goalId: string;
            title: string;
            description: string;
            targetDate: string;
            todos?: string[];
          };
          const milestone = await this.storage.addMilestone(goalId, {
            title,
            description,
            targetDate,
            isCompleted: false,
            todos: todos || [],
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(milestone, null, 2),
              },
            ],
          };
        }

        case 'update_milestone': {
          const { goalId, milestoneId, updates } = request.params.arguments as {
            goalId: string;
            milestoneId: string;
            updates: any;
          };
          const updatedMilestone = await this.storage.updateMilestone(goalId, milestoneId, updates);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedMilestone, null, 2),
              },
            ],
          };
        }

        // Resource Management Handlers
        case 'add_resource': {
          const { goalId, name, type, description, cost, availability } = request.params.arguments as {
            goalId: string;
            name: string;
            type: 'person' | 'tool' | 'service' | 'other';
            description: string;
            cost?: number;
            availability: 'available' | 'limited' | 'unavailable';
          };
          const resource = await this.storage.addResource(goalId, {
            name,
            type,
            description,
            cost,
            availability,
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(resource, null, 2),
              },
            ],
          };
        }

        // Risk Management Handlers
        case 'add_risk': {
          const { goalId, title, description, probability, impact, mitigation, status } = request.params.arguments as {
            goalId: string;
            title: string;
            description: string;
            probability: 'low' | 'medium' | 'high';
            impact: 'low' | 'medium' | 'high';
            mitigation: string;
            status?: 'open' | 'mitigated' | 'accepted';
          };
          const risk = await this.storage.addRisk(goalId, {
            title,
            description,
            probability,
            impact,
            mitigation,
            status: status || 'open',
          });
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(risk, null, 2),
              },
            ],
          };
        }

        // Template Management Handlers
        case 'create_template': {
          const templateData = request.params.arguments as any;
          const template = await this.storage.createTemplate(templateData);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(template, null, 2),
              },
            ],
          };
        }

        case 'get_all_templates': {
          const templates = await this.storage.getAllTemplates();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(templates, null, 2),
              },
            ],
          };
        }

        case 'create_plan_from_template': {
          const { goalId, templateId } = request.params.arguments as {
            goalId: string;
            templateId: string;
          };
          const plan = await this.storage.createPlanFromTemplate(goalId, templateId);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(plan, null, 2),
              },
            ],
          };
        }

        // Category and Tag Management Handlers
        case 'add_category': {
          const { category } = request.params.arguments as { category: string };
          await this.storage.addCategory(category);
          return {
            content: [
              {
                type: 'text',
                text: `Successfully added category: ${category}`,
              },
            ],
          };
        }

        case 'add_tag': {
          const { tag } = request.params.arguments as { tag: string };
          await this.storage.addTag(tag);
          return {
            content: [
              {
                type: 'text',
                text: `Successfully added tag: ${tag}`,
              },
            ],
          };
        }

        case 'get_categories': {
          const categories = await this.storage.getCategories();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(categories, null, 2),
              },
            ],
          };
        }

        case 'get_tags': {
          const tags = await this.storage.getTags();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(tags, null, 2),
              },
            ],
          };
        }

        // Progress Tracking Handlers
        case 'update_goal_progress': {
          const { goalId, progress } = request.params.arguments as {
            goalId: string;
            progress: number;
          };
          const updatedGoal = await this.storage.updateGoalProgress(goalId, progress);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedGoal, null, 2),
              },
            ],
          };
        }

        // Bulk Operations Handlers
        case 'bulk_update_todos': {
          if (!this.currentGoal) {
            throw new McpError(
              ErrorCode.InvalidRequest,
              'No active goal. Start a new planning session first.'
            );
          }

          const { updates } = request.params.arguments as {
            updates: Array<{ id: string; updates: any }>;
          };
          const updatedTodos = await this.storage.bulkUpdateTodos(this.currentGoal.id, updates);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(updatedTodos, null, 2),
              },
            ],
          };
        }

        // Export/Import Handlers
        case 'export_data': {
          const data = await this.storage.exportData();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(data, null, 2),
              },
            ],
          };
        }

        case 'import_data': {
          const { data } = request.params.arguments as { data: any };
          await this.storage.importData(data);
          return {
            content: [
              {
                type: 'text',
                text: 'Successfully imported data',
              },
            ],
          };
        }

        default:
          throw new McpError(
            ErrorCode.MethodNotFound,
            `Unknown tool: ${request.params.name}`
          );
      }
    });
  }

  async run() {
    await this.storage.initialize();
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Software Planning MCP server running on stdio');
  }
}

const server = new SoftwarePlanningServer();
server.run().catch(console.error);