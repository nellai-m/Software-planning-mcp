export interface Todo {
  id: string;
  title: string;
  description: string;
  complexity: number;
  codeExample?: string;
  isComplete: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  tags: string[];
  dependencies: string[]; // Array of todo IDs this todo depends on
  assignee?: string;
  estimatedHours?: number;
  actualHours?: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  status: 'planning' | 'active' | 'paused' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  startDate?: string;
  targetDate?: string;
  completedDate?: string;
  parentGoalId?: string; // For sub-goals
  relatedGoalIds: string[]; // Related goals
  progress: number; // 0-100
  createdAt: string;
  updatedAt: string;
}

export interface ImplementationPlan {
  goalId: string;
  title: string;
  description: string;
  template?: string; // Plan template used
  todos: Todo[];
  milestones: Milestone[];
  resources: Resource[];
  risks: Risk[];
  assumptions: string[];
  constraints: string[];
  updatedAt: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  isCompleted: boolean;
  completedDate?: string;
  todos: string[]; // Array of todo IDs
  createdAt: string;
  updatedAt: string;
}

export interface Resource {
  id: string;
  name: string;
  type: 'person' | 'tool' | 'service' | 'other';
  description: string;
  cost?: number;
  availability: 'available' | 'limited' | 'unavailable';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Risk {
  id: string;
  title: string;
  description: string;
  probability: 'low' | 'medium' | 'high';
  impact: 'low' | 'medium' | 'high';
  mitigation: string;
  status: 'open' | 'mitigated' | 'accepted';
  createdAt: string;
  updatedAt: string;
}

export interface PlanTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  todos: Array<Omit<Todo, 'id' | 'isComplete' | 'createdAt' | 'updatedAt' | 'completedAt' | 'actualHours'>>;
  milestones: Array<Omit<Milestone, 'id' | 'isCompleted' | 'completedDate' | 'createdAt' | 'updatedAt'>>;
  resources: Array<Omit<Resource, 'id' | 'createdAt' | 'updatedAt'>>;
  risks: Array<Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>>;
  assumptions: string[];
  constraints: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StorageData {
  goals: Record<string, Goal>;
  plans: Record<string, ImplementationPlan>;
  templates: Record<string, PlanTemplate>;
  categories: string[];
  tags: string[];
}