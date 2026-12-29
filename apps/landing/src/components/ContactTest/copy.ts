/** Hand-written page texts for /contact-test-2 (the EN/ES button switches them). */
export const COPY = {
  en: {
    kicker: "Get in touch",
    title: "Contact us",
    lede: "Players, coaches and clubs — write to us.",
    howTitle: "How we'll reply",
    how: "Send us your message with the form below. Right after, you'll get a private link to your conversation, on this page and by email. Open it to read our reply and write back on dtmones.com, with no account needed. When we answer, we'll email you. We also ask for your phone number in case we need to reach you another way. The link is only yours, so please don't share it. The conversation stays open until we mark it as finished.",
    inquiry: "Inquiry type",
    seeking: "Seeking representation",
    looking: "Looking for a player",
    language: "Language of your message",
    english: "English",
    spanish: "Spanish",
    firstName: "First name",
    lastName: "Last name",
    email: "Email",
    phone: "Phone",
    countryCode: "Country calling code",
    message: "Message",
    messagePlaceholder: "Tell us what you need",
    send: "Send message",
    sending: "Sending…",
    sent: "Message sent",
    thanks: (name: string) =>
      `Thanks for writing to DTMones, ${name}. We received your message and will reply soon.`,
    yourConversation: "Your private conversation",
    open: "Open conversation",
    copy: "Copy link",
    copied: "Link copied",
    copyFailed: "Couldn't copy: select the link and copy it",
    linkHow:
      "Open this link to read our reply and write back on dtmones.com, with no account needed. Keep it private: anyone with the link can read the conversation.",
    emailed: (email: string) =>
      `We've also sent this link to ${email}. If it doesn't arrive, check your spam folder, or save the link now.`,
    notEmailed:
      "We couldn't email you this link right now, so please save it now: copy it or open the conversation.",
    again: "Send another message",
  },
  es: {
    kicker: "Contacto",
    title: "Contactanos",
    lede: "Jugadores, entrenadores y clubes: escribinos.",
    howTitle: "Cómo te vamos a responder",
    how: "Envianos tu mensaje con el formulario. Apenas lo envíes, vas a recibir un link privado a tu conversación, en esta página y por correo. Abrilo para leer nuestra respuesta y contestar en dtmones.com, sin necesidad de crear una cuenta. Cuando respondamos, te avisamos por correo. También te pedimos tu teléfono por si necesitamos contactarte de otra forma. El link es solo tuyo, así que no lo compartas. La conversación sigue abierta hasta que la demos por terminada.",
    inquiry: "Tipo de consulta",
    seeking: "Busco representación",
    looking: "Busco un jugador",
    language: "Idioma de tu mensaje",
    english: "Inglés",
    spanish: "Español",
    firstName: "Nombre",
    lastName: "Apellido",
    email: "Email",
    phone: "Teléfono",
    countryCode: "Código de país",
    message: "Mensaje",
    messagePlaceholder: "Contanos qué necesitás",
    send: "Enviar mensaje",
    sending: "Enviando…",
    sent: "Mensaje enviado",
    thanks: (name: string) =>
      `Gracias por escribir a DTMones, ${name}. Recibimos tu mensaje y te vamos a responder pronto.`,
    yourConversation: "Tu conversación privada",
    open: "Abrir conversación",
    copy: "Copiar link",
    copied: "Link copiado",
    copyFailed: "No se pudo copiar: seleccioná el link y copialo",
    linkHow:
      "Abrí este link para leer nuestra respuesta y contestar en dtmones.com, sin necesidad de crear una cuenta. Guardalo en privado: cualquiera que tenga el link puede leer la conversación.",
    emailed: (email: string) =>
      `También te enviamos este link a ${email}. Si no te llega, revisá la carpeta de spam, o guardá el link ahora.`,
    notEmailed:
      "Ahora no pudimos enviarte este link por correo, así que guardalo ya: copialo o abrí la conversación.",
    again: "Enviar otro mensaje",
  },
} as const;

export type Lang = keyof typeof COPY;

/** The private conversation page; the messages themselves are never translated. */
export const CONVERSATION_COPY = {
  en: {
    kicker: "Private conversation",
    title: "Your conversation with DTMones",
    lede: (name: string) =>
      `Hi ${name}. This page is only yours: please don't share its link.`,
    you: "You",
    waiting:
      "We received your message and will reply soon. We'll email you when we do.",
    closed:
      "DTMones closed this conversation. You can still read it, but you can't reply. To write to us again, use dtmones.com/contact.",
    limit:
      "You've sent 20 messages. Please wait for a reply from DTMones before writing again.",
    writeBack: "Write back",
    placeholder: "Your message",
    send: "Send message",
    sending: "Sending…",
    length: (max: string) => `Write between 1 and ${max} characters.`,
  },
  es: {
    kicker: "Conversación privada",
    title: "Tu conversación con DTMones",
    lede: (name: string) =>
      `Hola ${name}. Esta página es solo tuya: no compartas su link.`,
    you: "Vos",
    waiting:
      "Recibimos tu mensaje y te vamos a responder pronto. Te avisamos por correo cuando lo hagamos.",
    closed:
      "DTMones cerró esta conversación. Podés seguir leyéndola, pero no responder. Para escribirnos de nuevo, usá dtmones.com/contact.",
    limit:
      "Enviaste 20 mensajes. Esperá una respuesta de DTMones antes de volver a escribir.",
    writeBack: "Responder",
    placeholder: "Tu mensaje",
    send: "Enviar mensaje",
    sending: "Enviando…",
    length: (max: string) => `Escribí entre 1 y ${max} caracteres.`,
  },
} as const;
