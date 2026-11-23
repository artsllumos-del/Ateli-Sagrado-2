import { authenticateRequest, checkRole, saveDb, writeAuditLog } from '../../../../lib/server/erp-backend';

export async function POST(request: Request) {
  const { user, tenantId, db, errorResponse } = authenticateRequest(request);
  if (errorResponse) return errorResponse;
  const roleError = checkRole(user, ['VENDEDOR', 'ADMIN']);
  if (roleError) return roleError;

  const { fileType, fileContent } = await request.json().catch(() => ({}));
  if (!fileType || !fileContent) {
    return Response.json({ error: 'Bad Request', message: 'Dados de importação incompletos.' }, { status: 400 });
  }

  const importedTransactions: any[] = [];

  try {
    const contentStr = Buffer.from(fileContent, 'base64').toString('utf8');
    if (fileType === 'ofx') {
      const transactionBlocks = contentStr.split('<STMTTRN>');
      transactionBlocks.shift();
      transactionBlocks.forEach((block) => {
        const dateMatch = block.match(/<DTPOSTED>(\d{8})/);
        const amountMatch = block.match(/<TRNAMT>([0-9.-]+)/);
        const memoMatch = block.match(/<MEMO>(.*)/) || block.match(/<NAME>(.*)/);

        if (amountMatch && memoMatch) {
          const rawAmount = parseFloat(amountMatch[1].trim());
          const memo = memoMatch[1].trim();
          let parsedDate = new Date().toISOString().split('T')[0];
          if (dateMatch) {
            const dStr = dateMatch[1].trim();
            parsedDate = `${dStr.substring(0, 4)}-${dStr.substring(4, 6)}-${dStr.substring(6, 8)}`;
          }
          importedTransactions.push({
            id: 'imp_' + Math.random().toString(36).substring(2, 8),
            tenantId,
            type: rawAmount < 0 ? 'expense' : 'income',
            category: rawAmount < 0 ? 'Compra de Insumo (Extrato)' : 'Venda Geral (Extrato)',
            contactName: memo || 'Contato Não Identificado',
            value: Math.abs(rawAmount),
            date: parsedDate,
            paymentMethod: 'bank_slip',
            notes: 'Importado via Extrato OFX',
          });
        }
      });
    } else if (fileType === 'csv' || fileType === 'xlsx') {
      const lines = contentStr.split('\n');
      lines.forEach((line, index) => {
        if (index === 0 || !line.trim()) return;
        const columns = line.split(/[;,]/);
        if (columns.length >= 3) {
          const rawDate = columns[0].trim();
          const description = columns[1].trim();
          const rawVal = parseFloat(columns[2].trim().replace(/[R$\s]/g, '').replace(',', '.'));
          if (!isNaN(rawVal)) {
            let formattedDate = rawDate;
            if (rawDate.includes('/')) {
              const [day, month, year] = rawDate.split('/');
              formattedDate = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            }
            importedTransactions.push({
              id: 'imp_' + Math.random().toString(36).substring(2, 8),
              tenantId,
              type: rawVal < 0 ? 'expense' : 'income',
              category: rawVal < 0 ? 'Insumos (CSV)' : 'Vendas (CSV)',
              contactName: description || 'Importado',
              value: Math.abs(rawVal),
              date: formattedDate,
              paymentMethod: 'pix',
              notes: 'Importação de Extrato CSV',
            });
          }
        }
      });
    }

    importedTransactions.forEach((t) => {
      db.transactions.unshift({
        id: 'tr_imp_' + Date.now() + Math.random().toString(36).substring(2, 5),
        tenantId,
        type: t.type,
        category: t.category,
        contactName: t.contactName,
        value: t.value,
        date: t.date,
        paymentMethod: t.paymentMethod,
        notes: t.notes,
        createdAt: new Date().toISOString(),
      });
    });

    saveDb(db);
    writeAuditLog(db, user.email, 'Importação financeira concluída', `Importados ${importedTransactions.length} lançamentos na unidade ${tenantId}`);
    return Response.json({ success: true, count: importedTransactions.length, data: importedTransactions });
  } catch {
    return Response.json({ error: 'ImportError', message: 'Ocorreu um erro ao processar o extrato. Verifique a codificação.' }, { status: 500 });
  }
}
