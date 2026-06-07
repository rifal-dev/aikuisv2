import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import midtransClient from 'midtrans-client';

// Inisialisasi Snap Client
let snap = new midtransClient.Snap({
  isProduction: false,
  serverKey: process.env.MIDTRANS_SERVER_KEY || 'SB-Mid-server-YOUR_SERVER_KEY_HERE',
  clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || 'SB-Mid-client-YOUR_CLIENT_KEY_HERE'
});

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await adminAuth.verifyIdToken(token);
    const userId = decodedToken.uid;

    const body = await req.json();
    const { packageId, price, coins, packageName } = body;

    if (!packageId || !price || !coins) {
      return NextResponse.json({ error: 'Data paket tidak lengkap' }, { status: 400 });
    }

    const userDoc = await adminDb.collection('users').doc(userId).get();
    const userData = userDoc.data();
    if (!userData) {
      return NextResponse.json({ error: 'User tidak ditemukan' }, { status: 404 });
    }

    const orderId = `AIKUIS-${userId}-${Date.now()}`;

    const parameters = {
      transaction_details: {
        order_id: orderId,
        gross_amount: price
      },
      customer_details: {
        first_name: userData.displayName || 'User',
        email: userData.email || ''
      },
      item_details: [{
        id: packageId,
        price: price,
        quantity: 1,
        name: `${packageName} (${coins} Koin Premium)`
      }],
      custom_field1: userId,
      custom_field2: coins.toString(),
    };

    const transaction = await snap.createTransaction(parameters);
    
    // Simpan history order ke firestore dengan status pending
    await adminDb.collection('orders').doc(orderId).set({
      userId,
      packageId,
      packageName,
      price,
      coins,
      status: 'pending',
      createdAt: new Date(),
      transactionToken: transaction.token
    });

    return NextResponse.json({ token: transaction.token, orderId });

  } catch (error: any) {
    console.error('Error generating Midtrans Token:', error);
    return NextResponse.json({ error: error.message || 'Terjadi kesalahan' }, { status: 500 });
  }
}
