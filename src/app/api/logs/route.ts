import { authenticateRequest, checkRole } from '../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { user, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['ADMIN']);
  if (roleError) return roleError;
  return Response.json(db.auditLogs);
}
