// Public store contact. The WhatsApp link is shared by About, Pickup and the floating button.
// An empty string hides every WhatsApp button. Later this value moves to the database.
export const shop = {
  whatsappUrl:
    'https://wa.me/972525381565?text=' +
    encodeURIComponent('שלום, אשמח לשמוע עוד'),
} as const;
