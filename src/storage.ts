import { promises as fs } from 'fs';
import path from 'path';
import { Goal, ImplementationPlan, Todo, Milestone, Resource, Risk, PlanTemplate, StorageData } from './types.js';

export class Storage {
  private dataPath: string;
  private data: StorageData;

  constructor(dataPath: string = './data') {
    this.dataPath = dataPath;
    this.data = {
      goals: {},
      plans: {},
      templates: {},
      categories: ['Development', 'Infrastructure', 'Research', 'Documentation', 'Testing'],
      tags: []
    };
  }

  async initialize() {
    try {
      await fs.mkdir(this.dataPath, { recursive: true });
      const dataFile = path.join(this.dataPath, 'data.json');
      
      try {
        const data = await fs.readFile(dataFile, 'utf-8');
        this.data = JSON.parse(data);
      } catch (error) {
        // File doesn't exist, use default data
        await this.save();
      }
    } catch (error) {
      console.error('Failed to initialize storage:', error);
    }
  }

  private async save() {
    try {
      const dataFile = path.join(this.dataPath, 'data.json');
      await fs.writeFile(dataFile, JSON.stringify(this.data, null, 2));
    } catch (error) {
      console.error('Failed to save data:', error);
    }
  }

  // Goal Management
  async createGoal(
    title: string,
    description: string,
    category: string = 'Development',
    tags: string[] = [],
    priority: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): Promise<Goal> {
    const goal: Goal = {
      id: Date.now().toString(),
      title,
      description,
      category,
      tags,
      status: 'planning',
      priority,
      relatedGoalIds: [],
      progress: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.data.goals[goal.id] = goal;
    await this.save();
    return goal;
  }

  async getGoal(goalId: string): Promise<Goal | undefined> {
    return this.data.goals[goalId];
  }

  async getAllGoals(): Promise<Goal[]> {
    return Object.values(this.data.goals);
  }

  async updateGoal(
    goalId: string,
    updates: Partial<Omit<Goal, 'id' | 'createdAt'>>
  ): Promise<Goal> {
    const goal = this.data.goals[goalId];
    if (!goal) {
      throw new Error(`No goal found with id ${goalId}`);
    }

    Object.assign(goal, updates, { updatedAt: new Date().toISOString() });
    await this.save();
    return goal;
  }

  async deleteGoal(goalId: string): Promise<void> {
    delete this.data.goals[goalId];
    delete this.data.plans[goalId];
    await this.save();
  }

  async searchGoals(query: string, filters?: any): Promise<Goal[]> {
    let goals: Goal[] = Object.values(this.data.goals);

    if (query) {
      const searchTerm = query.toLowerCase();
      goals = goals.filter((goal: Goal) => 
        goal.title.toLowerCase().includes(searchTerm) ||
        goal.description.toLowerCase().includes(searchTerm) ||
        goal.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm))
      );
    }

    if (filters) {
      if (filters.category) {
        goals = goals.filter((goal: Goal) => goal.category === filters.category);
      }
      if (filters.status) {
        goals = goals.filter((goal: Goal) => goal.status === filters.status);
      }
      if (filters.priority) {
        goals = goals.filter((goal: Goal) => goal.priority === filters.priority);
      }
      if (filters.tags && Array.isArray(filters.tags)) {
        goals = goals.filter((goal: Goal) => 
          filters.tags.some((tag: string) => goal.tags.includes(tag))
        );
      }
    }

    return goals;
  }

  async updateGoalProgress(goalId: string, progress: number): Promise<Goal> {
    if (progress < 0 || progress > 100) {
      throw new Error('Progress must be between 0 and 100');
    }

    const goal = this.data.goals[goalId];
    if (!goal) {
      throw new Error(`No goal found with id ${goalId}`);
    }

    goal.progress = progress;
    goal.updatedAt = new Date().toISOString();

    // Update status based on progress
    if (progress === 100 && goal.status !== 'completed') {
      goal.status = 'completed';
      goal.completedDate = new Date().toISOString();
    } else if (progress > 0 && goal.status === 'planning') {
      goal.status = 'active';
    }

    await this.save();
    return goal;
  }

  // Plan Management
  async createPlan(goalId: string, title?: string, description?: string, template?: string): Promise<ImplementationPlan> {
    const plan: ImplementationPlan = {
      goalId,
      title: title || 'Implementation Plan',
      description: description || '',
      template,
      todos: [],
      milestones: [],
      resources: [],
      risks: [],
      assumptions: [],
      constraints: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.data.plans[goalId] = plan;
    await this.save();
    return plan;
  }

  async getPlan(goalId: string): Promise<ImplementationPlan | undefined> {
    return this.data.plans[goalId];
  }

  async getAllPlans(): Promise<ImplementationPlan[]> {
    return Object.values(this.data.plans);
  }

  async updatePlan(goalId: string, updates: Partial<Omit<ImplementationPlan, 'goalId' | 'createdAt'>>): Promise<ImplementationPlan> {
    const plan = this.data.plans[goalId];
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    Object.assign(plan, updates, { updatedAt: new Date().toISOString() });
    await this.save();
    return plan;
  }

  // Todo Management
  async addTodo(
    goalId: string,
    { 
      title, 
      description, 
      complexity, 
      codeExample,
      priority = 'medium',
      tags = [],
      dependencies = [],
      assignee,
      estimatedHours
    }: Omit<Todo, 'id' | 'isComplete' | 'createdAt' | 'updatedAt' | 'completedAt' | 'actualHours'>
  ): Promise<Todo> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const todo: Todo = {
      id: Date.now().toString(),
      title,
      description,
      complexity,
      codeExample,
      isComplete: false,
      priority,
      tags,
      dependencies,
      assignee,
      estimatedHours,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    plan.todos.push(todo);
    plan.updatedAt = new Date().toISOString();
    await this.save();
    return todo;
  }

  async getTodos(goalId: string): Promise<Todo[]> {
    const plan = await this.getPlan(goalId);
    return plan ? plan.todos : [];
  }

  async updateTodoStatus(goalId: string, todoId: string, isComplete: boolean): Promise<Todo> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const todo = plan.todos.find((t: Todo) => t.id === todoId);
    if (!todo) {
      throw new Error(`No todo found with id ${todoId}`);
    }

    todo.isComplete = isComplete;
    todo.updatedAt = new Date().toISOString();
    
    if (isComplete) {
      todo.completedAt = new Date().toISOString();
    } else {
      todo.completedAt = undefined;
    }

    plan.updatedAt = new Date().toISOString();
    await this.save();
    return todo;
  }

  async removeTodo(goalId: string, todoId: string): Promise<void> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    plan.todos = plan.todos.filter((t: Todo) => t.id !== todoId);
    plan.updatedAt = new Date().toISOString();
    await this.save();
  }

  async bulkUpdateTodos(goalId: string, updates: Array<{ id: string; updates: Partial<Todo> }>): Promise<Todo[]> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const updatedTodos: Todo[] = [];
    
    for (const { id, updates: todoUpdates } of updates) {
      const todo = plan.todos.find((t: Todo) => t.id === id);
      if (todo) {
        Object.assign(todo, todoUpdates, { updatedAt: new Date().toISOString() });
        updatedTodos.push(todo);
      }
    }

    plan.updatedAt = new Date().toISOString();
    await this.save();
    return updatedTodos;
  }

  // Milestone Management
  async addMilestone(goalId: string, milestoneData: Omit<Milestone, 'id' | 'createdAt' | 'updatedAt'>): Promise<Milestone> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const milestone: Milestone = {
      id: Date.now().toString(),
      ...milestoneData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    plan.milestones.push(milestone);
    plan.updatedAt = new Date().toISOString();
    await this.save();
    return milestone;
  }

  async updateMilestone(goalId: string, milestoneId: string, updates: Partial<Omit<Milestone, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Milestone> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const milestone = plan.milestones.find((m: Milestone) => m.id === milestoneId);
    if (!milestone) {
      throw new Error(`No milestone found with id ${milestoneId}`);
    }

    Object.assign(milestone, updates, { updatedAt: new Date().toISOString() });
    plan.updatedAt = new Date().toISOString();
    await this.save();
    return milestone;
  }

  // Resource Management
  async addResource(goalId: string, resourceData: Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>): Promise<Resource> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const resource: Resource = {
      id: Date.now().toString(),
      ...resourceData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    plan.resources.push(resource);
    plan.updatedAt = new Date().toISOString();
    await this.save();
    return resource;
  }

  // Risk Management
  async addRisk(goalId: string, riskData: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>): Promise<Risk> {
    const plan = await this.getPlan(goalId);
    if (!plan) {
      throw new Error(`No plan found for goal ${goalId}`);
    }

    const risk: Risk = {
      id: Date.now().toString(),
      ...riskData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    plan.risks.push(risk);
    plan.updatedAt = new Date().toISOString();
    await this.save();
    return risk;
  }

  // Template Management
  async createTemplate(templateData: Omit<PlanTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<PlanTemplate> {
    const template: PlanTemplate = {
      id: Date.now().toString(),
      ...templateData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.data.templates[template.id] = template;
    await this.save();
    return template;
  }

  async getTemplate(templateId: string): Promise<PlanTemplate | undefined> {
    return this.data.templates[templateId];
  }

  async getAllTemplates(): Promise<PlanTemplate[]> {
    return Object.values(this.data.templates);
  }

  async createPlanFromTemplate(goalId: string, templateId: string): Promise<ImplementationPlan> {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error(`No template found with id ${templateId}`);
    }

    const plan = await this.createPlan(goalId, template.name, template.description, templateId);

    // Add todos from template
    for (const todoTemplate of template.todos) {
      await this.addTodo(goalId, todoTemplate);
    }

    // Add milestones from template
    for (const milestoneTemplate of template.milestones) {
      await this.addMilestone(goalId, {
        ...milestoneTemplate,
        isCompleted: false
      });
    }

    // Add resources from template
    for (const resourceTemplate of template.resources) {
      await this.addResource(goalId, resourceTemplate);
    }

    // Add risks from template
    for (const riskTemplate of template.risks) {
      await this.addRisk(goalId, riskTemplate);
    }

    // Set assumptions and constraints
    plan.assumptions = [...template.assumptions];
    plan.constraints = [...template.constraints];

    await this.save();
    return plan;
  }

  // Category and Tag Management
  async addCategory(category: string): Promise<void> {
    if (!this.data.categories.includes(category)) {
      this.data.categories.push(category);
      await this.save();
    }
  }

  async addTag(tag: string): Promise<void> {
    if (!this.data.tags.includes(tag)) {
      this.data.tags.push(tag);
      await this.save();
    }
  }

  async getCategories(): Promise<string[]> {
    return [...this.data.categories];
  }

  async getTags(): Promise<string[]> {
    return [...this.data.tags];
  }

  // Data Export/Import
  async exportData(): Promise<StorageData> {
    return { ...this.data };
  }

  async importData(data: StorageData): Promise<void> {
    this.data = { ...data };
    await this.save();
  }
}