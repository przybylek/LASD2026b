import React from 'react'
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
} from '@react-pdf/renderer'
import { fitNames, keepWordsWhole } from './fitNames'

const A4 = { w: 595.28, h: 841.89 }

// One navy family for all text, one gold for all accents.
const COLORS = {
  navyDeep: '#14294a', // name, conference title
  navy: '#1e3a5f',     // headings, frame
  slate: '#4a5d78',    // body and supporting text
  gold: '#b08d57',     // rules, corners, labels
  paper: '#ffffff',
}

// Shared by the styles and by chairColumnWidth(), which must agree.
const OUTER_BORDER = 1.5
const INNER_BORDER = 0.6
const CHAIR_PAD = 8

const METRICS = {
  portrait: {
    pageW: A4.w,
    pageH: A4.h,
    nameMaxW: 470,
    pagePad: 22,
    framePad: 6,
    padH: 30,
    padV: 40,
    logoW: 150,
    logoH: 66,
    logoGap: 8,
    conference: 42,
    headingGap: 8,
    track: 18,
    topic: 15,
    title: 29,
    dividerW: 240,
    intro: 16,
    name: 44,
    nameMin: 26,
    body: 14.5,
    bodyW: '100%',
    chairLabel: 13,
    chairName: 15,
    chairNameMin: 10.5,
    maxChairRows: 3,
    sigImgH: 36,
    corner: 26,
  },
  landscape: {
    pageW: A4.h,
    pageH: A4.w,
    nameMaxW: 690,
    pagePad: 20,
    framePad: 5,
    padH: 40,
    padV: 22,
    logoW: 150,
    logoH: 60,
    logoGap: -54, // the heading sits beside the logo, not below it
    conference: 36,
    headingGap: 8,
    track: 19,
    topic: 15.5,
    title: 26,
    dividerW: 220,
    intro: 14.5,
    name: 42,
    nameMin: 26,
    body: 15.5,
    bodyW: '90%',
    chairLabel: 12.5,
    chairName: 14,
    chairNameMin: 10.5,
    maxChairRows: 2,
    sigImgH: 30,
    corner: 20,
  },
}

// Width of one chair's column when `perRow` chairs share a row.
const chairColumnWidth = (m, perRow) => {
  const inset = m.pagePad + OUTER_BORDER + m.framePad + INNER_BORDER + m.padH
  return (m.pageW - 2 * inset) / perRow
}

// Arranges the chairs in as few rows as keep their names at a readable size.
// More than maxChairRows would not fit on an A4 page when everybody signs.
const layoutChairs = (chairs, m) => {
  for (let rowCount = 1; ; rowCount += 1) {
    const perRow = Math.max(1, Math.ceil(chairs.length / rowCount))
    const columnWidth = chairColumnWidth(m, perRow)
    const { fontSize, names } = fitNames(chairs, {
      maxSize: m.chairName,
      minSize: m.chairNameMin,
      maxWidth: columnWidth - 2 * CHAIR_PAD,
    })

    if (fontSize >= m.chairNameMin || perRow === 1 || rowCount === m.maxChairRows) {
      const entries = chairs.map((chair, i) => ({ chair, name: names[i] }))
      const rows = []
      for (let i = 0; i < entries.length; i += perRow) {
        rows.push(entries.slice(i, i + perRow))
      }
      return { rows, fontSize, columnWidth }
    }
  }
}

const createStyles = (m) =>
  StyleSheet.create({
    page: {
      width: m.pageW,
      height: m.pageH,
      // react-pdf drops `height` when wrap={false}; minHeight keeps the page A4
      minHeight: m.pageH,
      padding: m.pagePad,
      fontFamily: 'NotoSans',
      backgroundColor: COLORS.paper,
    },

    // Frame
    outerFrame: {
      flex: 1,
      borderWidth: OUTER_BORDER,
      borderColor: COLORS.navy,
      padding: m.framePad,
    },
    innerFrame: {
      flex: 1,
      borderWidth: INNER_BORDER,
      borderColor: COLORS.gold,
      paddingHorizontal: m.padH,
      paddingVertical: m.padV,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    corner: { position: 'absolute', width: m.corner, height: m.corner },
    cornerTL: { top: 6, left: 6, borderTopWidth: 2, borderLeftWidth: 2, borderColor: COLORS.gold },
    cornerTR: { top: 6, right: 6, borderTopWidth: 2, borderRightWidth: 2, borderColor: COLORS.gold },
    cornerBL: { bottom: 6, left: 6, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: COLORS.gold },
    cornerBR: { bottom: 6, right: 6, borderBottomWidth: 2, borderRightWidth: 2, borderColor: COLORS.gold },

    // Logo (upper-left corner, nudged out toward the corner bracket)
    logoRow: {
      width: '100%',
      flexDirection: 'row',
      justifyContent: 'flex-start',
      marginLeft: 34 - m.padH,
      marginTop: -6,
      marginBottom: m.logoGap,
    },
    logo: {
      width: m.logoW,
      height: m.logoH,
      objectFit: 'contain',
      objectPosition: 'left center',
    },

    // Heading
    heading: { alignItems: 'center', width: '100%' },
    conferenceTitle: {
      fontSize: m.conference,
      fontWeight: 700,
      color: COLORS.navyDeep,
      textAlign: 'center',
    },
    trackTitle: {
      fontSize: m.track,
      fontWeight: 700,
      color: COLORS.navy,
      textAlign: 'center',
      lineHeight: 1.35,
      marginTop: m.headingGap,
    },
    topicTitle: {
      fontSize: m.topic,
      color: COLORS.slate,
      textAlign: 'center',
      lineHeight: 1.35,
      marginTop: 2,
    },

    // Certificate title
    titleBlock: { alignItems: 'center', width: '100%' },
    title: {
      fontSize: m.title,
      fontWeight: 700,
      color: COLORS.gold,
      textAlign: 'center',
      letterSpacing: 1,
    },
    divider: {
      width: m.dividerW,
      borderBottomWidth: 1,
      borderBottomColor: COLORS.gold,
      marginTop: 10,
    },

    // Recipient
    recipient: { alignItems: 'center', width: '100%' },
    intro: {
      fontSize: m.intro,
      color: COLORS.slate,
      textAlign: 'center',
      marginBottom: 8,
    },
    name: {
      fontSize: m.name,
      fontWeight: 700,
      color: COLORS.navyDeep,
      textAlign: 'center',
      lineHeight: 1.2,
    },
    body: {
      fontSize: m.body,
      lineHeight: 1.65,
      color: COLORS.slate,
      textAlign: 'center',
      width: m.bodyW,
      marginTop: 12,
    },

    // Chairs
    chairSection: { alignItems: 'center', width: '100%' },
    chairHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      width: '60%',
      marginBottom: 10,
    },
    chairRule: {
      flex: 1,
      borderBottomWidth: 0.6,
      borderBottomColor: COLORS.gold,
    },
    chairLabel: {
      fontSize: m.chairLabel,
      fontWeight: 700,
      color: COLORS.gold,
      letterSpacing: 1.2,
      marginHorizontal: 12,
    },
    chairRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      width: '100%',
    },
    chair: {
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingHorizontal: CHAIR_PAD,
    },
    signatureImage: {
      width: '80%',
      height: m.sigImgH,
      objectFit: 'contain',
    },
    signatureLine: {
      width: '80%',
      borderBottomWidth: 0.8,
      borderBottomColor: COLORS.gold,
      marginBottom: 5,
    },
    chairName: {
      fontSize: m.chairName,
      fontWeight: 700,
      color: COLORS.navy,
      textAlign: 'center',
    },
    // chairTitle: {
    //   fontSize: 9,
    //   color: COLORS.slate,
    //   textAlign: 'center',
    //   marginTop: 1,
    // },
  })

const STYLES = {
  portrait: createStyles(METRICS.portrait),
  landscape: createStyles(METRICS.landscape),
}

const CertificateDocument = ({ data }) => {
  const orientation = data.orientation === 'landscape' ? 'landscape' : 'portrait'
  const styles = STYLES[orientation]
  const m = METRICS[orientation]
  const chairs = data.chairs || []
  // Long names shrink, then wrap between first and last name, never inside one
  const recipientFit = fitNames([data.recipient || { name: data.displayName }], {
    maxSize: m.name,
    minSize: m.nameMin,
    maxWidth: m.nameMaxW,
  })
  const chairLayout = layoutChairs(chairs, m)
  const signatories = data.signatories || []
  const logoPath = (data.logoPaths || [])[0]

  const signatureFor = (chair) =>
    signatories.find((s) => s.name === chair.name)

  return (
    <Document>
      <Page size="A4" orientation={orientation} style={styles.page} wrap={false}>
        <View style={styles.outerFrame}>
          <View style={styles.innerFrame}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {/* 1 · Logo (upper left) and conference identity */}
            <View style={styles.heading}>
              {logoPath && (
                <View style={styles.logoRow}>
                  <Image src={logoPath} style={styles.logo} />
                </View>
              )}
              <Text style={styles.conferenceTitle}>{data.conferenceTitle}</Text>
              <Text style={styles.trackTitle} hyphenationCallback={keepWordsWhole}>
                {data.trackTitle}
              </Text>
              <Text style={styles.topicTitle} hyphenationCallback={keepWordsWhole}>
                {data.topicTitle}
              </Text>
              {data.dateAndPlace && (
                <Text style={styles.topicTitle}>{data.dateAndPlace}</Text>
              )}
            </View>

            {/* 2 · Certificate title */}
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{data.title}</Text>
              <View style={styles.divider} />
            </View>

            {/* 3 · Recipient */}
            <View style={styles.recipient}>
              <Text style={styles.intro}>{data.intro}</Text>
              <Text
                style={[styles.name, { fontSize: recipientFit.fontSize }]}
                hyphenationCallback={keepWordsWhole}
              >
                {recipientFit.names[0]}
              </Text>
              <Text style={styles.body} hyphenationCallback={keepWordsWhole}>
                {data.body}
              </Text>
            </View>

            {/* 4 · Track chairs */}
            <View style={styles.chairSection}>
              <View style={styles.chairHeader}>
                <View style={styles.chairRule} />
                <Text style={styles.chairLabel}>Track Chairs</Text>
                <View style={styles.chairRule} />
              </View>

              {chairLayout.rows.map((row, rowIndex) => (
                <View
                  key={rowIndex}
                  style={[styles.chairRow, { marginTop: rowIndex === 0 ? 0 : 8 }]}
                >
                  {row.map(({ chair, name }) => {
                    const sig = signatureFor(chair)
                    return (
                      <View
                        key={chair.name}
                        style={[styles.chair, { width: chairLayout.columnWidth }]}
                      >
                        {sig && (
                          <>
                            <Image src={sig.signatureImage} style={styles.signatureImage} />
                            {/* <Text style={styles.chairName}>{chair.name}</Text> */}
                            <View style={styles.signatureLine} />
                          </>
                        )}
                        <Text
                          style={[styles.chairName, { fontSize: chairLayout.fontSize }]}
                          hyphenationCallback={keepWordsWhole}
                        >
                          {name}
                        </Text>
                        {/* {sig && (
                          <Text style={styles.chairTitle}>
                            {sig.title || 'Track Chair'}
                          </Text>
                        )} */}
                      </View>
                    )
                  })}
                </View>
              ))}
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}

export default CertificateDocument
