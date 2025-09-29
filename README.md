# Enhanced Software Planning Tool 🚀
[![smithery badge](https://smithery.ai/badge/@NightTrek/Software-planning-mcp)](https://smithery.ai/server/@NightTrek/Software-planning-mcp)

A comprehensive Model Context Protocol (MCP) server for advanced software development planning and project management. This enhanced tool provides full-featured project planning with goals, todos, milestones, resources, risk management, and template systems.

<a href="https://glama.ai/mcp/servers/a35c7qc7ie">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/a35c7qc7ie/badge" alt="Software Planning Tool MCP server" />
</a>

## 🎯 Enhanced Features

### Core Planning
- **Rich Goal Management**: Goals with categories, tags, priorities, status tracking, and progress monitoring
- **Advanced Todo System**: Todos with priorities, dependencies, assignments, time tracking, and completion timestamps
- **Milestone Tracking**: Project milestones with target dates and completion tracking
- **Resource Management**: Track people, tools, services with availability and cost information
- **Risk Management**: Comprehensive risk assessment with probability, impact, and mitigation strategies

### Organization & Search
- **Categorization System**: Organize goals and todos by categories and tags
- **Advanced Search**: Search and filter goals with multiple criteria
- **Template System**: Create and use reusable plan templates for common project types
- **Bulk Operations**: Efficiently manage multiple todos and goals simultaneously

### Data Management
- **Export/Import**: Full data portability for backup and migration
- **Progress Analytics**: Track completion rates and project health
- **Data Integrity**: Maintain relationships and consistency across all entities

## Installation 🛠️

### Installing via Smithery

To install Software Planning Tool for Claude Desktop automatically via [Smithery](https://smithery.ai/server/@NightTrek/Software-planning-mcp):

```bash
npx -y @smithery/cli install @NightTrek/Software-planning-mcp --client claude
```

### Manual Installation
1. Clone the repository
2. Install dependencies:
```bash
pnpm install
```
3. Build the project:
```bash
pnpm run build
```
4. Add to your MCP settings configuration (typically located at `~/Library/Application Support/Code/User/globalStorage/saoudrizwan.claude-dev/settings/cline_mcp_settings.json`):
```json
{
  "mcpServers": {
    "software-planning-tool": {
      "command": "node",
      "args": [
        "/path/to/software-planning-tool/build/index.js"
      ],
      "disabled": false,
      "autoApprove": []
    }
  }
}
```

## Available Tools 🔧

### Core Planning Tools

#### start_planning
Start a new planning session with enhanced goal features.
```typescript
{
  goal: string,                    // The software development goal to plan
  title?: string,                  // Optional title for the goal
  category?: string,               // Category for the goal
  tags?: string[],                // Tags for the goal
  priority?: 'low' | 'medium' | 'high' | 'critical'  // Priority level
}
```

#### add_todo
Add a new todo item with full feature set.
```typescript
{
  title: string,                   // Title of the todo item
  description: string,             // Detailed description
  complexity: number,              // Complexity score (0-10)
  codeExample?: string,            // Optional code example
  priority?: 'low' | 'medium' | 'high' | 'critical',  // Priority level
  tags?: string[],                 // Tags for the todo
  dependencies?: string[],         // IDs of todos this depends on
  assignee?: string,               // Person assigned to this todo
  estimatedHours?: number          // Estimated hours to complete
}
```

#### get_todos
Retrieve all todos in the current plan.
```typescript
// No parameters required
```

#### update_todo_status
Update the completion status of a todo item.
```typescript
{
  todoId: string,     // ID of the todo item
  isComplete: boolean // New completion status
}
```

#### save_plan
Save the current implementation plan.
```typescript
{
  plan: string  // The implementation plan text
}
```

#### remove_todo
Remove a todo item from the current plan.
```typescript
{
  todoId: string  // ID of the todo item to remove
}
```

### Goal Management Tools

#### get_all_goals
Retrieve all goals in the system.
```typescript
// No parameters required
```

#### get_goal
Get a specific goal by ID.
```typescript
{
  goalId: string  // ID of the goal to retrieve
}
```

#### update_goal
Update goal properties.
```typescript
{
  goalId: string,  // ID of the goal to update
  updates: object  // Updates to apply to the goal
}
```

#### delete_goal
Delete a goal and its associated plan.
```typescript
{
  goalId: string  // ID of the goal to delete
}
```

#### search_goals
Search goals with filters.
```typescript
{
  query: string,     // Search query
  filters?: {        // Optional filters
    category?: string,
    status?: string,
    priority?: string,
    tags?: string[]
  }
}
```

### Plan Management Tools

#### get_all_plans
Retrieve all implementation plans.
```typescript
// No parameters required
```

#### update_plan
Update plan details.
```typescript
{
  goalId: string,  // ID of the goal whose plan to update
  updates: object  // Updates to apply to the plan
}
```

### Milestone Management Tools

#### add_milestone
Add a milestone to a plan.
```typescript
{
  goalId: string,           // ID of the goal
  title: string,            // Title of the milestone
  description: string,      // Description of the milestone
  targetDate: string,       // Target completion date
  todos?: string[]          // IDs of todos in this milestone
}
```

#### update_milestone
Update a milestone.
```typescript
{
  goalId: string,       // ID of the goal
  milestoneId: string,  // ID of the milestone
  updates: object       // Updates to apply
}
```

### Resource Management Tools

#### add_resource
Add a resource to a plan.
```typescript
{
  goalId: string,                                    // ID of the goal
  name: string,                                      // Name of the resource
  type: 'person' | 'tool' | 'service' | 'other',    // Type of resource
  description: string,                               // Description of the resource
  cost?: number,                                     // Cost of the resource
  availability: 'available' | 'limited' | 'unavailable'  // Availability status
}
```

### Risk Management Tools

#### add_risk
Add a risk to a plan.
```typescript
{
  goalId: string,                                    // ID of the goal
  title: string,                                     // Title of the risk
  description: string,                               // Description of the risk
  probability: 'low' | 'medium' | 'high',           // Probability of occurrence
  impact: 'low' | 'medium' | 'high',                // Impact if it occurs
  mitigation: string,                                // Mitigation strategy
  status?: 'open' | 'mitigated' | 'accepted'        // Current status
}
```

### Template Management Tools

#### create_template
Create a plan template.
```typescript
{
  name: string,                    // Name of the template
  description: string,             // Description of the template
  category: string,                // Category of the template
  todos?: object[],                // Todo templates
  milestones?: object[],           // Milestone templates
  resources?: object[],            // Resource templates
  risks?: object[],                // Risk templates
  assumptions?: string[],          // Default assumptions
  constraints?: string[]           // Default constraints
}
```

#### get_all_templates
Retrieve all plan templates.
```typescript
// No parameters required
```

#### create_plan_from_template
Create a plan from a template.
```typescript
{
  goalId: string,      // ID of the goal
  templateId: string   // ID of the template
}
```

### Category and Tag Management

#### add_category
Add a new category.
```typescript
{
  category: string  // Name of the category
}
```

#### add_tag
Add a new tag.
```typescript
{
  tag: string  // Name of the tag
}
```

#### get_categories
Get all categories.
```typescript
// No parameters required
```

#### get_tags
Get all tags.
```typescript
// No parameters required
```

### Progress Tracking

#### update_goal_progress
Update goal progress percentage.
```typescript
{
  goalId: string,    // ID of the goal
  progress: number   // Progress percentage (0-100)
}
```

### Bulk Operations

#### bulk_update_todos
Update multiple todos at once.
```typescript
{
  updates: Array<{    // Array of todo updates
    id: string,       // ID of the todo
    updates: object   // Updates to apply
  }>
}
```

### Data Management

#### export_data
Export all data.
```typescript
// No parameters required
```

#### import_data
Import data.
```typescript
{
  data: object  // Data to import
}
```

## Example Usage 📝

Here's a comprehensive example of using the enhanced software planning tool:

### 1. Start Enhanced Planning Session
```typescript
await client.callTool("software-planning-tool", "start_planning", {
  goal: "Create a React-based dashboard application",
  title: "E-commerce Dashboard",
  category: "Development",
  tags: ["react", "dashboard", "e-commerce"],
  priority: "high"
});
```

### 2. Add Rich Todo Items
```typescript
const todo1 = await client.callTool("software-planning-tool", "add_todo", {
  title: "Set up project structure",
  description: "Initialize React project with necessary dependencies",
  complexity: 3,
  priority: "high",
  tags: ["setup", "react"],
  assignee: "Frontend Team",
  estimatedHours: 4,
  codeExample: `
npx create-react-app dashboard
cd dashboard
npm install @material-ui/core @material-ui/icons
  `
});

const todo2 = await client.callTool("software-planning-tool", "add_todo", {
  title: "Implement authentication",
  description: "Build secure user authentication system",
  complexity: 6,
  priority: "high",
  tags: ["authentication", "security"],
  dependencies: [todo1.id],
  assignee: "Backend Team",
  estimatedHours: 12
});
```

### 3. Add Project Milestone
```typescript
await client.callTool("software-planning-tool", "add_milestone", {
  goalId: "current",
  title: "Phase 1: Core Infrastructure",
  description: "Complete core infrastructure and authentication",
  targetDate: "2024-02-28",
  todos: [todo1.id, todo2.id]
});
```

### 4. Add Project Resources
```typescript
await client.callTool("software-planning-tool", "add_resource", {
  goalId: "current",
  name: "AWS RDS Database",
  type: "service",
  description: "Managed PostgreSQL database for production",
  cost: 200,
  availability: "available"
});
```

### 5. Add Risk Assessment
```typescript
await client.callTool("software-planning-tool", "add_risk", {
  goalId: "current",
  title: "Authentication Security Risk",
  description: "Risk of security vulnerabilities in authentication system",
  probability: "medium",
  impact: "high",
  mitigation: "Implement comprehensive security testing and code review",
  status: "open"
});
```

### 6. Create and Use Template
```typescript
// Create a template
const template = await client.callTool("software-planning-tool", "create_template", {
  name: "Web Application Template",
  description: "Template for building web applications",
  category: "Development",
  todos: [
    {
      title: "Setup Development Environment",
      description: "Configure development tools and environment",
      complexity: 3,
      priority: "high",
      tags: ["setup", "environment"],
      dependencies: [],
      estimatedHours: 4
    }
  ],
  assumptions: ["Team has basic web development experience"],
  constraints: ["Must use existing technology stack"]
});

// Create a new plan from template
await client.callTool("software-planning-tool", "create_plan_from_template", {
  goalId: "new-goal-id",
  templateId: template.id
});
```

### 7. Search and Filter Goals
```typescript
// Search for goals
const searchResults = await client.callTool("software-planning-tool", "search_goals", {
  query: "dashboard",
  filters: {
    category: "Development",
    priority: "high",
    tags: ["react"]
  }
});
```

### 8. Update Progress and Status
```typescript
// Update todo status
await client.callTool("software-planning-tool", "update_todo_status", {
  todoId: todo1.id,
  isComplete: true
});

// Update goal progress
await client.callTool("software-planning-tool", "update_goal_progress", {
  goalId: "current",
  progress: 25
});
```

### 9. Export Data
```typescript
// Export all data for backup
const exportedData = await client.callTool("software-planning-tool", "export_data");
console.log("Exported data:", exportedData);
```

## Development 🔨

### Project Structure
```
software-planning-tool/
  ├── src/
  │   ├── index.ts        # Main server implementation
  │   ├── prompts.ts      # Planning prompts and templates
  │   ├── storage.ts      # Data persistence
  │   └── types.ts        # TypeScript type definitions
  ├── build/              # Compiled JavaScript
  ├── package.json
  └── tsconfig.json
```

### Building
```bash
pnpm run build
```

### Testing
Test all features using the MCP inspector:
```bash
pnpm run inspector
```

## License 📄

MIT

---

Made with ❤️ using the Model Context Protocol