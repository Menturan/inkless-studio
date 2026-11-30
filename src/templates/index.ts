import type { Template } from '../document/schema';
import { addressLabel } from './addressLabel';
import { birthdayBanner } from './birthdayBanner';
import { freezerLabel } from './freezerLabel';
import { jamSticker } from './jamSticker';
import { nameTag } from './nameTag';
import { photoStrip } from './photoStrip';
import { receiptNote } from './receiptNote';
import { shoppingList } from './shoppingList';
import { todoList } from './todoList';
import { wifiCard } from './wifiCard';

export const TEMPLATES: readonly Template[] = [
  todoList,
  shoppingList,
  freezerLabel,
  addressLabel,
  nameTag,
  jamSticker,
  wifiCard,
  receiptNote,
  birthdayBanner,
  photoStrip,
];
