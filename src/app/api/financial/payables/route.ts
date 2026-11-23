import { authenticateRequest, checkRole, matchesTenant, saveDb, writeAuditLog } from '../../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  return Response.json(db.payables.filter((p) => matchesTenant(p, tenantId)));
}

export async function POST(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  const { description, supplierName, category, issueDate, dueDate, amount, totalInstallments, notes, barcode, pixKey } =
    await request.json().catch(() => ({}));
  if (!description || !supplierName || !amount) {
    return Response.json({ error: 'Validation', message: 'Descrição, fornecedor e valor são obrigatórios.' }, { status: 400 });
  }

  const installmentsCount = Math.max(1, Number(totalInstallments) || 1);
  const totalAmount = Number(amount);
  const installmentAmount = Math.round((totalAmount / installmentsCount) * 100) / 100;
  const created: any[] = [];
  const baseDate = new Date(dueDate || issueDate || new Date());

  for (let i = 1; i <= installmentsCount; i++) {
    const instDueDate = new Date(baseDate);
    instDueDate.setMonth(instDueDate.getMonth() + (i - 1));
    const inst = {
      id: 'pay_' + Date.now() + '_' + i,
      tenantId,
      description: installmentsCount > 1 ? `${description} (${i}/${installmentsCount})` : description,
      supplierName,
      category: category || 'Compra de Materiais',
      issueDate: issueDate || new Date().toISOString().split('T')[0],
      dueDate: instDueDate.toISOString().split('T')[0],
      amount: i === installmentsCount ? Number((totalAmount - installmentAmount * (installmentsCount - 1)).toFixed(2)) : installmentAmount,
      paidAmount: 0,
      installmentNumber: i,
      totalInstallments: installmentsCount,
      status: 'pending',
      barcode: barcode || '',
      pixKey: pixKey || '',
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };
    db.payables.push(inst);
    created.push(inst);
  }

  saveDb(db);
  writeAuditLog(db, user.email, 'Conta a Pagar criada', `${description} - ${installmentsCount} parcelas na unidade ${tenantId}`);
  return Response.json(created, { status: 201 });
}
