import { authenticateRequest, checkRole, matchesTenant, saveDb, writeAuditLog } from '../../../lib/server/erp-backend';
import { getPlanById } from '../../../domain/billing/plans';
import { BillingService } from '../../../domain/billing/BillingService';

export async function GET(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  return Response.json(db.quotes.filter((q) => matchesTenant(q, tenantId)));
}

export async function POST(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  const orgSub = db.subscriptions.find((s) => s.organizationId === tenantId);
  const plan = getPlanById(orgSub?.planId || 'free_trial');

  if (BillingService.isSubscriptionExpired(orgSub)) {
    return Response.json(
      {
        error: 'Assinatura Expirada',
        message: 'Assinatura expirada. Seus dados continuam preservados. Algumas operações estão temporariamente limitadas. Renove sua assinatura para continuar operando.',
      },
      { status: 403 }
    );
  }

  const maxQuotes = plan.limits.maxQuotesPerMonth;
  if (maxQuotes !== -1 && maxQuotes < 9999) {
    const currentMonth = new Date().toISOString().substring(0, 7);
    const countThisMonth = db.quotes.filter(
      (q) => matchesTenant(q, tenantId) && (q.date || q.createdAt || '').startsWith(currentMonth)
    ).length;
    if (countThisMonth >= maxQuotes) {
      return Response.json(
        {
          error: 'Limite Mensal Atingido',
          message: `Limite mensal de orçamentos atingido (${countThisMonth}/${maxQuotes}). Para continuar operando sem interrupções, consulte os planos disponíveis.`,
        },
        { status: 429 }
      );
    }
  }

  const body = await request.json().catch(() => ({}));
  const { clientId, clientName, items, subtotal, discount, shipping, total, status, date } = body;
  const newQuote = {
    id: 'q' + Date.now(),
    tenantId,
    clientId,
    clientName,
    items: items || [],
    subtotal: Number(subtotal) || 0,
    discount: Number(discount) || 0,
    shipping: Number(shipping) || 0,
    total: Number(total) || 0,
    status: status || 'analysis',
    date: date || new Date().toISOString().split('T')[0],
    createdAt: new Date().toISOString(),
  };

  db.quotes.push(newQuote);
  saveDb(db);
  writeAuditLog(db, user.email, 'Orçamento gerado', `Criado orçamento para ${clientName} na unidade ${tenantId}`);
  return Response.json(newQuote, { status: 201 });
}
