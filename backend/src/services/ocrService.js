import pdfParse from 'pdf-parse';
import fs from 'node:fs/promises';

export async function extractDocumentText(buffer, mimetype) {
  if (mimetype === 'application/pdf') {
    const parsed = await pdfParse(buffer);
    const text = String(parsed.text || '').trim();
    return { text, method: text ? 'pdf-text' : 'pdf-no-text', pages: parsed.numpages || null };
  }
  if (mimetype === 'image/png' || mimetype === 'image/jpeg') {
    try {
      const { default: Tesseract } = await import('tesseract.js');
      const result = await Tesseract.recognize(buffer, process.env.OCR_LANGUAGE || 'eng');
      return { text: String(result.data.text || '').trim(), method: 'tesseract-image', confidence: Number(result.data.confidence) || 0 };
    } catch (error) {
      return { text: '', method: 'ocr-unavailable', error: 'Image OCR is unavailable. Install tesseract.js and restart the API.' };
    }
  }
  return { text: '', method: 'unsupported' };
}
