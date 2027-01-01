import path from 'path'
import { readCsv, readJson } from '../utils'

const EDITION_PATH = './data/edition.json'
const COMMITTEE_PATH = './data/committee.csv'
const CHAIRS_PATH = './data/chairs.csv'
// The same for every edition; anything edition-specific comes from edition.json
const CERTIFICATE_TEXT = {
  title: 'Certificate of Appreciation',
  intro: 'Presented to',
  body: 'For outstanding service as a Program Committee member',
}
const LOGO_BY_HOST = {
  ISD: '/ais.png',
  SAC: '/ACM_logo.png',
}

function resolveLogos(cert, edition) {
  if (Array.isArray(cert.logos)) return cert.logos
  const mapped = LOGO_BY_HOST[edition.host?.name]
  if (mapped) return [mapped]
  return [cert.logo || edition.branding.logo]
}

export function loadEdition() {
  const data = readJson(EDITION_PATH)
  return data.editions[0]
}

export function loadCommitteeMembers() {
  const edition = loadEdition()
  if (!edition.certificate?.enabled) {
    return []
  }

  return readCsv(COMMITTEE_PATH)
}

export function loadChairs() {
  return readCsv(CHAIRS_PATH)
}

export function publicLogoPath(logoUrl) {
  if (!logoUrl) throw new Error('publicLogoPath: missing logoUrl')
  const relative = logoUrl.replace(/^\//, '')
  return path.join(process.cwd(), 'public', relative)
}

export function certificateFilename(member, edition) {
  const slug = `${member.lastName}-${member.firstName}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  return `${edition.series}-${edition.year}-PC-${slug}.pdf`
}

// '2027-04-05' -> { year: 2027, month: 'April', day: 5 }
function parseIsoDate(iso) {
  // Read and format in UTC, otherwise servers west of Greenwich are a day early
  const date = new Date(`${iso}T00:00:00Z`)
  return {
    year: date.getUTCFullYear(),
    month: date.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }),
    day: date.getUTCDate(),
  }
}

// 'April 5–9, 2027', 'April 30 – May 2, 2027' or 'December 30, 2027 – January 2, 2028'
function formatDateRange({ start, end }) {
  const from = parseIsoDate(start)
  const to = parseIsoDate(end || start)

  if (from.year !== to.year) {
    return `${from.month} ${from.day}, ${from.year} – ${to.month} ${to.day}, ${to.year}`
  }
  if (from.month !== to.month) {
    return `${from.month} ${from.day} – ${to.month} ${to.day}, ${to.year}`
  }
  const days = from.day === to.day ? from.day : `${from.day}–${to.day}`
  return `${from.month} ${days}, ${from.year}`
}

// 'April 5–9, 2027, Gwangju, South Korea'
function dateAndPlace(edition) {
  const dates = edition.dates?.start && formatDateRange(edition.dates)
  return [dates, edition.venue?.city, edition.venue?.country].filter(Boolean).join(', ')
}

export function buildCertificateViewModel(member, edition, orientation = 'portrait', signatureImages = []) {
  const cert = edition.certificate
  const displayName = `${member.firstName} ${member.lastName}`
  const logoUrls = resolveLogos(cert, edition)
  const chairs = loadChairs()

  const signatories = chairs.map((chair, index) => ({
    name: `${chair.firstName} ${chair.lastName}`,
    firstName: chair.firstName,
    lastName: chair.lastName,
    title: 'Track Chair',
    signatureImage: signatureImages[index],
  }))

  return {
    ...CERTIFICATE_TEXT,
    conferenceTitle: `${edition.series}@${edition.host.name}'${String(edition.year).slice(-2)}`,
    trackTitle: `Track on ${edition.seriesFullName}`,
    topicTitle: `at the ${edition.host.fullName}`,
    dateAndPlace: dateAndPlace(edition),
    displayName,
    recipient: { firstName: member.firstName, lastName: member.lastName },
    orientation,
    chairs: signatories,
    signatories: signatories
      .filter((signatory) => signatory.signatureImage)
      .map((signatory) => ({
        ...signatory,
        signatureImage: signatory.signatureImage,
      })),
    logoPaths: logoUrls.map(publicLogoPath),
  }
}
