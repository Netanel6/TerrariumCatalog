// Public store contact. The WhatsApp link is shared by About, Pickup and the floating button.
// An empty string hides every WhatsApp button. Later this value moves to the database.
export const shop = {
  /** International format without the plus sign. */
  whatsappNumber: '972525381565',
  whatsappUrl:
    'https://wa.me/972525381565?text=' +
    encodeURIComponent('שלום, אשמח לשמוע עוד'),
} as const;
