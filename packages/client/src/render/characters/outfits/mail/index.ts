import type { Family } from '../catalogue.ts';
import { classicMail } from './classic.ts';
import { banneret, kingsguard, warforged } from './high.ts';
import { footman, scrap, wardmail } from './low.ts';

export const MAIL: Readonly<Record<string, Family>> = { classic_mail: classicMail(true), recruit: classicMail(false), scrap, footman, wardmail, banneret, warforged, kingsguard };
