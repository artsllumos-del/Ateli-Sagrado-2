import { authenticateRequest, checkRole, saveDb, writeAuditLog } from '../../../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  return Response.json(db.paymentConfig);
}

export async function PUT(request: Request) {
  const { user, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['ADMIN']);
  if (roleError) return roleError;

  const body = await request.json().catch(() => ({}));
  db.paymentConfig = { ...db.paymentConfig, ...body };
  saveDb(db);
  writeAuditLog(db, user.email, 'Gateway Configurado', `Atualizada integração: ${db.paymentConfig.gateway}`);
  return Response.json(db.paymentConfig);
}
