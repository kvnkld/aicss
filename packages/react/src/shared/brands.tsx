import type { Brand } from "./AgentCard";

/*
 * Made-up brands for the demo data. Each has its own mark, drawn in a
 * 24 by 24 box, so a card looks finished without borrowing a real logo.
 */

export const BRANDS = {
  /** Electronics shop. A lightning bolt. */
  voltra: {
    name: "Voltra",
    color: "#ef3e36",
    glyph: <path d="M13.2 2.8a.6.6 0 0 1 1.06.5l-1.62 6.7h5.68a.6.6 0 0 1 .47.97l-8.1 10.24a.6.6 0 0 1-1.06-.5l1.62-6.71H5.57a.6.6 0 0 1-.47-.97Z" />,
  },
  /** Parcel carrier. Two forward chevrons. */
  parcelo: {
    name: "Parcelo",
    color: "#ff6a1a",
    glyph: (
      <path d="M5.2 6.3a1 1 0 0 1 1.4-.2l6.6 5.1a1 1 0 0 1 0 1.6l-6.6 5.1a1 1 0 0 1-1.4-.2l-.6-.8a1 1 0 0 1 .2-1.4L9.5 12 4.8 8.5a1 1 0 0 1-.2-1.4Zm7 0a1 1 0 0 1 1.4-.2l6.6 5.1a1 1 0 0 1 0 1.6l-6.6 5.1a1 1 0 0 1-1.4-.2l-.6-.8a1 1 0 0 1 .2-1.4l4.7-3.5-4.7-3.5a1 1 0 0 1-.2-1.4Z" />
    ),
  },
  /** Airline. A swept wing. */
  northline: {
    name: "Northline Air",
    color: "#1c3fb7",
    glyph: <path d="M3.5 16.2 19.4 5.6c.7-.5 1.6.2 1.3 1L15.6 19a.9.9 0 0 1-1.6.1l-2.6-4.4-7.2 2.7c-.9.3-1.5-.7-.7-1.2Z" />,
  },
  /** Ride hailing. An open A. */
  atlas: {
    name: "Atlas Rides",
    color: "#0b0d12",
    darkColor: "#2c2f36",
    glyph: <path d="M10.5 4.6a1.7 1.7 0 0 1 3 0l6.3 13.2a1 1 0 0 1-.9 1.4h-2.1a1 1 0 0 1-.9-.6L12 10.4l-3.9 8.2a1 1 0 0 1-.9.6H5.1a1 1 0 0 1-.9-1.4Z" />,
  },
  /** Marketplace. A cart handle and two wheels. */
  cartwell: {
    name: "Cartwell",
    color: "#ffc53d",
    ink: "#1a1a1a",
    glyph: (
      <g transform="translate(0.75 -1.05)">
        <path d="M2.8 4.2h2.1c.5 0 .9.3 1 .8l.4 1.8h13.4c.7 0 1.2.7 1 1.3l-1.6 5.6c-.2.6-.7 1-1.3 1H8.2l.3 1.4h9.8a1 1 0 1 1 0 2H7.7a1 1 0 0 1-1-.8L4.1 6.2h-1.3a1 1 0 0 1 0-2Z" />
        <circle cx="9" cy="20.3" r="1.6" />
        <circle cx="17.2" cy="20.3" r="1.6" />
      </g>
    ),
  },
  /** Cloud storage subscription. A cloud. */
  cloudnest: {
    name: "Cloudnest",
    color: "#0ea5e9",
    glyph: <path d="M7.4 18.5a4.4 4.4 0 0 1-.6-8.76 5.9 5.9 0 0 1 11.3 1.26 3.75 3.75 0 0 1-.6 7.5Z" />,
  },
  /** Mail app. A folded envelope. */
  inkpost: {
    name: "Inkpost",
    color: "#2f6bff",
    glyph: (
      <path d="M4.5 6h15A1.5 1.5 0 0 1 21 7.5v.4l-8.2 5.3a1.5 1.5 0 0 1-1.6 0L3 7.9v-.4A1.5 1.5 0 0 1 4.5 6ZM3 10.2l7.1 4.6a3.5 3.5 0 0 0 3.8 0l7.1-4.6v6.3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5Z" />
    ),
  },
  /** WhatsApp, as an example of a real messenger. */
  whatsapp: {
    name: "WhatsApp",
    color: "#25d366",
    glyph: (
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.47-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.27-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41Z" />
    ),
  },
  /** Calendar. A plan at a glance: short and long entries, no date. */
  datewise: {
    name: "Datewise",
    color: "#6e56cf",
    glyph: (
      <>
        <circle cx="6.4" cy="7.4" r="2.9" />
        <rect x="11.2" y="4.5" width="9.3" height="5.8" rx="2.9" />
        <rect x="3.5" y="13.7" width="9.3" height="5.8" rx="2.9" />
        <circle cx="17.6" cy="16.6" r="2.9" />
      </>
    ),
  },
  /** Places and maps. A pin with a hole. */
  wayfind: {
    name: "Wayfind",
    color: "#e8f0ff",
    ink: "#2f6bff",
    glyph: <path d="M12 2.8a7.2 7.2 0 0 1 7.2 7.2c0 5.1-5.4 10.1-6.6 11.1a.9.9 0 0 1-1.2 0C10.2 20.1 4.8 15.1 4.8 10A7.2 7.2 0 0 1 12 2.8Zm0 4.4a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6Z" fillRule="evenodd" />,
  },
  /** Neighborhood café. A leaf. */
  fernfig: {
    name: "Fern & Fig",
    color: "#2f6b4f",
    glyph: <path d="M19.6 3.9c.7 9.2-2.8 15-9.3 15-1.5 0-2.8-.4-3.9-1.1l-1.5 2.3a1 1 0 0 1-1.7-1C5.4 14.7 9 11.5 13.7 9.6c-5 .9-8.5 3.2-10.1 6.3C2.6 9.3 8.3 4.2 19.6 3.9Z" />,
  },
} satisfies Record<string, Brand>;
