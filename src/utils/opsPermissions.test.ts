import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_OPS_REQUESTS, INITIAL_OPS_SKUS } from '../data/opsSeedData';
import {
  ROLE_CAPABILITIES,
  applyApprovalDecision,
  resolveStockStatus,
} from './opsPermissions';

test('ROLE_CAPABILITIES enforces least-privilege permissions across Admin, Ops Manager, and Warehouse Staff', () => {
  assert.equal(ROLE_CAPABILITIES.admin.canViewFinancials, true);
  assert.equal(ROLE_CAPABILITIES.admin.canCreateEditSku, true);
  assert.equal(ROLE_CAPABILITIES.admin.canDeleteSku, true);
  assert.equal(ROLE_CAPABILITIES.admin.canApproveRequests, true);
  assert.equal(ROLE_CAPABILITIES.admin.canExportAudit, true);

  assert.equal(ROLE_CAPABILITIES.manager.canViewFinancials, true);
  assert.equal(ROLE_CAPABILITIES.manager.canCreateEditSku, true);
  assert.equal(ROLE_CAPABILITIES.manager.canDeleteSku, false);
  assert.equal(ROLE_CAPABILITIES.manager.canApproveRequests, true);

  assert.equal(ROLE_CAPABILITIES.staff.canViewFinancials, false);
  assert.equal(ROLE_CAPABILITIES.staff.canCreateEditSku, false);
  assert.equal(ROLE_CAPABILITIES.staff.canDeleteSku, false);
  assert.equal(ROLE_CAPABILITIES.staff.canApproveRequests, false);
  assert.equal(ROLE_CAPABILITIES.staff.canAdjustStock, true);
  assert.equal(ROLE_CAPABILITIES.staff.canExportAudit, false);
});

test('resolveStockStatus classifies out of stock, low stock, and healthy accurately', () => {
  assert.equal(resolveStockStatus(0, 30), 'out');
  assert.equal(resolveStockStatus(-2, 30), 'out');
  assert.equal(resolveStockStatus(30, 30), 'low');
  assert.equal(resolveStockStatus(15, 30), 'low');
  assert.equal(resolveStockStatus(31, 30), 'healthy');
});

test('applyApprovalDecision increments SKU stock on approve and enforces written reason on reject', () => {
  const pendingReq = INITIAL_OPS_REQUESTS.find((r) => r.status === 'pending')!;
  const beforeSku = INITIAL_OPS_SKUS.find((s) => s.id === pendingReq.skuId)!;

  // Rejecting without reason must throw
  assert.throws(() => {
    applyApprovalDecision({
      requests: INITIAL_OPS_REQUESTS,
      skus: INITIAL_OPS_SKUS,
      requestId: pendingReq.id,
      decision: 'rejected',
      reason: '   ',
      actorRole: 'manager',
    });
  }, /reason is required/i);

  // Staff cannot decide
  assert.throws(() => {
    applyApprovalDecision({
      requests: INITIAL_OPS_REQUESTS,
      skus: INITIAL_OPS_SKUS,
      requestId: pendingReq.id,
      decision: 'approved',
      reason: 'Looks fine',
      actorRole: 'staff',
    });
  }, /not permitted/i);

  // Manager approving adds quantity to matching SKU onHand and records AuditLog
  const approved = applyApprovalDecision({
    requests: INITIAL_OPS_REQUESTS,
    skus: INITIAL_OPS_SKUS,
    requestId: pendingReq.id,
    decision: 'approved',
    reason: 'Urgent port deployment confirmed.',
    actorRole: 'manager',
    timestamp: 'Dec 17, 2026 09:30',
  });

  const updatedReq = approved.requests.find((r) => r.id === pendingReq.id)!;
  const updatedSku = approved.skus.find((s) => s.id === pendingReq.skuId)!;
  assert.equal(updatedReq.status, 'approved');
  assert.equal(updatedReq.decisionReason, 'Urgent port deployment confirmed.');
  assert.equal(updatedSku.onHand, beforeSku.onHand + pendingReq.quantity);
  assert.equal(approved.auditEntry.action, 'Restock Approved');

  // Re-deciding an already decided request throws
  assert.throws(() => {
    applyApprovalDecision({
      requests: approved.requests,
      skus: approved.skus,
      requestId: pendingReq.id,
      decision: 'rejected',
      reason: 'Changed mind',
      actorRole: 'admin',
    });
  }, /already been decided/i);
});
