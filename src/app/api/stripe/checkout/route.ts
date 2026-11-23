import { createStripeCheckoutSession } from '../../../../lib/stripe/service';
import type { BillingCycle } from '../../../../domain/types/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const origin =
      request.headers.get('origin') ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:3000';

    const mode = body.mode === 'payment' ? 'payment' : 'subscription';
    const tenantId = String(body.tenantId || 'tenant_atelie_sagrado');

    const result = await createStripeCheckoutSession({
      mode,
      tenantId,
      customerEmail: body.customerEmail,
      customerName: body.customerName,
      billingCycle: (body.billingCycle as BillingCycle) || 'monthly',
      amountBrl: typeof body.amountBrl === 'number' ? body.amountBrl : undefined,
      description: body.description,
      receivableId: body.receivableId,
      orderId: body.orderId,
      successUrl: body.successUrl || `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: body.cancelUrl || `${origin}/?checkout=cancelled`,
    });

    return Response.json({ success: true, ...result });
  } catch (error) {
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Erro ao criar sessão de checkout Stripe.',
      },
      { status: 500 }
    );
  }
}
