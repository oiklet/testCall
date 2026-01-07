import * as db from './db';

export type ActivityAction = 'create' | 'update' | 'delete' | 'extend' | 'refund';
export type EntityType = 'member' | 'membership' | 'product' | 'instructor';

interface LogActivityParams {
  action: ActivityAction;
  entityType: EntityType;
  entityId: number;
  entityName?: string;
  changes?: Record<string, any>;
  performedBy?: string;
}

export async function logActivity(params: LogActivityParams) {
  try {
    const database = await db.getDb();
    if (!database) return;

    const { activityLogs } = await import('../drizzle/schema');
    
    await database.insert(activityLogs).values({
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      entityName: params.entityName || null,
      changes: params.changes ? JSON.stringify(params.changes) : null,
      performedBy: params.performedBy || 'system',
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
    // Don't throw error to avoid breaking main operations
  }
}
