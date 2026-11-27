import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { WorkflowsPage } from '../WorkflowsPage.jsx';
import * as api from '../../../services/api.js';

vi.mock('../../../services/api.js', async () => {
  const actual = await vi.importActual('../../../services/api.js');
  return {
    ...actual,
    fetchWorkflowSummary: vi.fn(),
    fetchWorkflowDefinitions: vi.fn(),
    fetchWorkflowInstances: vi.fn(),
    fetchMyWorkflowTasks: vi.fn(),
    approveWorkflowTask: vi.fn(),
    rejectWorkflowTask: vi.fn(),
    requestChangesWorkflowTask: vi.fn()
  };
});

describe('Module 20 — Workflow UI', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchWorkflowSummary.mockResolvedValue({
      data: {
        totalInstances: 2,
        runningInstances: 1,
        completedInstances: 1,
        failedInstances: 0,
        pendingTasks: 1,
        overdueTasks: 0
      }
    });
    api.fetchWorkflowDefinitions.mockResolvedValue({
      data: [
        {
          id: 'def-1',
          code: 'credit_note_approval',
          name: 'Credit Note Dual-Control Approval',
          domain: 'credit_notes',
          version: 1,
          isActive: true,
          steps: [{ stepKey: 'finance_review', stepName: 'Finance Manager Review' }]
        }
      ]
    });
    api.fetchWorkflowInstances.mockResolvedValue({
      data: [
        {
          id: 'inst-1',
          definitionCode: 'credit_note_approval',
          definitionVersion: 1,
          entityType: 'credit_note',
          entityId: 'CN-Namma-001',
          status: 'running',
          tasks: [{ id: 'task-1', stepName: 'Finance Manager Review', status: 'pending' }]
        }
      ]
    });
    api.fetchMyWorkflowTasks.mockResolvedValue({
      data: [
        {
          id: 'task-1',
          stepKey: 'finance_review',
          stepName: 'Finance Manager Review',
          assignedRole: 'finance_manager',
          status: 'pending',
          instance: {
            definitionCode: 'credit_note_approval',
            entityType: 'credit_note',
            entityId: 'CN-Namma-001',
            contextPayload: {
              customerName: 'Namma Industrial Supplies',
              requestedBy: 'Kavya Hegde',
              amount: '75000.00'
            }
          }
        }
      ]
    });
    api.approveWorkflowTask.mockResolvedValue({ data: { id: 'inst-1', status: 'completed' } });
  });

  it('renders pending tasks and allows approving a Karnataka credit note workflow', async () => {
    render(<WorkflowsPage token="tok-raghav" organizationId="org-ka-1" />);

    expect(await screen.findByText('Finance Manager Review')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /review & decide/i }));

    expect(await screen.findByText('Namma Industrial Supplies')).toBeInTheDocument();
    expect(screen.getByText('Kavya Hegde')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/decision comment/i), {
      target: { value: 'Verified by Raghavendra Gowda' }
    });
    fireEvent.click(screen.getByRole('button', { name: /^approve$/i }));

    await waitFor(() => {
      expect(api.approveWorkflowTask).toHaveBeenCalledWith(
        'task-1',
        'Verified by Raghavendra Gowda',
        'tok-raghav',
        'org-ka-1'
      );
    });
  });

  it('switches to Definitions tab and displays versioned system workflows', async () => {
    render(<WorkflowsPage token="tok-raghav" organizationId="org-ka-1" />);

    expect(await screen.findByText('Finance Manager Review')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /definitions/i }));

    expect(await screen.findByText('Credit Note Dual-Control Approval')).toBeInTheDocument();
  });
});
