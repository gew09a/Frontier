import type { Family } from '../catalogue.ts';
import { classicMail } from './classic.ts';

export const MAIL: Readonly<Record<string, Family>> = { classic_mail: classicMail(true), recruit: classicMail(false) };
