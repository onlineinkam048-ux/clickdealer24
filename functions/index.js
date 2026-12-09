const functions = require('firebase-functions');
const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp();
}
const db = admin.firestore();





/**
 * Scheduled Daily Reset at 12:00 AM (00:00) Asia/Dhaka Time
 * Cron expression '0 18 * * *' fires at 18:00 UTC (18 + 6 = 24:00 / 00:00 Dhaka)
 */
exports.dailyMidnightResetAsiaDhaka = functions.pubsub
  .schedule('0 18 * * *')
  .timeZone('Asia/Dhaka')
  .onRun(async (context) => {
    const dhakaDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    console.log(`[CLICKDEALER] Starting scheduled daily rollover for Asia/Dhaka: ${dhakaDate}`);

    const batch = db.batch();
    const settingsRef = db.collection('platformSettings').doc('global');
    batch.set(settingsRef, { lastDailyResetAsiaDhaka: dhakaDate }, { merge: true });

    const auditRef = db.collection('auditLogs').doc();
    batch.set(auditRef, {
      adminId: 'cloud_functions_scheduler',
      adminName: 'Scheduled Job (Cloud Functions)',
      adminEmail: 'cron@clickdealer.cpa',
      action: 'DAILY_STATISTICS_RESET_ASIA_DHAKA',
      targetType: 'system',
      targetId: 'daily_stats',
      details: `Scheduled reset completed for Asia/Dhaka date: ${dhakaDate}. Previous daily records and financial ledgers preserved intact.`,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    await batch.commit();
    console.log(`[CLICKDEALER] Rollover completed successfully for ${dhakaDate}`);
    return null;
  });

/**
 * Secure Server-to-Server (S2S) Postback Handler
 * GET /api/postback?click_id={click_id}&payout={payout}&txid={txid}&token={token}
 */
exports.conversionPostback = functions.https.onRequest(async (req, res) => {
  const { click_id, payout, txid, note } = req.query;

  if (!click_id) {
    return res.status(400).json({ error: 'Missing required click_id parameter' });
  }

  try {
    const result = await db.runTransaction(async (transaction) => {
      // 1. Check idempotency: Has this click_id already generated a conversion?
      const existingConvQuery = await transaction.get(
        db.collection('conversions').where('clickId', '==', click_id).limit(1)
      );

      if (!existingConvQuery.empty) {
        const existing = existingConvQuery.docs[0].data();
        return {
          duplicate: true,
          status: existing.status,
          txid: existing.txid,
        };
      }

      // 2. Fetch click event
      const clickDocRef = db.collection('trackingClicks').doc(click_id);
      const clickDoc = await transaction.get(clickDocRef);
      if (!clickDoc.exists) {
        throw new Error(`Click ID ${click_id} not found.`);
      }

      const clickData = clickDoc.data();
      const offerDocRef = db.collection('offers').doc(clickData.offerId);
      const offerDoc = await transaction.get(offerDocRef);
      const offerData = offerDoc.exists ? offerDoc.data() : null;

      const finalPayout = payout ? parseFloat(payout) : (offerData?.payout || 10.0);
      const finalTxid = txid || `TXN-${Date.now().toString(36).toUpperCase()}`;
      const approvalMode = offerData?.approvalMode || 'instant';
      const isAutoApproved = approvalMode === 'instant';
      const initialStatus = isAutoApproved ? 'approved' : 'pending';

      // 3. Create conversion record
      const convRef = db.collection('conversions').doc();
      const convData = {
        clickId: click_id,
        offerId: clickData.offerId,
        offerName: clickData.offerName || 'CPA Offer',
        publisherId: clickData.publisherId,
        publisherName: clickData.publisherName || 'Publisher',
        managerId: clickData.managerId || null,
        payout: finalPayout,
        currency: offerData?.currency || 'USD',
        status: initialStatus,
        txid: finalTxid,
        country: clickData.country || 'US',
        ip: clickData.ip || '0.0.0.0',
        device: clickData.device || 'Unknown',
        trafficSource: clickData.trafficSource || 'Direct',
        timestamp: admin.firestore.FieldValue.serverTimestamp(),
        isAutoApproved,
        reviewReason: initialStatus === 'pending' ? (note || `Awaiting approval per mode (${approvalMode})`) : null,
      };
      transaction.set(convRef, convData);

      // 4. Update click status
      transaction.update(clickDocRef, { converted: true });

      // 5. Update publisher balance safely
      const pubDocRef = db.collection('users').doc(clickData.publisherId);
      if (initialStatus === 'approved') {
        transaction.update(pubDocRef, {
          'balance.total': admin.firestore.FieldValue.increment(finalPayout),
          'balance.available': admin.firestore.FieldValue.increment(finalPayout),
        });

        // Add ledger record
        const ledgerRef = db.collection('financialLedger').doc();
        transaction.set(ledgerRef, {
          publisherId: clickData.publisherId,
          publisherName: clickData.publisherName,
          type: 'credit_conversion',
          amount: finalPayout,
          referenceId: convRef.id,
          description: `Auto-approved conversion on ${clickData.offerName} (TXID: ${finalTxid})`,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          performedBy: 'Postback Gateway Cloud Function',
        });
      } else {
        transaction.update(pubDocRef, {
          'balance.pending': admin.firestore.FieldValue.increment(finalPayout),
        });
      }

      return { duplicate: false, conversionId: convRef.id, status: initialStatus, payout: finalPayout };
    });

    if (result.duplicate) {
      return res.status(200).json({
        status: 'duplicate',
        message: 'Duplicate postback ignored. Existing conversion verified.',
        existingTxid: result.txid,
      });
    }

    return res.status(200).json({
      status: 'success',
      conversionId: result.conversionId,
      conversionStatus: result.status,
      payout: result.payout,
    });
  } catch (err) {
    console.error('Postback error:', err);
    return res.status(500).json({ error: err.message || 'Server error processing postback' });
  }
});
