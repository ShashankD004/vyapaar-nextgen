import { CaseRepository } from '../repositories/case.repository.js';
import { TaskRepository } from '../repositories/task.repository.js';
import { PromiseRepository } from '../repositories/promise.repository.js';
import { DisputeRepository } from '../repositories/dispute.repository.js';
import { AgingService } from './aging.service.js';
import { PRIORITIES } from '../constants/collections.constants.js';

export class DashboardService {
  static async getSummary(organizationId, asOfDate = new Date(), token = null) {
    // 1. Receivables aging breakdown
    const agingReport = await AgingService.getAgingReport(organizationId, asOfDate, token);

    // 2. Collection Cases stats
    const { cases } = await CaseRepository.listCases(organizationId, {}, { limit: 1000 });
    const openCases = cases.filter((c) => !['resolved', 'closed'].includes(c.case_status));
    const criticalCases = openCases.filter((c) => c.priority === PRIORITIES.CRITICAL);
    const highCases = openCases.filter((c) => c.priority === PRIORITIES.HIGH);
    const unassignedCases = openCases.filter((c) => !c.assigned_collector_id);

    // 3. Task Stats
    const { tasks: overdueTasks } = await TaskRepository.listTasks(organizationId, { overdue: true }, { limit: 500 });
    const { tasks: dueTodayTasks } = await TaskRepository.listTasks(organizationId, { dueToday: true }, { limit: 500 });

    // 4. Promise Stats
    const { promises: upcomingPromises } = await PromiseRepository.listPromises(organizationId, { upcoming: true }, { limit: 500 });
    const { promises: dueTodayPromises } = await PromiseRepository.listPromises(organizationId, { dueToday: true }, { limit: 500 });
    const { promises: brokenPromises } = await PromiseRepository.listPromises(organizationId, { broken: true }, { limit: 500 });

    // 5. Active Disputes
    const { disputes: activeDisputes } = await DisputeRepository.listDisputes(
      organizationId,
      { status: 'open' },
      { limit: 500 }
    );

    return {
      asOfDate: (asOfDate instanceof Date ? asOfDate : new Date(asOfDate)).toISOString(),
      aging: agingReport,
      kpis: {
        totalOpenCases: openCases.length,
        criticalCasesCount: criticalCases.length,
        highPriorityCasesCount: highCases.length,
        unassignedCasesCount: unassignedCases.length,
        overdueTasksCount: overdueTasks.length,
        tasksDueTodayCount: dueTodayTasks.length,
        promisesDueTodayCount: dueTodayPromises.length,
        upcomingPromisesCount: upcomingPromises.length,
        brokenPromisesCount: brokenPromises.length,
        activeDisputesCount: activeDisputes.length
      },
      recentCases: openCases.slice(0, 10),
      promisesDueToday: dueTodayPromises.slice(0, 10),
      overdueTasks: overdueTasks.slice(0, 10)
    };
  }
}
