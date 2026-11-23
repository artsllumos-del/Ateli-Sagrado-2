import { authenticateRequest, checkRole, saveDb, writeAuditLog } from '../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  return Response.json(db.settings);
}

export async function PUT(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['ADMIN']);
  if (roleError) return roleError;

  const body = await request.json().catch(() => ({}));
  db.settings = { ...db.settings, ...body };

  const activeTenantId = tenantId || user.activeTenantId || user.tenantId || 'tenant_atelie_sagrado';
  const tIdx = db.tenants.findIndex((t) => t.id === activeTenantId);
  if (tIdx !== -1) {
    if (body.nomeFantasia || body.companyName) {
      db.tenants[tIdx].name = body.nomeFantasia || body.companyName;
      db.tenants[tIdx].nomeFantasia = body.nomeFantasia || db.tenants[tIdx].nomeFantasia;
      db.tenants[tIdx].razaoSocial = body.razaoSocial || body.companyName || db.tenants[tIdx].razaoSocial;
    }
    if (body.cnpj) db.tenants[tIdx].document = body.cnpj;
    if (body.address) db.tenants[tIdx].address = body.address;
    if (body.phone) db.tenants[tIdx].phone = body.phone;
    if (body.email) db.tenants[tIdx].email = body.email;
    if (body.primaryColor) db.tenants[tIdx].primaryColor = body.primaryColor;
    db.tenants[tIdx].settings = { ...(db.tenants[tIdx].settings || {}), ...db.settings };
  }

  saveDb(db);
  writeAuditLog(db, user.email, 'Configurações de Sistema atualizadas', 'Identidade do ateliê e configurações monetárias/fiscais sincronizadas');
  return Response.json(db.settings);
}
