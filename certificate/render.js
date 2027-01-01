import React from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import './fonts'
import CertificateDocument from './CertificateDocument'
import { buildCertificateViewModel } from './data'
import { loadNameFont } from './fitNames'

export async function renderCertificatePdf(member, edition, orientation = 'portrait', signatureImages = []) {
  const data = buildCertificateViewModel(member, edition, orientation, signatureImages)
  await loadNameFont()
  return renderToBuffer(<CertificateDocument data={data} />)
}
