import assert from "node:assert/strict";
import { test } from "node:test";

import { blockedLink } from "./allowed-links";
import { contactThreadSchema } from "./contact-threads";

test("allows links from the listed sites and text that only looks like one", () => {
  for (const text of [
    "Mi highlight: youtube.com/watch?v=abc",
    "https://youtu.be/abc y https://www.instagram.com/dtm.ones/",
    "Mira https://basketball.eurobasket.com/player/Juan/123 y latinbasket.com",
    "Estadísticas en www.laliganacional.com.ar/laliga/ y argentina.basketball",
    "https://docs.google.com/document/d/1 o maps.app.goo.gl/xyz",
    "WhatsApp: wa.me/5491155555555, X: x.com/juan, fb.watch/abc",
    "dtmones.com/roster/juan",
    "Escríbeme a juan.perez@gmail.com o al +54 9 11 5555-5555",
    "Promedio 14.5 puntos. Hola.Soy base, mido 1.90",
  ]) {
    assert.equal(blockedLink(text), null, text);
  }
});

test("names the first link from a site that isn't listed", () => {
  for (const [text, host] of [
    ["mira bit.ly/xyz", "bit.ly"],
    ["https://otrositio.com/x", "otrositio.com"],
    ["www.spam.ru", "spam.ru"],
    ["entra a youtube.com.malo.net", "youtube.com.malo.net"],
    ["HTTPS://WWW.TIKTOK.COM/@juan", "tiktok.com"],
    ["mi web juanperez.com.ar", "juanperez.com.ar"],
  ]) {
    assert.equal(blockedLink(text), host, text);
  }
});

test("the form refuses a message with a blocked link, in the page language", () => {
  const result = contactThreadSchema("es").safeParse({
    reason: "seeking_representation",
    language: "es",
    firstName: "Ana",
    lastName: "Prueba",
    email: "ana@example.com",
    phone: "+5491155555555",
    message: "Mi web: bit.ly/xyz",
  });
  assert.equal(result.success, false);
  assert.match(
    result.error!.issues[0].message,
    /No se pueden enviar links de bit\.ly/,
  );
});
