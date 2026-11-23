import crypto from 'crypto';
import { getDb, saveDb, writeAuditLog } from '../../../../lib/server/erp-backend';

export async function POST(request: Request) {
  const { email } = await request.json().catch(() => ({}));
  if (!email || typeof email !== 'string') {
    return Response.json({ error: 'Bad Request', message: 'E-mail é obrigatório para recuperação de senha.' }, { status: 400 });
  }

  const db = getDb();
  const cleanEmail = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
  const resetCode = 'REC-' + crypto.randomBytes(3).toString('hex').toUpperCase();
  const expiresAt = Date.now() + 15 * 60 * 1000;

  db.passwordResetTokens = db.passwordResetTokens.filter((t) => t.email.toLowerCase() !== cleanEmail);
  if (user) {
    db.passwordResetTokens.push({ email: cleanEmail, userId: user.id, token: resetCode, expiresAt, used: false });
    saveDb(db);
    writeAuditLog(db, cleanEmail, 'Recuperação Solicitada', 'Código de recuperação de senha gerado com validade de 15 minutos.');
  }

  return Response.json({
    success: true,
    message: `Se o e-mail ${cleanEmail} estiver cadastrado no Ateliê Sagrado, as instruções e o código de recuperação foram gerados.`,
    resetCode,
  });
}
