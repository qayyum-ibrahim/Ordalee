import { Document, Page, View, Text, Image, StyleSheet, Font } from '@react-pdf/renderer';
import { Receipt } from '../api/receiptsApi';
import { Business } from '@/features/business/api/businessApi';
import { formatMinor } from '@/lib/utils/money';
import { PAYMENT_LABEL } from '../utils/paymentMethods';
import { getOptimizedImageUrl } from '@/lib/utils/cloudinaryImage';

Font.register({
  family: 'NotoSans',
  fonts: [
    { src: '/fonts/NotoSans-Regular.ttf', fontWeight: 400 },
    { src: '/fonts/NotoSans-Bold.ttf', fontWeight: 700 },
  ],
});

const COLOR = {
  primary: '#3560DB',
  text: '#1D2433',
  muted: '#626B80',
  border: '#E4E8F1',
  panel: '#F7F8FD',
};

const styles = StyleSheet.create({
  page: { paddingBottom: 40, fontSize: 10, fontFamily: 'NotoSans', color: COLOR.text },
  header: {
    backgroundColor: COLOR.primary,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
    paddingHorizontal: 36,
    paddingTop: 32,
    paddingBottom: 72,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: { flex: 1, paddingRight: 24 },
  logo: { width: 44, height: 44, marginBottom: 10, borderRadius: 10 },
  businessName: { fontSize: 20, fontWeight: 700, color: '#FFFFFF' },
  businessMeta: { fontSize: 10, color: '#FFFFFF', marginTop: 3 },
  metaBlock: { alignItems: 'flex-end' },
  headerLabel: { fontSize: 8, fontWeight: 700, color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: 0.6 },
  receiptNumber: { fontSize: 14, fontWeight: 700, color: '#FFFFFF', marginTop: 3 },
  summary: {
    flexDirection: 'row',
    marginTop: -44,
    marginHorizontal: 36,
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    border: `1 solid ${COLOR.border}`,
  },
  summaryCell: { flex: 1, paddingVertical: 12, paddingHorizontal: 14 },
  totalCell: { flex: 1.2, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: COLOR.panel, borderRadius: 11 },
  label: { fontSize: 8, fontWeight: 700, color: COLOR.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  summaryValue: { fontSize: 12, fontWeight: 700, marginTop: 4 },
  summaryMeta: { fontSize: 10, color: COLOR.muted, marginTop: 2 },
  total: { fontSize: 20, marginTop: 3 },
  body: { paddingHorizontal: 50, paddingTop: 24 },
  tableHeaderRow: { flexDirection: 'row', paddingBottom: 8, borderBottom: `1 solid ${COLOR.border}` },
  tableRow: { flexDirection: 'row', paddingVertical: 10, borderBottom: `1 solid ${COLOR.border}` },
  colName: { flex: 3, paddingRight: 8 },
  colQty: { flex: 1, textAlign: 'right' },
  colPrice: { flex: 1.7, textAlign: 'right' },
  colSubtotal: { flex: 1.7, textAlign: 'right' },
  bold: { fontWeight: 700 },
  totalsBlock: { marginTop: 16, alignSelf: 'flex-end', width: 230 },
  totalsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  muted: { color: COLOR.muted },
  grandTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, paddingTop: 8, borderTop: `1 solid ${COLOR.border}` },
  grandTotalValue: { fontSize: 14, fontWeight: 700 },
  notes: { marginTop: 24, paddingTop: 12, borderTop: `1 solid ${COLOR.border}` },
  notesText: { marginTop: 4, color: COLOR.muted },
  footer: { marginTop: 36, textAlign: 'center', fontWeight: 700 },
  footerSub: { marginTop: 4, textAlign: 'center', fontSize: 8, color: COLOR.muted },
  voidStamp: { position: 'absolute', top: '42%', left: '24%', transform: 'rotate(-25deg)' },
  voidStampText: { fontSize: 72, fontWeight: 700, color: 'rgba(190, 52, 40, 0.3)' },
});

interface ReceiptDocumentProps {
  receipt: Receipt;
  business: Business;
}

export function ReceiptDocument({ receipt, business }: ReceiptDocumentProps) {
  const owedMinor = receipt.owedMinor ?? 0;
  const date = new Date(receipt.clientCreatedAt).toLocaleDateString('en-NG', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {business.logoUrl && (
              // eslint-disable-next-line jsx-a11y/alt-text -- PDF image, has no alt prop
              <Image src={getOptimizedImageUrl(business.logoUrl, { width: 120, height: 120, format: 'jpg' })} style={styles.logo} />
            )}
            <Text style={styles.businessName}>{business.name}</Text>
            {business.phone && <Text style={styles.businessMeta}>{business.phone}</Text>}
            {business.address && <Text style={styles.businessMeta}>{business.address}</Text>}
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.headerLabel}>Receipt</Text>
            <Text style={styles.receiptNumber}>{receipt.receiptNumber}</Text>
          </View>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryCell}>
            <Text style={styles.label}>Receipt for</Text>
            <Text style={styles.summaryValue}>{receipt.customerName || 'Walk-in customer'}</Text>
            <Text style={styles.summaryMeta}>{date}</Text>
          </View>
          <View style={styles.totalCell}>
            <Text style={styles.label}>Total</Text>
            <Text style={styles.total}>{formatMinor(receipt.totalMinor, business.currency)}</Text>
            <Text style={styles.summaryMeta}>
              {owedMinor > 0 ? `Balance to pay: ${formatMinor(owedMinor, business.currency)}` : `Paid by: ${PAYMENT_LABEL[receipt.paymentMethod]}`}
            </Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.colName, styles.label]}>Item</Text>
            <Text style={[styles.colQty, styles.label]}>Qty</Text>
            <Text style={[styles.colPrice, styles.label]}>Price</Text>
            <Text style={[styles.colSubtotal, styles.label]}>Total</Text>
          </View>
          {receipt.items.map((item, i) => (
            <View style={styles.tableRow} key={i} wrap={false}>
              <Text style={[styles.colName, styles.bold]}>{item.name}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colPrice}>{formatMinor(item.unitPriceMinor, business.currency)}</Text>
              <Text style={styles.colSubtotal}>{formatMinor(item.subtotalMinor, business.currency)}</Text>
            </View>
          ))}

          <View style={styles.totalsBlock}>
            <View style={styles.totalsRow}>
              <Text style={styles.muted}>Subtotal</Text>
              <Text>{formatMinor(receipt.subtotalMinor, business.currency)}</Text>
            </View>
            {receipt.discountAmountMinor > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.muted}>Discount</Text>
                <Text>-{formatMinor(receipt.discountAmountMinor, business.currency)}</Text>
              </View>
            )}
            {receipt.taxAmountMinor > 0 && (
              <View style={styles.totalsRow}>
                <Text style={styles.muted}>Tax ({receipt.taxPercentage}%)</Text>
                <Text>{formatMinor(receipt.taxAmountMinor, business.currency)}</Text>
              </View>
            )}
            <View style={styles.grandTotalRow}>
              <Text style={styles.label}>Total</Text>
              <Text style={styles.grandTotalValue}>{formatMinor(receipt.totalMinor, business.currency)}</Text>
            </View>
            {(receipt.creditMinor ?? 0) > 0 && (
              <>
                <View style={[styles.totalsRow, { marginTop: 6 }]}>
                  <Text style={styles.muted}>Paid</Text>
                  <Text>{formatMinor(receipt.totalMinor - owedMinor, business.currency)}</Text>
                </View>
                <View style={styles.totalsRow}>
                  <Text style={styles.bold}>Balance to pay</Text>
                  <Text style={styles.bold}>{formatMinor(owedMinor, business.currency)}</Text>
                </View>
              </>
            )}
          </View>

          {receipt.notes && (
            <View style={styles.notes}>
              <Text style={styles.label}>Notes</Text>
              <Text style={styles.notesText}>{receipt.notes}</Text>
            </View>
          )}

          <Text style={styles.footer}>Thank you for choosing {business.name}.</Text>
          <Text style={styles.footerSub}>Generated with Ordalee</Text>
        </View>
        {receipt.status === 'void' && (
          <View style={styles.voidStamp}>
            <Text style={styles.voidStampText}>VOID</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}