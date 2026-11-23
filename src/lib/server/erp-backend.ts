import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'ateliesagradosecuritykey2026_32';
const JWT_SECRET = process.env.JWT_SECRET || 'atelie-sagrado-super-secret-key-2026';
const IV_LENGTH = 16;

export interface ErpDatabaseSchema {
  tenants: any[];
  subscriptions: any[];
  ateliers: any[];
  users: any[];
  clients: any[];
  inventory: any[];
  products: any[];
  quotes: any[];
  orders: any[];
  productionTasks: any[];
  transactions: any[];
  settings: any;
  notifications: any[];
  auditLogs: any[];
  passwordResetTokens: any[];
  payables: any[];
  receivables: any[];
  paymentCharges: any[];
  paymentConfig: {
    enabled: boolean;
    gateway: string;
    pixKey: string;
    autoReconcile: boolean;
    sandbox: boolean;
  };
}

export interface RequestUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: string;
  isAdmin?: boolean;
  isOwner?: boolean;
  tenantId?: string;
  activeTenantId?: string;
  tenants?: any[];
}

export function encryptField(text: string): string {
  try {
    if (!text || typeof text !== 'string') return text || '';
    const iv = crypto.randomBytes(IV_LENGTH);
    const keyBuffer = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
    const cipher = crypto.createCipheriv('aes-256-cbc', keyBuffer, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch {
    return text || '';
  }
}

export function decryptField(text: string): string {
  try {
    if (!text || typeof text !== 'string' || !text.includes(':')) return text || '';
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift()!, 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const keyBuffer = crypto.createHash('sha256').update(ENCRYPTION_KEY).digest();
    const decipher = crypto.createDecipheriv('aes-256-cbc', keyBuffer, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch {
    return text || '';
  }
}

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'atelie-salt-2026').digest('hex');
}

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

export function signJwt(payload: Record<string, any>, expiresInSeconds = 3600): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const fullPayload = { ...payload, exp };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
  const signatureInput = `${encodedHeader}.${encodedPayload}`;

  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signatureInput)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  return `${signatureInput}.${signature}`;
}

export function verifyJwt(token: string): any | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signature] = parts;
    const signatureInput = `${headerB64}.${payloadB64}`;

    const expectedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(signatureInput)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function createDefaultDatabase(): ErpDatabaseSchema {
  return {
    tenants: [
      {
        id: 'tenant_atelie_sagrado',
        name: 'Ateliê Sagrado',
        slug: 'matriz',
        document: '12.345.678/0001-90',
        razaoSocial: 'Ateliê Sagrado Arte Sacra LTDA',
        nomeFantasia: 'Ateliê Sagrado',
        email: 'contato@ateliesagrado.com.br',
        phone: '(11) 98765-4321',
        address: 'Rua das Flores, 120 - Centro, São Paulo/SP',
        primaryColor: '#D4AF37',
        planId: 'professional',
        status: 'active',
        ownerId: 'u1',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    users: [
      {
        id: 'u1',
        username: 'admin',
        name: 'Administrador Titular',
        email: 'admin@atelie.com',
        password: hashPassword('123456'),
        role: 'ADMIN',
        tenantId: 'tenant_atelie_sagrado',
        photo: '',
        preferences: { theme: 'light', language: 'pt-BR' },
        createdAt: new Date().toISOString(),
      },
    ],
    clients: [],
    inventory: [],
    products: [],
    quotes: [],
    orders: [],
    productionTasks: [],
    transactions: [],
    settings: {
      companyName: 'Ateliê Sagrado',
      logo: '📿',
      cnpj: '12.345.678/0001-90',
      phone: '(11) 98765-4321',
      address: 'Rua das Rosas, 108, Bairro das Graças - São Paulo/SP',
      defaultMarginPercent: 120,
      indirectCosts: 5.5,
      laborHourlyRate: 25.0,
      theme: 'light',
      language: 'pt-BR',
      notificationsEnabled: true,
    },
    notifications: [],
    auditLogs: [
      {
        id: 'l1',
        user: 'admin@atelie.com',
        action: 'Sistema Inicializado',
        timestamp: new Date().toISOString(),
        details: 'Ateliê Sagrado ERP inicializado em Next.js 14 App Router.',
      },
    ],
    payables: [],
    receivables: [],
    paymentCharges: [],
    paymentConfig: {
      enabled: false,
      gateway: 'pix_bacen',
      pixKey: 'pix@ateliesagrado.com.br',
      autoReconcile: true,
      sandbox: true,
    },
    subscriptions: [],
    ateliers: [
      {
        id: 'atl_matriz',
        organizationId: 'tenant_atelie_sagrado',
        name: 'Bancada Central de Montagem',
        code: 'ATL-01',
        operatorIds: ['u1'],
        isActive: true,
        notes: 'Unidade principal de confecção',
        createdAt: new Date().toISOString(),
      },
    ],
    passwordResetTokens: [],
  };
}

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): ErpDatabaseSchema {
  ensureDirectories();
  let db: ErpDatabaseSchema;

  if (fs.existsSync(DB_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch {
      db = createDefaultDatabase();
      saveDb(db);
    }
  } else {
    db = createDefaultDatabase();
    saveDb(db);
  }

  db.tenants = db.tenants || [];
  db.subscriptions = db.subscriptions || [];
  db.ateliers = db.ateliers || [];
  db.users = db.users || [];
  db.clients = db.clients || [];
  db.inventory = db.inventory || [];
  db.products = db.products || [];
  db.quotes = db.quotes || [];
  db.orders = db.orders || [];
  db.productionTasks = db.productionTasks || [];
  db.transactions = db.transactions || [];
  db.notifications = db.notifications || [];
  db.auditLogs = db.auditLogs || [];
  db.passwordResetTokens = db.passwordResetTokens || [];
  db.payables = db.payables || [];
  db.receivables = db.receivables || [];
  db.paymentCharges = db.paymentCharges || [];
  if (!db.paymentConfig) {
    db.paymentConfig = {
      enabled: false,
      gateway: 'pix_bacen',
      pixKey: 'pix@ateliesagrado.com.br',
      autoReconcile: true,
      sandbox: true,
    };
  }
  return db;
}

export function saveDb(db: ErpDatabaseSchema): void {
  ensureDirectories();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

export function matchesTenant(item: any, tenantId: string): boolean {
  if (!item) return false;
  const itemTenant = item.tenantId || item.organizationId;
  if (!itemTenant) {
    return tenantId === 'tenant_atelie_sagrado';
  }
  return itemTenant === tenantId;
}

export function writeAuditLog(db: ErpDatabaseSchema, user: string, action: string, details: string) {
  const newLog = {
    id: 'l' + Date.now() + Math.random().toString(36).substring(2, 6),
    user,
    action,
    timestamp: new Date().toISOString(),
    details,
  };
  db.auditLogs.unshift(newLog);
  if (db.auditLogs.length > 1000) db.auditLogs.pop();
  saveDb(db);
}

export function authenticateRequest(request: Request): {
  user: RequestUser;
  tenantId: string;
  db: ErpDatabaseSchema;
  errorResponse?: Response;
} {
  const db = getDb();
  const authHeader = request.headers.get('authorization');
  const token = authHeader && authHeader.split(' ')[1];

  let user: any = null;
  if (token) {
    user = verifyJwt(token);
  }

  const headerTenant = request.headers.get('x-tenant-id') || '';

  if (!user) {
    const userEmail = request.headers.get('x-user-email') || '';
    const userId = request.headers.get('x-user-id') || '';

    if (userEmail || userId) {
      user = db.users.find(
        (u: any) =>
          (userEmail && u.email && u.email.toLowerCase() === userEmail.toLowerCase()) ||
          (userId && u.id === userId)
      );
    }

    if (!user) {
      const tenantUsers = db.users.filter((u: any) =>
        matchesTenant(u, headerTenant || 'tenant_atelie_sagrado')
      );
      user =
        tenantUsers.find((u: any) => (u.role || '').toUpperCase() === 'ADMIN') ||
        db.users.find((u: any) => (u.role || '').toUpperCase() === 'ADMIN') ||
        db.users[0];
    }

    if (!user) {
      user = {
        id: 'user_artesao_admin',
        name: 'Mestre Artesão',
        email: 'artesao@ateliesagrado.com.br',
        role: 'ADMIN',
        isAdmin: true,
        isOwner: true,
        activeTenantId: headerTenant || 'tenant_atelie_sagrado',
      };
    }
  }

  const userTenant = user.activeTenantId || user.tenantId || 'tenant_atelie_sagrado';
  const allowedTenants = [userTenant, ...(user.tenants || []).map((t: any) => t.tenantId)].filter(Boolean);

  let tenantId = userTenant;
  if (headerTenant && headerTenant !== userTenant) {
    if (!allowedTenants.includes(headerTenant)) {
      if ((user.role || '').toUpperCase() === 'ADMIN' || user.isAdmin || user.isOwner) {
        tenantId = headerTenant;
      } else {
        return {
          user,
          tenantId: userTenant,
          db,
          errorResponse: Response.json(
            {
              error: 'Isolamento Multi-Tenant',
              message: 'Acesso negado: Você não possui autorização para acessar os dados de outra organização.',
            },
            { status: 403 }
          ),
        };
      }
    } else {
      tenantId = headerTenant;
    }
  }

  return { user, tenantId, db };
}

export function checkRole(user: RequestUser | undefined, roles: string[]): Response | null {
  if (!user) {
    return Response.json({ error: 'Não autorizado', message: 'Acesso não autenticado.' }, { status: 401 });
  }

  const currentRole = (user.role || '').toUpperCase();
  const normalizedRequired = roles.map((r) => r.toUpperCase());

  if (currentRole === 'ADMIN' || currentRole === 'ADMINISTRADOR' || currentRole === 'SUPER_ADMIN') {
    return null;
  }

  const roleMatches = normalizedRequired.some((reqRole) => {
    if (currentRole === reqRole) return true;
    if (reqRole === 'VENDEDOR' && (currentRole === 'COMERCIAL' || currentRole === 'ATENDIMENTO')) return true;
    if (
      reqRole === 'PRODUÇÃO' &&
      (currentRole === 'PRODUCAO' || currentRole === 'ARTESÃO' || currentRole === 'ARTESAO' || currentRole === 'FABRICA')
    )
      return true;
    if (reqRole === 'ESTOQUISTA' && (currentRole === 'ALMOXARIFE' || currentRole === 'ESTOQUE')) return true;
    return false;
  });

  if (roleMatches) return null;

  return Response.json(
    {
      error: 'Permissão Insuficiente',
      message: `Esta operação requer o cargo de: ${roles.join(', ')}. Cargo atual: ${user.role}`,
    },
    { status: 403 }
  );
}
