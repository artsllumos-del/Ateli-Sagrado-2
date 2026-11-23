import { authenticateRequest, checkRole, matchesTenant, saveDb, writeAuditLog } from '../../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  return Response.json(db.receivables.filter((r) => matchesTenant(r, tenantId)));
}

export async function POST(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  const { description, clientName, clientId, orderId, orderNumber, category, issueDate, dueDate, amount, totalInstallments, notes } =
    await request.json().catch(() => ({}));
  if (!description || !clientName || !amount) {
    return Response.json({ error: 'Validation', message: 'Descrição, cliente e valor são obrigatórios.' }, { status: 400 });
  }

  const installmentsCount = Math.max(1, Number(totalInstallments) || 1);
  const totalAmount = Number(amount);
  const installmentAmount = Math.round((totalAmount / installmentsCount) * 100) / 100;
  const created: any[] = [];
  const baseDate = new Date(dueDate || issueDate || new Date());

  for (let i = 1; i <= installmentsCount; i++) {
    const instDueDate = new Date(baseDate);
    instDueDate.setMonth(instDueDate.getMonth() + (i - 1));
    const instId = 'rec_' + Date.now() + '_' + i;
    const inst = {
      id: instId,
      tenantId,
      description: installmentsCount > 1 ? `${description} (${i}/${installmentsCount})` : description,
      clientName,
      clientId,
      orderId,
      orderNumber,
      category: category || 'Venda',
      issueDate: issueDate || new Date().toISOString().split('T')[0],
      dueDate: instDueDate.toISOString().split('T')[0],
      amount: i === installmentsCount ? Number((totalAmount - installmentAmount * (installmentsCount - 1)).toFixed(2)) : installmentAmount,
      receivedAmount: 0,
      installmentNumber: i,
      totalInstallments: installmentsCount,
      status: 'pending',
      paymentLink: `https://pay.ateliesagrado.com/c/${instId}`,
      notes: notes || '',
      createdAt: new Date().toISOString(),
    };
    db.receivables.push(inst);
    created.push(inst);
  }

  saveDb(db);
  writeAuditLog(db, user.email, 'Conta a Receber criada', `${description} - ${installmentsCount} parcelas na unidade ${tenantId}`);
  return Response.json(created, { status: 201 });
}
