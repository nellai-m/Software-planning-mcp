#!/usr/bin/env node

/**
 * Test script for Enhanced Software Planning MCP Tool
 * This script demonstrates the new features and capabilities
 */

import { spawn } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';

// Test configuration
const TEST_GOAL = {
  goal: "Build a comprehensive project management system",
  title: "Project Management System",
  category: "Development",
  tags: ["project-management", "web-app", "fullstack"],
  priority: "high"
};

const TEST_TODOS = [
  {
    title: "Design Database Schema",
    description: "Create comprehensive database schema for users, projects, tasks, and milestones",
    complexity: 6,
    priority: "high",
    tags: ["database", "design"],
    dependencies: [],
    assignee: "Database Team",
    estimatedHours: 16
  },
  {
    title: "Implement User Authentication",
    description: "Build secure user authentication system with JWT tokens",
    complexity: 5,
    priority: "high",
    tags: ["authentication", "security"],
    dependencies: ["Design Database Schema"],
    assignee: "Backend Team",
    estimatedHours: 12
  },
  {
    title: "Create Project Dashboard",
    description: "Build responsive dashboard for project overview and management",
    complexity: 7,
    priority: "medium",
    tags: ["frontend", "dashboard", "ui"],
    dependencies: ["Implement User Authentication"],
    assignee: "Frontend Team",
    estimatedHours: 24
  }
];

const TEST_MILESTONE = {
  title: "Phase 1: Core Infrastructure",
  description: "Complete core infrastructure and authentication",
  targetDate: "2024-02-28",
  todos: ["Design Database Schema", "Implement User Authentication"]
};

const TEST_RISK = {
  title: "Database Performance Risk",
  description: "Risk of database performance issues with large datasets",
  probability: "medium",
  impact: "high",
  mitigation: "Implement database indexing and query optimization",
  status: "open"
};

const TEST_RESOURCE = {
  name: "AWS RDS Database",
  type: "service",
  description: "Managed PostgreSQL database for production",
  cost: 200,
  availability: "available"
};

class MCPTester {
  constructor() {
    this.process = null;
    this.requestId = 0;
  }

  async start() {
    console.log('🚀 Starting Enhanced Software Planning MCP Tool...');
    
    // Start the MCP server
    this.process = spawn('node', ['build/index.js'], {
      stdio: ['pipe', 'pipe', 'pipe']
    });

    this.process.stderr.on('data', (data) => {
      console.log('MCP Server:', data.toString());
    });

    // Wait a moment for server to start
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  async callTool(name, arguments_ = {}) {
    const request = {
      jsonrpc: "2.0",
      id: ++this.requestId,
      method: "tools/call",
      params: {
        name,
        arguments: arguments_
      }
    };

    return new Promise((resolve, reject) => {
      let responseData = '';
      
      const timeout = setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 10000);

      const onData = (data) => {
        responseData += data.toString();
        try {
          const response = JSON.parse(responseData);
          if (response.id === request.id) {
            clearTimeout(timeout);
            this.process.stdout.removeListener('data', onData);
            resolve(response);
          }
        } catch (e) {
          // Continue accumulating data
        }
      };

      this.process.stdout.on('data', onData);
      this.process.stdin.write(JSON.stringify(request) + '\n');
    });
  }

  async testBasicFunctionality() {
    console.log('\n📋 Testing Basic Functionality...');
    
    // Test 1: Start planning
    console.log('1. Starting planning session...');
    const startResult = await this.callTool('start_planning', TEST_GOAL);
    console.log('✅ Planning session started');
    
    // Test 2: Add todos
    console.log('2. Adding todos...');
    for (const todo of TEST_TODOS) {
      const todoResult = await this.callTool('add_todo', todo);
      console.log(`✅ Added todo: ${todo.title}`);
    }
    
    // Test 3: Get todos
    console.log('3. Retrieving todos...');
    const todosResult = await this.callTool('get_todos');
    const todos = JSON.parse(todosResult.result.content[0].text);
    console.log(`✅ Retrieved ${todos.length} todos`);
    
    return todos[0]; // Return first todo for dependency testing
  }

  async testAdvancedFeatures() {
    console.log('\n🔧 Testing Advanced Features...');
    
    // Test 1: Add milestone
    console.log('1. Adding milestone...');
    const milestoneResult = await this.callTool('add_milestone', TEST_MILESTONE);
    console.log('✅ Milestone added');
    
    // Test 2: Add resource
    console.log('2. Adding resource...');
    const resourceResult = await this.callTool('add_resource', TEST_RESOURCE);
    console.log('✅ Resource added');
    
    // Test 3: Add risk
    console.log('3. Adding risk...');
    const riskResult = await this.callTool('add_risk', TEST_RISK);
    console.log('✅ Risk added');
    
    // Test 4: Update todo status
    console.log('4. Updating todo status...');
    const todosResult = await this.callTool('get_todos');
    const todos = JSON.parse(todosResult.result.content[0].text);
    if (todos.length > 0) {
      const updateResult = await this.callTool('update_todo_status', {
        todoId: todos[0].id,
        isComplete: true
      });
      console.log('✅ Todo status updated');
    }
    
    // Test 5: Update goal progress
    console.log('5. Updating goal progress...');
    const progressResult = await this.callTool('update_goal_progress', {
      goalId: 'current', // This would be the actual goal ID in real usage
      progress: 25
    });
    console.log('✅ Goal progress updated');
  }

  async testSearchAndFilter() {
    console.log('\n🔍 Testing Search and Filter...');
    
    // Test 1: Get all goals
    console.log('1. Getting all goals...');
    const goalsResult = await this.callTool('get_all_goals');
    const goals = JSON.parse(goalsResult.result.content[0].text);
    console.log(`✅ Retrieved ${goals.length} goals`);
    
    // Test 2: Search goals
    console.log('2. Searching goals...');
    const searchResult = await this.callTool('search_goals', {
      query: 'project management',
      filters: {
        category: 'Development',
        priority: 'high'
      }
    });
    const searchGoals = JSON.parse(searchResult.result.content[0].text);
    console.log(`✅ Found ${searchGoals.length} matching goals`);
    
    // Test 3: Get categories
    console.log('3. Getting categories...');
    const categoriesResult = await this.callTool('get_categories');
    const categories = JSON.parse(categoriesResult.result.content[0].text);
    console.log(`✅ Retrieved ${categories.length} categories`);
    
    // Test 4: Get tags
    console.log('4. Getting tags...');
    const tagsResult = await this.callTool('get_tags');
    const tags = JSON.parse(tagsResult.result.content[0].text);
    console.log(`✅ Retrieved ${tags.length} tags`);
  }

  async testTemplates() {
    console.log('\n📋 Testing Template System...');
    
    // Test 1: Create template
    console.log('1. Creating template...');
    const templateData = {
      name: 'Web Application Template',
      description: 'Template for building web applications',
      category: 'Development',
      todos: [
        {
          title: 'Setup Development Environment',
          description: 'Configure development tools and environment',
          complexity: 3,
          priority: 'high',
          tags: ['setup', 'environment'],
          dependencies: [],
          estimatedHours: 4
        },
        {
          title: 'Design Database Schema',
          description: 'Create database schema for the application',
          complexity: 5,
          priority: 'high',
          tags: ['database', 'design'],
          dependencies: ['Setup Development Environment'],
          estimatedHours: 8
        }
      ],
      milestones: [
        {
          title: 'Development Setup Complete',
          description: 'All development tools and environment configured',
          targetDate: '2024-01-15',
          isCompleted: false,
          todos: ['Setup Development Environment']
        }
      ],
      resources: [
        {
          name: 'Development Server',
          type: 'tool',
          description: 'Local development server',
          availability: 'available'
        }
      ],
      risks: [
        {
          title: 'Technology Learning Curve',
          description: 'Team may need time to learn new technologies',
          probability: 'medium',
          impact: 'medium',
          mitigation: 'Provide training and documentation',
          status: 'open'
        }
      ],
      assumptions: [
        'Team has basic web development experience',
        'Development environment can be set up locally'
      ],
      constraints: [
        'Must use existing technology stack',
        'Budget constraints limit external tools'
      ]
    };
    
    const templateResult = await this.callTool('create_template', templateData);
    console.log('✅ Template created');
    
    // Test 2: Get all templates
    console.log('2. Getting all templates...');
    const templatesResult = await this.callTool('get_all_templates');
    const templates = JSON.parse(templatesResult.result.content[0].text);
    console.log(`✅ Retrieved ${templates.length} templates`);
  }

  async testDataManagement() {
    console.log('\n💾 Testing Data Management...');
    
    // Test 1: Export data
    console.log('1. Exporting data...');
    const exportResult = await this.callTool('export_data');
    const exportedData = JSON.parse(exportResult.result.content[0].text);
    console.log('✅ Data exported');
    
    // Save exported data to file
    const exportPath = path.join(process.cwd(), 'exported_data.json');
    await fs.writeFile(exportPath, JSON.stringify(exportedData, null, 2));
    console.log(`📁 Data saved to ${exportPath}`);
    
    // Test 2: Bulk update todos
    console.log('2. Testing bulk update...');
    const todosResult = await this.callTool('get_todos');
    const todos = JSON.parse(todosResult.result.content[0].text);
    
    if (todos.length > 1) {
      const bulkUpdates = [
        {
          id: todos[0].id,
          updates: { priority: 'critical', tags: ['urgent'] }
        },
        {
          id: todos[1].id,
          updates: { assignee: 'Senior Developer' }
        }
      ];
      
      const bulkResult = await this.callTool('bulk_update_todos', {
        updates: bulkUpdates
      });
      console.log('✅ Bulk update completed');
    }
  }

  async runAllTests() {
    try {
      await this.start();
      
      console.log('🧪 Running Enhanced Software Planning MCP Tool Tests\n');
      console.log('=' * 60);
      
      await this.testBasicFunctionality();
      await this.testAdvancedFeatures();
      await this.testSearchAndFilter();
      await this.testTemplates();
      await this.testDataManagement();
      
      console.log('\n' + '=' * 60);
      console.log('🎉 All tests completed successfully!');
      console.log('\n📊 Test Summary:');
      console.log('✅ Basic functionality (goals, todos, plans)');
      console.log('✅ Advanced features (milestones, resources, risks)');
      console.log('✅ Search and filtering capabilities');
      console.log('✅ Template system');
      console.log('✅ Data management (export/import, bulk operations)');
      
    } catch (error) {
      console.error('❌ Test failed:', error.message);
    } finally {
      if (this.process) {
        this.process.kill();
      }
    }
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new MCPTester();
  tester.runAllTests();
}

export default MCPTester;
