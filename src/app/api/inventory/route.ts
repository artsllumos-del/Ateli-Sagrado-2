import { authenticateRequest, checkRole, matchesTenant, saveDb, writeAuditLog } from '../../../lib/server/erp-backend';

export async function GET(request: Request) {
  const { tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '15', 10);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';

  let list = db.inventory.filter((i) => matchesTenant(i, tenantId));
  if (search) {
    const q = search.toLowerCase();
    list = list.filter((i) => (i.name || '').toLowerCase().includes(q) || (i.code || '').toLowerCase().includes(q));
  }
  if (category) {
    list = list.filter((i) => i.category === category);
  }

  const total = list.length;
  const paginated = list.slice((page - 1) * limit, page * limit);
  return Response.json({ data: paginated, page, limit, total, totalPages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['ADMIN']);
  if (roleError) return roleError;

  const body = await request.json().catch(() => ({}));
  const { name, category, code, description, supplier, unit, weightG, quantity, minQuantity, unitValue, calcMethod, notes } = body;
  if (!name || !code || unitValue === undefined || quantity === undefined) {
    return Response.json({ error: 'Validation', message: 'Nome, código, quantidade e preço unitário são obrigatórios.' }, { status: 400 });
  }

  const newItem = {
    id: 'm' + Date.now(),
    tenantId,
    name,
    category: category || 'Outros',
    code,
    description: description || '',
    supplier: supplier || '',
    unit: unit || 'unidade',
    weightG: Number(weightG) || 0,
    quantity: Number(quantity) || 0,
    minQuantity: Number(minQuantity) || 0,
    unitValue: Number(unitValue) || 0,
    calcMethod: calcMethod || 'fixed',
    notes: notes || '',
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  db.inventory.push(newItem);
  saveDb(db);
  writeAuditLog(db, user.email, 'Insumo adicionado', `Registrado insumo ${name} (${code}) na unidade ${tenantId}`);
  return Response.json(newItem, { status: 201 });
}
