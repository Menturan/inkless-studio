import type { Template } from '../document/schema';
import { addressLabel } from './addressLabel';
import { belongsTo } from './belongsTo';
import { birthdayBanner } from './birthdayBanner';
import { cableTag } from './cableTag';
import { contactCard } from './contactCard';
import { fragile } from './fragile';
import { freezerLabel } from './freezerLabel';
import { freshlyBaked } from './freshlyBaked';
import { fromTheKitchen } from './fromTheKitchen';
import { giftTag } from './giftTag';
import { homemadeJuice } from './homemadeJuice';
import { jamSticker } from './jamSticker';
import { leftovers } from './leftovers';
import { lunchBox } from './lunchBox';
import { movingBox } from './movingBox';
import { nameTag } from './nameTag';
import { openedOn } from './openedOn';
import { pantryJar } from './pantryJar';
import { photoStrip } from './photoStrip';
import { plantLabel } from './plantLabel';
import { priceTag } from './priceTag';
import { receiptNote } from './receiptNote';
import { schoolSupplies } from './schoolSupplies';
import { shelfLabel } from './shelfLabel';
import { shoppingList } from './shoppingList';
import { spiceJar } from './spiceJar';
import { storageBox } from './storageBox';
import { todoList } from './todoList';
import { wifiCard } from './wifiCard';
import type { TemplateFactory, TemplateLocale } from './locale';

/** In gallery order; the first six also show on the home page. */
const FACTORIES: readonly TemplateFactory[] = [
  freezerLabel,
  todoList,
  shoppingList,
  jamSticker,
  addressLabel,
  wifiCard,
  spiceJar,
  pantryJar,
  leftovers,
  openedOn,
  lunchBox,
  movingBox,
  storageBox,
  cableTag,
  shelfLabel,
  nameTag,
  belongsTo,
  schoolSupplies,
  priceTag,
  fragile,
  contactCard,
  plantLabel,
  homemadeJuice,
  fromTheKitchen,
  giftTag,
  freshlyBaked,
  receiptNote,
  birthdayBanner,
  photoStrip,
];

const cache = new Map<TemplateLocale, readonly Template[]>();

/** Every template with its text in the given language (built once per language). */
export function templatesFor(locale: TemplateLocale): readonly Template[] {
  let templates = cache.get(locale);
  if (templates === undefined) {
    templates = FACTORIES.map((factory) => factory(locale));
    cache.set(locale, templates);
  }
  return templates;
}
