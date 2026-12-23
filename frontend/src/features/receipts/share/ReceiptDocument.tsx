import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
import { getOptimizedImageUrl } from '@/lib/utils/cloudinaryImage';
import { RECEIPT_COLOR as COLOR, ReceiptContent } from './receiptContent';

Font.register({
  family: 'NotoSans',
  fonts: [
    { src: '/fonts/NotoSans-Regular.ttf', fontWeight: 400 },
    { src: '/fonts/NotoSans-Bold.ttf', fontWeight: 700 },
  ],
});

// Names stay whole. Only a word too long for one line is split.
Font.registerHyphenationCallback((word) => (word.length > 22 ? (word.match(/.{1,11}/g) ?? [word]) : [word]));

// Same shape as the picture in drawReceiptImage.ts. Change both together.
const WIDTH = 360;
const TOOTH = 8;
const teeth = Array.from({ length: WIDTH / TOOTH + 1 }, (_, i) => `L${i * TOOTH} ${i % 2 ? 0 : TOOTH}`).join(' ');

const styles = StyleSheet.create({
  page: { fontSize: 14, fontFamily: 'NotoSans', color: COLOR.text, backgroundColor: '#FFFFFF' },
  header: { backgroundColor: COLOR.primary, borderBottomLeftRadius: 24, borderBottomRightRadius: 24, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 64 },
  logo: { width: 46, height: 46, marginBottom: 10, borderRadius: 11 },
  businessName: { fontSize: 21, fontWeight: 700, color: '#FFFFFF' },
  contact: { fontSize: 13, color: '#FFFFFF', marginTop: 1 },
  card: { marginTop: -46, marginHorizontal: 16, paddingTop: 13, paddingBottom: 15, backgroundColor: '#FFFFFF', borderRadius: 18, border: `1 solid ${COLOR.border}`, alignItems: 'center' },
  label: { fontSize: 11, fontWeight: 700, color: COLOR.muted, letterSpacing: 0.6 },
  status: { marginTop: 5, paddingVertical: 4, paddingHorizontal: 14, borderRadius: 14, fontSize: 13, fontWeight: 700 },
  body: { paddingHorizontal: 22, paddingTop: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  rowValue: { flex: 1, marginLeft: 16, textAlign: 'right', fontWeight: 700 },
  muted: { color: COLOR.muted },
  item: { borderTop: `1 solid ${COLOR.border}`, paddingVertical: 9 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 },
  itemName: { flex: 1, paddingRight: 16 },
  block: { borderTop: `1 solid ${COLOR.border}`, paddingTop: 9, paddingBottom: 6 },
  strong: { fontSize: 17, fontWeight: 700, color: COLOR.text },
  thanks: { marginTop: 12, textAlign: 'center', fontWeight: 700 },
  madeWith: { marginTop: 2, marginBottom: 14, textAlign: 'center', fontSize: 11, color: COLOR.muted },
  voidStamp: { position: 'absolute', top: '45%', left: 0, right: 0, textAlign: 'center', fontSize: 96, fontWeight: 700, color: COLOR.void, transform: 'rotate(-25deg)' },
});

export function ReceiptDocument({ content, logoUrl }: { content: ReceiptContent; logoUrl?: string }) {
  // Very large amounts get smaller so they stay on one line.
  const totalSize = Math.min(34, Math.floor(480 / content.total.length));

  return (
    <Document title={content.details[0].value}>
      {/* No height: the page is as long as the receipt. */}
      <Page size={{ width: WIDTH }} style={styles.page} wrap={false}>
        <View style={styles.header}>
          {logoUrl && (
            // eslint-disable-next-line jsx-a11y/alt-text -- PDF image, has no alt prop
            <Image src={getOptimizedImageUrl(logoUrl, { width: 160, height: 160, format: 'jpg' })} style={styles.logo} />
          )}
          <Text style={styles.businessName}>{content.businessName}</Text>
          {content.contacts.map((line) => <Text key={line} style={styles.contact}>{line}</Text>)}
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>TOTAL</Text>
          <Text style={{ fontSize: totalSize, fontWeight: 700 }}>{content.total}</Text>
          <Text style={[styles.status, content.status.isOwed ? { color: COLOR.owed, backgroundColor: COLOR.owedSoft } : { color: COLOR.paid, backgroundColor: COLOR.paidSoft }]}>
            {content.status.text}
          </Text>
        </View>

        <View style={styles.body}>
          <View style={{ paddingBottom: 9 }}>
            {content.details.map((line) => (
              <View key={line.label} style={styles.row}>
                <Text style={styles.muted}>{line.label}</Text>
                <Text style={styles.rowValue}>{line.value}</Text>
              </View>
            ))}
          </View>

          {content.items.map((item, i) => (
            <View key={i} style={styles.item}>
              <View style={styles.itemTop}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text>{item.total}</Text>
              </View>
              <Text style={styles.muted}>{item.sum}</Text>
            </View>
          ))}

          <View style={styles.block}>
            {content.totals.map((line) => (
              <View key={line.label} style={styles.row}>
                <Text style={line.isStrong ? styles.strong : styles.muted}>{line.label}</Text>
                <Text style={line.isStrong ? [styles.rowValue, styles.strong] : styles.rowValue}>{line.value}</Text>
              </View>
            ))}
          </View>

          {content.notes && (
            <View style={styles.block}>
              <Text style={styles.label}>NOTE</Text>
              <Text>{content.notes}</Text>
            </View>
          )}

          <Text style={styles.thanks}>{content.thanks}</Text>
          <Text style={styles.madeWith}>{content.madeWith}</Text>
        </View>

        <Svg width={WIDTH} height={TOOTH * 2} viewBox={`0 0 ${WIDTH} ${TOOTH * 2}`}>
          <Path d={`M0 ${TOOTH} ${teeth} L${WIDTH} ${TOOTH * 2} L0 ${TOOTH * 2} Z`} fill={COLOR.behind} />
        </Svg>
        {content.isVoid && <Text style={styles.voidStamp}>VOID</Text>}
      </Page>
    </Document>
  );
}
