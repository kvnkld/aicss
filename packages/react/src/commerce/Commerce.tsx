"use client";

import { useRef, useState, type ReactNode } from "react";
import {
  Actions,
  AutoHeight,
  Button,
  Card,
  CopyButton,
  Crossfade,
  Enter,
  Fine,
  Header,
  Icon,
  Item,
  MAP_POINTS,
  MapFrame,
  MapView,
  MAP_ASPECT,
  Notice,
  PayMethod,
  Pill,
  Rows,
  Spinner,
  Stack,
  Sub,
  Title,
  Track,
  Was,
  useSynced,
  warnNoHandler,
  type Brand,
  type CardBrand,
  type GeoPoint,
  type LineItem,
  type RenderMap,
  type Row,
  type TrackStep,
} from "../shared/AgentCard";
import { BRANDS } from "../shared/brands";
import c from "./Commerce.module.css";

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

export const COMMERCE_VARIANTS = ["checkout", "order", "receipt", "price-watch"] as const;
export type CommerceVariant = (typeof COMMERCE_VARIANTS)[number];

export const CHECKOUT_STATUSES = ["review", "price-changed", "paying", "verify", "paid", "declined", "failed", "expired"] as const;
export type CheckoutStatus = (typeof CHECKOUT_STATUSES)[number];

export const ORDER_STATUSES = [
  "placed",
  "shipped",
  "out-for-delivery",
  "delivered",
  "delayed",
  "issue",
  "cancelled",
  "returning",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const RECEIPT_STATUSES = ["paid", "refund-pending", "refunded", "cancelled"] as const;
export type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];

export const PRICE_WATCH_STATUSES = ["watching", "dropped", "out-of-stock", "stopped"] as const;
export type PriceWatchStatus = (typeof PRICE_WATCH_STATUSES)[number];

export const COMMERCE_STATUSES = {
  checkout: CHECKOUT_STATUSES,
  order: ORDER_STATUSES,
  receipt: RECEIPT_STATUSES,
  "price-watch": PRICE_WATCH_STATUSES,
} as const;

type Base<S> = {
  merchant?: Brand;
  status?: S;
  /** Called whenever the card moves to another status on its own (after Pay, Stop, and so on). */
  onStatusChange?: (status: S) => void;
  /** Replaces the explanation in the notice of the current status. */
  note?: ReactNode;
  className?: string;
};

export type CheckoutProps = Base<CheckoutStatus> & {
  variant: "checkout";
  items?: LineItem[];
  subtotal?: string;
  shipping?: string;
  tax?: string;
  /** Shown only when `tax` is passed: "Sales tax", "VAT", "GST". */
  taxLabel?: string;
  total?: string;
  /** The total the agent first quoted, shown struck through when the price changed. */
  quotedTotal?: string;
  shipTo?: string;
  /** Payment method, for example "Visa ending 4242". */
  payWith?: string;
  /** Network of the card, for its logo. */
  cardBrand?: CardBrand;
  /** Shown under the buttons while the approval is open. */
  expiresIn?: string;
  /** Time shown once paid. */
  paidAt?: string;
  orderId?: string;
  /** Pay was pressed. Resolve to finish, return false or throw to land on "failed". */
  onPay?: () => void | boolean | Promise<void | boolean>;
  onDecline?: () => void;
  onChangeMethod?: () => void;
  /** Ask the agent for a fresh checkout after it expired. */
  onRetry?: () => void;
};

export type OrderProps = Base<OrderStatus> & {
  variant: "order";
  items?: LineItem[];
  orderId?: string;
  /** "Thu, Dec 24" */
  eta?: string;
  /** The new date when the order is delayed. */
  newEta?: string;
  deliveredOn?: string;
  carrier?: Brand;
  trackingNumber?: string;
  /** "6 stops away" while out for delivery. */
  stopsAway?: string;
  /** Where the courier is along the route, 0 to 1. */
  courierProgress?: number;
  refund?: string;
  /** Where the parcel goes, for a real map. */
  destinationCoords?: GeoPoint;
  /** Where the courier is now, for a real map. */
  courierCoords?: GeoPoint;
  /** The courier's remaining route, for a real map. */
  courierRoute?: GeoPoint[];
  /** Draws a real map while out for delivery. Without it the card shows its placeholder map. */
  renderMap?: RenderMap;
  trackUrl?: string;
  onTrack?: () => void;
  onDetails?: () => void;
  onReschedule?: () => void;
};

export type ReceiptProps = Base<ReceiptStatus> & {
  variant: "receipt";
  /** A one-off order, or a subscription (which can be cancelled). */
  kind?: "order" | "subscription";
  amount?: string;
  date?: string;
  items?: LineItem[];
  subtotal?: string;
  tax?: string;
  taxLabel?: string;
  total?: string;
  payWith?: string;
  cardBrand?: CardBrand;
  receiptId?: string;
  /** Subscription receipts: "$9.99 / month". */
  plan?: string;
  /** Subscription receipts: the last day of access after cancelling. */
  accessUntil?: string;
  onDownload?: () => void;
};

export type PriceWatchProps = Base<PriceWatchStatus> & {
  variant: "price-watch";
  item?: LineItem;
  price?: string;
  wasPrice?: string;
  target?: string;
  /** "−18%" */
  change?: string;
  since?: string;
  /** Price history, oldest first. The last value is the current price. */
  history?: number[];
  /** A date label per history value, shown when hovering the chart. */
  historyDates?: string[];
  /** Target as a number on the same scale as `history`. */
  targetValue?: number;
  checkedAt?: string;
  /** "Every 6 hours" */
  frequency?: string;
  /** Leads into a checkout, nothing is bought here. */
  onBuy?: () => void;
  onKeepWatching?: () => void;
  onStop?: () => void;
  onResume?: () => void;
};

export type CommerceCardProps = CheckoutProps | OrderProps | ReceiptProps | PriceWatchProps;

/* ------------------------------------------------------------------------ */
/* Demo data                                                                 */
/* ------------------------------------------------------------------------ */

const KEYBOARD: LineItem = {
  name: "Keyline K3 Keyboard",
  detail: "Wireless, US layout",
  price: "$119.00",
  art: "keyboard",
  tint: "#e4e7ee",
};

const CHARGER: LineItem = {
  name: "65W USB-C Charger",
  detail: "GaN, 2 ports",
  price: "$45.00",
  art: "charger",
  tint: "#ece8e1",
};

const HEADPHONES: LineItem = {
  name: "Aero ANC Headphones",
  detail: "Graphite, wireless",
  art: "headphones",
  tint: "#e7e3f3",
};

const WATCH_HISTORY = [399, 399, 389, 399, 379, 379, 369, 389, 359, 359, 354, 349, 349, 345, 339, 329];

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------------ */
/* Checkout: approve a payment the agent wants to make                       */
/* ------------------------------------------------------------------------ */

function Checkout({
  merchant = BRANDS.voltra,
  status = "review",
  items = [KEYBOARD, CHARGER],
  subtotal,
  shipping,
  tax,
  taxLabel = "Tax",
  total,
  quotedTotal = "$164.00",
  shipTo = "Alex M., 245 W 17th St, New York",
  payWith = "Visa ending 4242",
  cardBrand = "visa",
  expiresIn = "10 min",
  paidAt = "10:51",
  orderId = "4003387956",
  note,
  onPay,
  onDecline,
  onChangeMethod,
  onRetry,
  onStatusChange,
  className,
}: Omit<CheckoutProps, "variant">) {
  const [phase, setPhase] = useSynced<CheckoutStatus>(status, onStatusChange);
  // The demo shows a higher total once the price changed.
  const repriced = phase === "price-changed";
  const sum = total ?? (repriced ? "$173.99" : "$164.00");
  const ship = shipping ?? (repriced ? "$9.99" : "Free");
  const sub = subtotal ?? "$164.00";
  const changed = phase === "price-changed" || (total !== undefined && total !== quotedTotal && phase === "review");

  const pay = async () => {
    if (!onPay) return warnNoHandler("CommerceCard checkout", "onPay");
    setPhase("paying");
    try {
      const [result] = await Promise.all([onPay(), new Promise((r) => window.setTimeout(r, 600))]);
      setPhase(result === false ? "failed" : "paid");
    } catch {
      setPhase("failed");
    }
  };

  const decline = () => {
    if (!onDecline) return warnNoHandler("CommerceCard checkout", "onDecline");
    onDecline();
    setPhase("declined");
  };

  const pill: Record<CheckoutStatus, ReactNode> = {
    review: <Pill>Needs approval</Pill>,
    "price-changed": <Pill tone="warn">Price changed</Pill>,
    paying: <Pill icon={<Spinner size={11} />}>Paying</Pill>,
    verify: <Pill icon={<Spinner size={11} />}>Waiting for bank</Pill>,
    paid: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Paid
      </Pill>
    ),
    declined: <Pill>Declined</Pill>,
    failed: <Pill tone="bad">Payment failed</Pill>,
    expired: <Pill>Expired</Pill>,
  };

  const rows: Row[] = [
    { label: "Subtotal", value: sub },
    { label: "Shipping", value: ship },
    ...(tax ? [{ label: taxLabel, value: tax }] : []),
    {
      label: "Total",
      value: changed ? (
        <span>
          <Was>{quotedTotal}</Was>
          {sum}
        </span>
      ) : (
        sum
      ),
      total: true,
    },
  ];

  const details: Row[] = [
    { label: "Ship to", value: <span>{shipTo}</span> },
    {
      label: "Pay with",
      value: (
        <PayMethod brand={cardBrand} label={payWith} />
      ),
    },
  ];

  const open = phase === "review" || phase === "paying" || phase === "price-changed";
  const announce: Partial<Record<CheckoutStatus, string>> = {
    paying: "Paying",
    verify: "Waiting for your bank",
    paid: `Paid ${sum}`,
    declined: "Declined, nothing was charged",
    failed: "Payment failed",
  };

  return (
    <Card
      label={`Checkout at ${merchant.name}`}
      busy={phase === "paying" || phase === "verify"}
      announce={announce[phase]}
      className={className}
      data-variant="checkout"
      data-status={phase}
    >
      <AutoHeight>
        <Header brand={merchant} source={merchant.name} meta={pill[phase]} metaKey={phase} />
        <div className={c.items}>
          {items.map((item, i) => (
            <Item key={`${item.name}-${i}`} item={item} />
          ))}
        </div>
        <Rows rows={rows} />
        <Rows rows={details} />

        {phase === "price-changed" && (
          <Notice tone="warn">
            <b>The total went up since I checked.</b> {note ?? `${merchant.name} added a shipping fee. Approve the new total or decline.`}
          </Notice>
        )}

        {/* Buttons, then the outcome: one region that crossfades, so the card never pops. */}
        <Crossfade k={open ? "open" : phase}>
          <>
          {open && (
            <Stack gap={8}>
              <Actions split>
                <Button disabled={phase === "paying"} onClick={decline}>
                  Decline
                </Button>
                <Button kind="primary" loading={phase === "paying"} onClick={pay}>
                  Pay {sum}
                </Button>
              </Actions>
              <Fine>Not charged until you approve. Expires in {expiresIn}.</Fine>
            </Stack>
          )}

          {phase === "verify" && (
            <Notice icon={<Icon.phone size={14} />}>
              <b>Confirm the payment in your banking app.</b> {note ?? "Your bank asked for a second check. The card waits here until it is done."}
            </Notice>
          )}
          {phase === "paid" && (
            <Notice tone="good">
              <b>
                Paid {sum} at {paidAt}.
              </b>{" "}
              {note ?? `Order ${orderId} is placed with ${merchant.name}.`}
            </Notice>
          )}
          {phase === "declined" && (
            <Notice icon={<Icon.x size={14} />}>
              <b>You declined.</b> {note ?? "Nothing was charged."}
            </Notice>
          )}
          {phase === "failed" && (
            <Stack gap={8}>
              <Notice tone="bad">
                <b>The payment did not go through.</b> {note ?? `${payWith} was declined. Try again or use another card.`}
              </Notice>
              <Actions split>
                <Button onClick={onChangeMethod}>Change card</Button>
                <Button kind="primary" onClick={pay}>
                  Try again
                </Button>
              </Actions>
            </Stack>
          )}
          {phase === "expired" && (
            <Stack gap={8}>
              <Notice icon={<Icon.clock size={14} />}>
                <b>This request expired.</b> {note ?? "Nothing was charged. Prices can change, so get a fresh checkout."}
              </Notice>
              <Button block icon={<Icon.refresh size={13} />} onClick={onRetry}>
                Ask again
              </Button>
            </Stack>
          )}
          </>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Order: tracking from placed to delivered, plus every detour               */
/* ------------------------------------------------------------------------ */

const DELIVERY: TrackStep[] = [
  { label: "Ordered", icon: "bag" },
  { label: "Shipped", icon: "box" },
  { label: "Out for delivery", icon: "truck" },
  { label: "Delivered", icon: "home" },
];

const RETURN: TrackStep[] = [
  { label: "Return started", icon: "undo" },
  { label: "Picked up", icon: "truck" },
  { label: "Received", icon: "box" },
  { label: "Refunded", icon: "card" },
];

const ORDER_TITLE: Record<OrderStatus, string> = {
  placed: "Order placed",
  shipped: "Shipped",
  "out-for-delivery": "Out for delivery",
  delivered: "Delivered",
  delayed: "Delayed",
  issue: "Delivery attempt failed",
  cancelled: "Cancelled",
  returning: "Return on its way",
  refunded: "Refunded",
};

const ORDER_STEP: Record<OrderStatus, number> = {
  placed: 0,
  shipped: 1,
  "out-for-delivery": 2,
  delivered: 3,
  delayed: 1,
  issue: 2,
  cancelled: 0,
  returning: 1,
  refunded: 3,
};

function Order({
  merchant = BRANDS.voltra,
  status = "placed",
  items = [KEYBOARD],
  orderId = "4003387956",
  eta = "Thu, Dec 24",
  newEta = "Sat, Dec 26",
  deliveredOn = "Mon, Dec 21",
  carrier = BRANDS.parcelo,
  trackingNumber = "PX 7741 2290 5531",
  stopsAway = "6 stops away",
  courierProgress = 0.58,
  note,
  refund = "$119.00",
  destinationCoords = { lat: 40.7410, lng: -73.9970 },
  courierCoords = { lat: 40.7484, lng: -73.9857 },
  courierRoute,
  renderMap,
  trackUrl,
  onTrack,
  onDetails,
  onReschedule,
  className,
}: Omit<OrderProps, "variant">) {
  const returnFlow = status === "returning" || status === "refunded";
  const steps = returnFlow ? RETURN : DELIVERY;
  const tone = status === "delayed" ? "warn" : status === "issue" ? "bad" : status === "cancelled" ? "muted" : undefined;

  const meta: Record<OrderStatus, ReactNode> = {
    placed: `Arriving ${eta}`,
    shipped: `Arriving ${eta}`,
    "out-for-delivery": "Arriving today",
    delivered: deliveredOn,
    delayed: (
      <>
        <Was>{eta}</Was>
        {newEta}
      </>
    ),
    issue: "Needs you",
    cancelled: "Refund on the way",
    returning: "Refund in 3 to 5 days",
    refunded: refund,
  };

  const first = items[0];
  const more = items.length > 1 ? ` and ${items.length - 1} more` : "";
  const shipped = status === "shipped" || status === "out-for-delivery" || status === "delivered" || status === "delayed";

  return (
    <Card label={`Order from ${merchant.name}: ${ORDER_TITLE[status]}`} announce={ORDER_TITLE[status]} className={className} data-variant="order" data-status={status}>
      <AutoHeight gap={14}>
        <Header brand={merchant} source={merchant.name} meta={meta[status]} metaKey={status} />
        <Stack>
          <Title>{ORDER_TITLE[status]}</Title>
          {first && (
            <Sub clamp>
              {first.name}
              {first.detail ? ` (${first.detail})` : ""}
              {more}
            </Sub>
          )}
          <div className={c.idLine}>
            <Fine>Order {orderId}</Fine>
            <CopyButton value={orderId} label="Copy order number" />
          </div>
        </Stack>

        {status === "out-for-delivery" && (
          <Enter>
            {renderMap ? (
              <MapFrame label={`Courier is ${stopsAway}`} aspect={MAP_ASPECT.short} chip={stopsAway}>
                {renderMap({
                  kind: "delivery",
                  label: `Courier is ${stopsAway}`,
                  aspect: MAP_ASPECT.short,
                  status,
                  markers: [
                    { role: "vehicle", at: courierCoords },
                    { role: "destination", at: destinationCoords },
                  ],
                  route: courierRoute,
                  progress: courierProgress,
                })}
              </MapFrame>
            ) : (
              <MapView
                label={`Courier is ${stopsAway}`}
                short
                route={MAP_POINTS.route}
                progress={courierProgress}
                vehicle="truck"
                markers={[{ kind: "pin", at: MAP_POINTS.route[MAP_POINTS.route.length - 1] }]}
                chip={stopsAway}
              />
            )}
          </Enter>
        )}

        <Track steps={steps} current={ORDER_STEP[status]} tone={tone} label={returnFlow ? "Return progress" : "Delivery progress"} />

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={status}>
          <Stack gap={12}>
            {status === "delayed" && (
              <Notice tone="warn">
                <b>Now arriving {newEta}.</b> {note ?? `${carrier.name} reported a weather delay at the sorting hub.`}
              </Notice>
            )}
            {status === "issue" && (
              <Notice tone="bad">
                <b>{carrier.name} could not deliver today.</b> {note ?? "No one was home to sign. The next try is tomorrow unless you pick a time."}
              </Notice>
            )}
            {status === "cancelled" && (
              <Notice icon={<Icon.x size={14} />}>
                <b>Cancelled before it shipped.</b> {note ?? `${refund} goes back to your card.`}
              </Notice>
            )}
            {status === "refunded" && (
              <Notice tone="good">
                <b>{refund} refunded.</b> {note ?? "It shows up on your card in a few days."}
              </Notice>
            )}

            {shipped && (
              <Rows
                rows={[
                  {
                    label: "Carrier",
                    value: (
                      <>
                        <span>
                          {carrier.name} {trackingNumber}
                        </span>
                        <CopyButton value={trackingNumber.replace(/\s/g, "")} label="Copy tracking number" />
                      </>
                    ),
                  },
                ]}
              />
            )}

            {status === "issue" ? (
              <Actions split>
                <Button onClick={onDetails}>Details</Button>
                <Button kind="primary" onClick={onReschedule}>
                  Pick a delivery time
                </Button>
              </Actions>
            ) : status !== "cancelled" && status !== "refunded" ? (
              <Button block href={trackUrl} onClick={onTrack}>
                Track on {merchant.name}
              </Button>
            ) : null}
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Receipt: what was paid, refunded or cancelled                             */
/* ------------------------------------------------------------------------ */

function Receipt({
  merchant,
  status = "paid",
  kind,
  amount,
  date = "Dec 20, 10:51",
  items,
  subtotal = "$164.00",
  tax,
  taxLabel = "Tax",
  total,
  payWith,
  cardBrand,
  receiptId = "R-20931-4471",
  plan = "$9.99 / month",
  accessUntil = "Jan 14",
  note,
  onDownload,
  className,
}: Omit<ReceiptProps, "variant">) {
  const subscription = (kind ?? (status === "cancelled" ? "subscription" : "order")) === "subscription";
  const brand = merchant ?? (subscription ? BRANDS.cloudnest : BRANDS.voltra);
  const lines = items ?? (subscription ? [] : [KEYBOARD, CHARGER]);
  const sum = total ?? (subscription ? "$9.99" : "$164.00");
  const shown = amount ?? (subscription ? plan : sum);
  // Demo: the subscription is billed to a Mastercard, orders to a Visa.
  const method = payWith ?? (subscription ? "Mastercard ending 8210" : "Visa ending 4242");
  const network = cardBrand ?? (subscription ? "mastercard" : "visa");
  const refund = status === "refund-pending" || status === "refunded";

  const pill: Record<ReceiptStatus, ReactNode> = {
    paid: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Paid
      </Pill>
    ),
    "refund-pending": <Pill tone="warn">Refund pending</Pill>,
    refunded: (
      <Pill tone="good" icon={<Icon.undo size={11} />}>
        Refunded
      </Pill>
    ),
    cancelled: <Pill>Cancelled</Pill>,
  };

  const line: Record<ReceiptStatus, string> = {
    paid: subscription ? "Renews monthly with" : "Paid with",
    "refund-pending": "Refund to",
    refunded: "Refunded to",
    cancelled: "Billed to",
  };

  return (
    <Card label={`Receipt from ${brand.name}`} className={className} data-variant="receipt" data-status={status}>
      <AutoHeight>
        <Header brand={brand} source={brand.name} meta={date} />
        <div className={c.amountRow}>
          <Stack gap={0}>
            <p className={c.amount} data-muted={status === "cancelled" || status === "refund-pending" ? "" : undefined}>
              {shown}
            </p>
            <span className={c.method}>
              {line[status]} <PayMethod brand={network} label={method} />
            </span>
          </Stack>
          {pill[status]}
        </div>

        {lines.length > 0 && (
          <>
            <div className={c.items}>
              {lines.map((item, i) => (
                <Item key={`${item.name}-${i}`} item={item} />
              ))}
            </div>
            <Rows
              rows={[
                { label: "Subtotal", value: subtotal },
                ...(tax ? [{ label: taxLabel, value: tax }] : []),
                { label: refund ? "Refund" : "Total", value: sum, total: true },
              ]}
            />
          </>
        )}

        {status === "refund-pending" && (
          <Notice>
            <b>Approved by {brand.name}.</b> {note ?? "Banks usually take 3 to 5 business days to show it."}
          </Notice>
        )}
        {status === "cancelled" && (
          <Notice tone="good">
            <b>Cancelled. You keep access until {accessUntil}.</b> {note ?? "Nothing else is charged after that."}
          </Notice>
        )}

        <div className={c.amountRow}>
          <div className={c.idLine}>
            <Fine>Receipt {receiptId}</Fine>
            <CopyButton value={receiptId} label="Copy receipt number" />
          </div>
          <Button kind="quiet" icon={<Icon.download size={14} />} onClick={onDownload} aria-label="Download receipt as PDF">
            PDF
          </Button>
        </div>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Price watch: the agent keeps an eye on a price                            */
/* ------------------------------------------------------------------------ */

function Chart({
  history,
  dates,
  format,
  target,
  tone,
  muted,
}: {
  history: number[];
  dates?: string[];
  format: (n: number) => string;
  target?: number;
  tone?: "good";
  muted?: boolean;
}) {
  const W = 336;
  const H = 64;
  const pad = 6;
  const box = useRef<HTMLDivElement>(null);
  // Where the pointer is along the chart, 0 to 1, while hovering.
  const [hover, setHover] = useState<number | null>(null);
  if (history.length === 0) return null;
  const values = target !== undefined ? [...history, target] : history;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const n = history.length;
  // Every price gets its own stretch of the chart, the latest one included.
  const x = (i: number) => (i / n) * W;
  const y = (v: number) => pad + (1 - (v - min) / range) * (H - pad * 2);
  // Prices step, they do not glide: draw it as a stepped line.
  let d = `M0 ${y(history[0])}`;
  for (let i = 1; i < n; i++) d += ` H${x(i)} V${y(history[i])}`;
  d += ` H${W}`;
  const area = `${d} V${H} H0 Z`;
  const last = history[n - 1];

  // The value under the pointer: each price holds until the next step.
  const idx = hover === null ? -1 : Math.min(n - 1, Math.floor(hover * n));
  const hoverX = hover === null ? 0 : hover;
  // Beside the dot, at its height: right of it in the first half, left of it in the second.
  const dotY = idx >= 0 ? y(history[idx]) : 0;
  const tipTop = dotY - 11;
  // Switches side late, so a pass over most of the chart keeps the tip on one side.
  const tipSide = hoverX < 0.62 ? "translateX(12px)" : "translateX(calc(-100% - 12px))";
  const track = (event: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setHover(Math.min(1, Math.max(0, (event.clientX - r.left) / r.width)));
  };

  return (
    <div
      ref={box}
      className={c.chartWrap}
      data-hover={hover === null ? undefined : ""}
      onPointerMove={track}
      onPointerEnter={track}
      onPointerLeave={() => setHover(null)}
    >
      <svg className={c.chart} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" data-tone={tone} data-muted={muted ? "" : undefined} aria-hidden>
        <path className={c.chartArea} d={area} />
        {target !== undefined && <line className={c.chartTarget} x1="0" x2={W} y1={y(target)} y2={y(target)} />}
        <path className={c.chartLine} d={d} />
      </svg>
      <span className={c.chartDot} style={{ left: "100%", top: y(last) }} />
      {idx >= 0 && (
        <span className={c.chartHover} style={{ left: `calc((100% - 6px) * ${hoverX})` }} aria-hidden>
          <span className={c.chartRule} />
          <span className={c.chartHoverDot} data-tone={tone} style={{ top: y(history[idx]) }} />
          <span className={c.chartTip} style={{ top: tipTop, transform: tipSide }}>
            {dates?.[idx] ? <span className={c.chartTipDate}>{dates[idx]}</span> : null}
            {format(history[idx])}
          </span>
        </span>
      )}
    </div>
  );
}

function PriceWatch({
  merchant = BRANDS.cartwell,
  status = "watching",
  item = HEADPHONES,
  price,
  wasPrice = "$399.00",
  target = "$340.00",
  change = "−18%",
  since = "Dec 2",
  history,
  historyDates,
  targetValue = 340,
  checkedAt = "10:40",
  frequency = "every 6 hours",
  note,
  onBuy,
  onKeepWatching,
  onStop,
  onResume,
  onStatusChange,
  className,
}: Omit<PriceWatchProps, "variant">) {
  const [phase, setPhase] = useSynced<PriceWatchStatus>(status, onStatusChange);
  const series = history ?? (phase === "dropped" ? WATCH_HISTORY : WATCH_HISTORY.slice(0, 13));
  const latest = series[series.length - 1];
  const now = price ?? (latest !== undefined ? usd(latest) : "");
  const dropped = phase === "dropped";
  const quiet = phase === "stopped" || phase === "out-of-stock";

  const meta: Record<PriceWatchStatus, ReactNode> = {
    watching: `Since ${since}`,
    dropped: (
      <Pill tone="good" icon={<Icon.trendDown size={11} />}>
        {change}
      </Pill>
    ),
    "out-of-stock": <Pill tone="warn">Out of stock</Pill>,
    stopped: <Pill>Stopped</Pill>,
  };

  return (
    <Card
      label={`Price watch for ${item.name}`}
      announce={dropped ? `Price dropped to ${now}` : undefined}
      className={className}
      data-variant="price-watch"
      data-status={phase}
    >
      <AutoHeight>
        <Header brand={merchant} source={`Price watch at ${merchant.name}`} meta={meta[phase]} metaKey={phase} />
        <Item item={item} price={false} />
        <Crossfade k={dropped ? "dropped" : "base"}>
          <div>
          <p className={c.amount} data-tone={dropped ? "good" : undefined} data-muted={quiet ? "" : undefined}>
            {now}
            {dropped && (
              <s className={c.was}>
                <span className={c.sr}>was </span>
                {wasPrice}
              </s>
            )}
          </p>
          <Sub>{dropped ? `Below your target of ${target}` : `Tell me at ${target} or less`}</Sub>
          </div>
        </Crossfade>
        <Crossfade k={dropped ? "dropped" : "base"}>
          <Chart
            history={series}
            dates={historyDates ?? series.map((_, i) => `Dec ${2 + i}`)}
            format={usd}
            target={targetValue}
            tone={dropped ? "good" : undefined}
            muted={quiet}
          />
        </Crossfade>

        <Crossfade k={phase}>
          <>
          {phase === "watching" && (
            <div className={c.amountRow}>
              <Fine>
                Checks {frequency}, last at {checkedAt}
              </Fine>
              <Button
                kind="quiet"
                onClick={() => {
                  if (!onStop) return warnNoHandler("CommerceCard price-watch", "onStop");
                  onStop();
                  setPhase("stopped");
                }}
              >
                Stop
              </Button>
            </div>
          )}
          {dropped && (
            <Actions split>
              <Button
                onClick={() => {
                  if (!onKeepWatching) return warnNoHandler("CommerceCard price-watch", "onKeepWatching");
                  onKeepWatching();
                  setPhase("watching");
                }}
              >
                Keep watching
              </Button>
              <Button kind="primary" onClick={onBuy}>
                Review and buy
              </Button>
            </Actions>
          )}
          {phase === "out-of-stock" && (
            <Notice tone="warn">
              <b>Sold out at {merchant.name}.</b> {note ?? "I keep checking and tell you when it is back."}
            </Notice>
          )}
          {phase === "stopped" && (
            <div className={c.amountRow}>
              <Fine>Not checking anymore</Fine>
              <Button
                kind="quiet"
                icon={<Icon.refresh size={13} />}
                onClick={() => {
                  if (!onResume) return warnNoHandler("CommerceCard price-watch", "onResume");
                  onResume();
                  setPhase("watching");
                }}
              >
                Watch again
              </Button>
            </div>
          )}
          </>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Entry                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * Commerce cards for an agent that shops: approve a checkout, follow the
 * order to the door, keep the receipt and watch a price. Every prop has demo
 * data, so `<CommerceCard variant="order" />` renders a full card. Actions
 * only move the card on when you pass their handler.
 */
export function CommerceCard(props: CommerceCardProps) {
  switch (props.variant) {
    case "checkout": {
      const { variant: _v, ...rest } = props;
      return <Checkout {...rest} />;
    }
    case "order": {
      const { variant: _v, ...rest } = props;
      return <Order {...rest} />;
    }
    case "receipt": {
      const { variant: _v, ...rest } = props;
      return <Receipt {...rest} />;
    }
    case "price-watch": {
      const { variant: _v, ...rest } = props;
      return <PriceWatch {...rest} />;
    }
  }
}

export { BRANDS as COMMERCE_DEMO_BRANDS };
/** The price history chart of the price watch, with hover. */
export { Chart as PriceChart };
export type { Brand, LineItem };
