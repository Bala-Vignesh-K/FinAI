import { createClient } from '@/lib/supabase/client';

export interface NotificationData {
  title: string;
  body: string;
  type?: string;
  data?: Record<string, any>;
}

export class NotificationService {
  private static instance: NotificationService;
  private supabase = createClient();

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Send notification to a specific user
   */
  async sendToUser(userId: string, notification: NotificationData): Promise<boolean> {
    try {
      const response = await fetch('/api/push-notifications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          ...notification,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending notification:', error);
      return false;
    }
  }

  /**
   * Send notification to current user
   */
  async sendToCurrentUser(notification: NotificationData): Promise<boolean> {
    try {
      const { data: { user } } = await this.supabase.auth.getUser();
      
      if (!user) {
        console.error('No authenticated user found');
        return false;
      }

      return this.sendToUser(user.id, notification);
    } catch (error) {
      console.error('Error getting current user:', error);
      return false;
    }
  }

  /**
   * Send notification to multiple users
   */
  async sendToMultipleUsers(userIds: string[], notification: NotificationData): Promise<boolean> {
    const results = await Promise.all(
      userIds.map(userId => this.sendToUser(userId, notification))
    );

    return results.every(result => result);
  }

  /**
   * Send expense-related notifications
   */
  async notifyExpenseAdded(expenseData: {
    amount: number;
    category: string;
    description: string;
    userId: string;
  }): Promise<boolean> {
    return this.sendToUser(expenseData.userId, {
      title: 'New Expense Added',
      body: `$${expenseData.amount} for ${expenseData.category} - ${expenseData.description}`,
      type: 'expense_added',
      data: {
        amount: expenseData.amount,
        category: expenseData.category,
        description: expenseData.description,
      },
    });
  }

  /**
   * Send goal-related notifications
   */
  async notifyGoalProgress(goalData: {
    goalName: string;
    progress: number;
    target: number;
    userId: string;
  }): Promise<boolean> {
    const percentage = Math.round((goalData.progress / goalData.target) * 100);
    
    return this.sendToUser(goalData.userId, {
      title: 'Goal Progress Update',
      body: `${goalData.goalName}: ${percentage}% complete ($${goalData.progress}/${goalData.target})`,
      type: 'goal_progress',
      data: {
        goalName: goalData.goalName,
        progress: goalData.progress,
        target: goalData.target,
        percentage,
      },
    });
  }

  /**
   * Send split expense notifications
   */
  async notifySplitExpense(splitData: {
    amount: number;
    description: string;
    splitWith: string[];
    userId: string;
  }): Promise<boolean> {
    return this.sendToUser(splitData.userId, {
      title: 'Split Expense Created',
      body: `$${splitData.amount} split with ${splitData.splitWith.length} people - ${splitData.description}`,
      type: 'split_expense',
      data: {
        amount: splitData.amount,
        description: splitData.description,
        splitWith: splitData.splitWith,
      },
    });
  }

  /**
   * Send budget alert notifications
   */
  async notifyBudgetAlert(budgetData: {
    category: string;
    spent: number;
    budget: number;
    percentage: number;
    userId: string;
  }): Promise<boolean> {
    return this.sendToUser(budgetData.userId, {
      title: 'Budget Alert',
      body: `${budgetData.category} budget: ${budgetData.percentage}% used ($${budgetData.spent}/${budgetData.budget})`,
      type: 'budget_alert',
      data: {
        category: budgetData.category,
        spent: budgetData.spent,
        budget: budgetData.budget,
        percentage: budgetData.percentage,
      },
    });
  }
}

// Export singleton instance
export const notificationService = NotificationService.getInstance();
