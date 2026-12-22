import QRCode from 'qrcode'

/**
 * An inline SVG QR code. Dark modules are drawn in near-black on white with a quiet
 * zone, so phone cameras read it in both themes and in print.
 */
export async function qrSvg(url: string, size = 200): Promise<string> {
  return QRCode.toString(url, {
    type: 'svg',
    errorCorrectionLevel: 'M',
    margin: 2,
    width: size,
    color: { dark: '#0E1514', light: '#FFFFFF' },
  })
}
