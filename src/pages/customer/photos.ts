import wideView from '../../assets/customer/wide-view.jpg';
import problemArea from '../../assets/customer/problem-area.jpg';
import closeUp from '../../assets/customer/close-up.jpg';

/** Sample photos from the customer-flow frame, used where a job still has placeholder images. */
const SLOT_PHOTOS = [wideView, problemArea, closeUp];

export const PHOTO_LABELS = ['Wide view', 'Problem area', 'Close-up'];

export function photoLabel(index: number) {
  return PHOTO_LABELS[index] ?? `Photo ${index + 1}`;
}

/** Real uploads pass through. Seed placeholders use the frame's photo slots, in order. */
export function resolveCustomerPhoto(src: string, index: number) {
  if (src.startsWith('placeholder:')) return SLOT_PHOTOS[index % SLOT_PHOTOS.length];
  return src;
}
