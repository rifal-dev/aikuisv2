import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import midtransClient from 'midtrans-client';
import { FieldValue } from 'firebase-admin/firestore';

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
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'Order ID tidak valid' }, { status: 400 });
    }

    const orderRef = adminDb.collection('orders').doc(orderId);
    const orderDoc = await orderRef.get();

    if (!orderDoc.exists) {
      return NextResponse.json({ error: 'Order tidak ditemukan' }, { status: 404 });
    }

    const orderData = orderDoc.data();
    if (orderData?.userId !== userId) {
      return NextResponse.json({ error: 'Unauthorized order' }, { status: 403 });
    }

    if (orderData?.status === 'success') {
      return NextResponse.json({ message: 'Order sudah berhasil diproses sebelumnya' });
    }

    // Verifikasi ke Midtrans
    const statusResponse = await snap.transaction.status(orderId);
    const transactionStatus = statusResponse.transaction_status;
    const fraudStatus = statusResponse.fraud_status;

    let isSuccess = false;

    if (transactionStatus === 'capture') {
      if (fraudStatus === 'challenge') {
        // TODO: Handle fraud challenge if needed
      } else if (fraudStatus === 'accept') {
        isSuccess = true;
      }
    } else if (transactionStatus === 'settlement') {
      isSuccess = true;
    }

    if (isSuccess) {
      // Jalankan transaksi di firestore untuk memastikan konsistensi
      await adminDb.runTransaction(async (t) => {
        const userRef = adminDb.collection('users').doc(userId);
        
        t.update(orderRef, {
          status: 'success',
          paidAt: new Date()
        });

        t.update(userRef, {
          premiumCoins: FieldValue.increment(orderData?.coins || 0)
        });
      });

      return NextResponse.json({ success: true, message: 'Pembayaran berhasil, koin ditambahkan!' });
    } else {
      return NextResponse.json({ success: false, message: `Status transaksi: ${transactionStatus}` });
    }

  } catch (error: any) {
    console.error('Error verifying Midtrans Transaction:', error);
    return NextResponse.json({ error: error.message || 'Gagal verifikasi transaksi' }, { status: 500 });
  }
}
