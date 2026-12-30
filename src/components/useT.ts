"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_LANG, STRINGS, type Lang, type Strings } from "@/lib/i18n";
import { getSnapshot, subscribe } from "@/lib/store";

const clientLang = () => getSnapshot().settings.lang;
const serverLang = (): Lang => DEFAULT_LANG;

/** The chosen language (menu setting, English by default). */
export const useLang = (): Lang => useSyncExternalStore(subscribe, clientLang, serverLang);

/** The texts in the chosen language. */
export const useT = (): Strings => STRINGS[useLang()];
