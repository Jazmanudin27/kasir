import noImageImg from '../assets/no-image.png';

export const NO_IMAGE_IMG = noImageImg;

export function hasMenuImage(img) {
  return Boolean(img && String(img).trim());
}

export function getMenuImage(img) {
  return hasMenuImage(img) ? img : NO_IMAGE_IMG;
}

export function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

export function formatNumberInput(str) {
  const digits = String(str).replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

export function parseNumber(str) {
  return parseInt(String(str).replace(/\D/g, ''), 10) || 0;
}
