"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  Actions,
  Art,
  AutoHeight,
  Button,
  Card,
  CopyButton,
  Crossfade,
  Fine,
  Header,
  Icon,
  Item,
  Layers,
  MAP_POINTS,
  MapFrame,
  MapView,
  MAP_ASPECT,
  Notice,
  PayMethod,
  Pill,
  Rating,
  Reveal,
  Rows,
  Skeleton,
  Spinner,
  Stack,
  Sub,
  Thumb,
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
import { TextSwap } from "../shared/TextSwap";
import c from "./Commerce.module.css";

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

export const COMMERCE_VARIANTS = ["picks", "checkout", "order", "receipt", "price-watch"] as const;
export type CommerceVariant = (typeof COMMERCE_VARIANTS)[number];

export const PICKS_STATUSES = ["searching", "ready", "comparing", "chosen", "sold-out", "empty", "stopped"] as const;
export type PicksStatus = (typeof PICKS_STATUSES)[number];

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

export const PRICE_WATCH_STATUSES = ["watching", "dropped", "review", "paying", "paid", "failed", "out-of-stock", "stopped"] as const;
export type PriceWatchStatus = (typeof PRICE_WATCH_STATUSES)[number];

export const COMMERCE_STATUSES = {
  picks: PICKS_STATUSES,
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

/** One product the agent suggests. */
export type ProductPick = LineItem & {
  /** Keeps the selection on the product when the list changes. The name is used without one. */
  id?: string;
  /** The price as a number, so the comparison can mark the lowest one. */
  amount?: number;
  /** Why it made the list, in two or three words: "Best match", "Lightest". */
  tag?: string;
  /** One sentence for this person, shown while the pick is selected. */
  reason?: string;
  /** 0 to 5. Left out, no rating is shown. */
  rating?: number;
  soldOut?: boolean;
};

/** One line of the comparison: a value per pick, in the same order. */
export type CompareRow = {
  label: string;
  values: string[];
  /** Index of the pick that wins this line, or several on a tie. */
  best?: number | number[];
};

export type PicksProps = Omit<Base<PicksStatus>, "merchant"> & {
  variant: "picks";
  /** What was asked for: "Headphones for long flights". */
  title?: string;
  /** The conditions the agent worked with: "Noise cancelling, under $300". */
  brief?: string;
  /** Best match first. Two or three work best. May be empty while searching. */
  picks?: ProductPick[];
  /** Index of the selected pick. The card also moves it on its own. */
  selected?: number;
  onSelect?: (index: number, pick: ProductPick) => void;
  /** Lines of the comparison; the price is always the first one. Without them there is no Compare button. */
  compare?: CompareRow[];
  /** "24 offers checked" */
  checked?: string;
  /** What the agent is doing while it searches. */
  progress?: string;
  /** The pick was accepted. Leads into a checkout, nothing is bought here. Return false (or throw) to stay. */
  onChoose?: (index: number, pick: ProductPick) => void | boolean | Promise<void | boolean>;
  /** The person went back to the picks after choosing: cancel a checkout you opened for it. */
  onChangePick?: () => void;
  /** Searches again after nothing was found or the search was stopped. Drive `status` from here on. */
  onMore?: () => void;
  /** Stops a running search. */
  onStop?: () => void;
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
  /** Subscription receipts: cancels the plan. Return false (or throw) to keep it. */
  onCancel?: () => void | boolean | Promise<void | boolean>;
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
  /** Leads into a checkout of your own. With `onPay` the card turns into the checkout itself. */
  onBuy?: () => void;
  /** "Review and buy" opens the checkout in this card; this runs when Pay is pressed. Return false or throw to land on "failed". */
  onPay?: () => void | boolean | Promise<void | boolean>;
  onDecline?: () => void;
  /** The checkout this card turns into. */
  checkout?: Pick<CheckoutProps, "subtotal" | "shipping" | "tax" | "taxLabel" | "total" | "shipTo" | "payWith" | "cardBrand" | "expiresIn" | "paidAt" | "orderId">;
  onKeepWatching?: () => void;
  onStop?: () => void;
  onResume?: () => void;
};

export type CommerceCardProps = PicksProps | CheckoutProps | OrderProps | ReceiptProps | PriceWatchProps;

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

const PICKS: ProductPick[] = [
  {
    name: "Aero ANC",
    price: "$279.00",
    amount: 279,
    rating: 4.7,
    art: "headphones",
    tag: "Best match",
    reason: "Blocks the most engine noise and lasts a return flight on one charge.",
  },
  {
    name: "Halo Buds",
    price: "$189.00",
    amount: 189,
    rating: 4.5,
    art: "earbuds",
    tag: "Smallest",
    reason: "Fits a jacket pocket, but you charge it once on a long flight.",
  },
  {
    name: "Drift Lite",
    price: "$149.00",
    amount: 149,
    rating: 4.3,
    art: "on-ear",
    tag: "Best price",
    reason: "Light and cheap. Voices nearby still come through.",
  },
];

const PICKS_COMPARE: CompareRow[] = [
  { label: "Battery", values: ["40 h", "8 h", "32 h"], best: 0 },
  { label: "Weight", values: ["254 g", "46 g", "168 g"], best: 1 },
  { label: "Noise", values: ["−38 dB", "−32 dB", "−18 dB"], best: 0 },
];

const WATCH_HISTORY = [399, 399, 389, 399, 379, 379, 369, 389, 359, 359, 354, 349, 349, 345, 339, 329];

const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------------ */
/* Picks: what the agent found, side by side, before anything is bought      */
/* ------------------------------------------------------------------------ */

function PickImage({ item }: { item: ProductPick }) {
  return item.image ? (
    <img src={item.image} alt="" className={c.pickPhoto} data-opaque={item.opaque ? "" : undefined} />
  ) : (
    <Art art={item.art} tint="transparent" size={72} />
  );
}

const pickKey = (item?: ProductPick) => item && (item.id ?? item.name);

/** The lowest price, marked only when every pick says its amount as a number: price texts differ per country. */
function cheapest(items: ProductPick[]) {
  const open = items.filter((item) => !item.soldOut);
  if (open.length < 2 || open.some((item) => item.amount === undefined)) return [];
  const low = Math.min(...open.map((item) => item.amount as number));
  return items.flatMap((item, i) => (!item.soldOut && item.amount === low ? [i] : []));
}

function Picks({
  status = "ready",
  title,
  brief,
  picks,
  selected = 0,
  compare,
  checked,
  progress = "Reading reviews and comparing prices.",
  note,
  onSelect,
  onChoose,
  onChangePick,
  onMore,
  onStop,
  onStatusChange,
  className,
}: Omit<PicksProps, "variant">) {
  const demo = picks === undefined;
  const list = picks ?? PICKS;
  const [step, setPhase] = useSynced<PicksStatus>(status, onStatusChange);
  // Selection and sell-outs follow the product, not its place: results can arrive late or in a new order.
  const [wanted, setWanted] = useState(() => pickKey(list[selected]));
  const [lost, setLost] = useState(() => (status === "sold-out" ? pickKey(list[selected]) : undefined));
  const [seen, setSeen] = useState({ status, selected });
  const [choosing, setChoosing] = useState(false);
  const footer = useRef<HTMLDivElement>(null);
  const refocus = useRef(false);
  const latest = useRef(status);

  if (seen.status !== status || seen.selected !== selected) {
    setSeen({ status, selected });
    if (seen.selected !== selected) setWanted(pickKey(list[selected]));
    // The pick that was selected when the news came in is the one that went. Coming back from the comparison is no news.
    if (seen.status !== status && status === "sold-out" && seen.status !== "comparing") setLost(wanted ?? pickKey(list[0]));
    if (status === "searching") setLost(undefined);
  }

  const flagged = list.some((item) => item.soldOut);
  const items = list.map((item) => (!flagged && lost !== undefined && pickKey(item) === lost ? { ...item, soldOut: true } : item));
  const gone = items.find((item) => item.soldOut);
  const free = (i: number) => (items[i] && !items[i].soldOut ? i : -1);
  const kept = free(items.findIndex((item) => pickKey(item) === wanted));
  const first = items.findIndex((item) => !item.soldOut);
  /** Index of the selected pick, -1 when there is nothing left to select. */
  const current = kept >= 0 ? kept : free(selected) >= 0 ? selected : first;
  const pick = items[current] as ProductPick | undefined;

  // Without picks there is nothing to choose from, whatever the status says.
  const phase: PicksStatus = !items.length && step !== "searching" && step !== "stopped" ? "empty" : step;
  const searching = phase === "searching";
  const comparing = phase === "comparing";
  const chosen = phase === "chosen";
  const none = phase === "empty" || phase === "stopped";
  const view = none ? "none" : comparing ? "compare" : "gallery";
  // The comparison is a look at the same picks: it keeps their pill.
  const base: PicksStatus = comparing ? (gone ? "sold-out" : "ready") : phase;
  // Placeholders while the first results are still on their way.
  const tiles: ProductPick[] = items.length ? items : [0, 1, 2].map((i) => ({ id: `wait-${i}`, name: "" }));
  const rows = compare ?? (demo ? PICKS_COMPARE : []);
  const comparable = items.length > 1 && rows.length > 0;
  const lines: CompareRow[] = [
    { label: "Price", values: items.map((item) => (item.soldOut ? "Sold out" : (item.price ?? ""))), best: cheapest(items) },
    ...rows,
  ];
  const heading = title ?? (demo ? "Headphones for long flights" : "What I found");
  const terms = brief ?? (demo ? "Noise cancelling, under $300" : undefined);
  const count = checked ?? (demo ? "24 offers checked" : undefined);

  useEffect(() => {
    latest.current = status;
  }, [status]);

  // A button that replaced the one just pressed takes over the focus.
  useEffect(() => {
    if (!refocus.current || choosing) return;
    refocus.current = false;
    const raf = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active.isConnected && !active.closest("[data-out]")) return;
      const buttons = Array.from(footer.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
      buttons.filter((el) => !el.closest("[data-out]")).at(-1)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [phase, choosing]);

  const go = (next: PicksStatus) => {
    refocus.current = true;
    setPhase(next);
  };

  const select = (i: number) => {
    if (i === current || items[i].soldOut) return;
    setWanted(pickKey(items[i]));
    onSelect?.(i, items[i]);
  };

  const choose = async () => {
    if (!pick) return;
    if (!onChoose) return warnNoHandler("CommerceCard picks", "onChoose");
    const before = latest.current;
    refocus.current = true;
    setWanted(pickKey(pick));
    setChoosing(true);
    try {
      const [result] = await Promise.all([onChoose(current, pick), new Promise((r) => window.setTimeout(r, 600))]);
      // News from outside in the meantime (it sold out) wins over the choice.
      if (result !== false && latest.current === before) go("chosen");
    } catch {
      // Stays on the picks, so the person can try again.
    } finally {
      setChoosing(false);
    }
  };

  const more = () => {
    if (!onMore) return warnNoHandler("CommerceCard picks", "onMore");
    setLost(undefined);
    // First the status, then the call: results that are already there are not overwritten.
    go("searching");
    onMore();
  };

  const stop = () => {
    if (!onStop) return warnNoHandler("CommerceCard picks", "onStop");
    go("stopped");
    onStop();
  };

  // One tab stop for the group; the arrows move the selection and skip what is sold out.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    if (current < 0) return;
    let next = current;
    do next = (next + step + items.length) % items.length;
    while (items[next].soldOut && next !== current);
    select(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };

  const radio = (item: ProductPick, i: number) => ({
    type: "button" as const,
    role: "radio",
    "aria-checked": !searching && i === current,
    tabIndex: i === Math.max(0, current) ? 0 : -1,
    disabled: searching || !item.name || chosen || choosing || item.soldOut,
    onClick: () => select(i),
  });

  const meta: Record<PicksStatus, ReactNode> = {
    searching: <Pill icon={<Spinner size={11} />}>Searching</Pill>,
    ready: count,
    comparing: count,
    chosen: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Picked
      </Pill>
    ),
    "sold-out": <Pill tone="warn">Sold out</Pill>,
    empty: <Pill>No match</Pill>,
    stopped: <Pill>Stopped</Pill>,
  };

  const reason = searching ? (
    (note ?? progress)
  ) : !pick ? (
    <>
      <b data-tone="warn">All of them sold out.</b> {note ?? "I can look for others that fit."}
    </>
  ) : chosen ? (
    <>
      <b>{pick.name} it is.</b> {note ?? "The checkout comes next. Nothing is charged until you approve it."}
    </>
  ) : phase === "sold-out" && gone && current === first ? (
    <>
      <b data-tone="warn">{gone.name} just sold out.</b> {note ?? `${pick.name} is the next best match for you.`}
    </>
  ) : (
    <>
      {pick.tag && <b>{pick.tag}.</b>} {pick.reason}
    </>
  );

  const found = `${items.length} ${items.length === 1 ? "pick" : "picks"}`;
  const announce: Partial<Record<PicksStatus, string>> = {
    searching: "Searching",
    ready: `${found} found`,
    chosen: pick && `${pick.name} picked`,
    "sold-out": gone && `${gone.name} sold out`,
    empty: "Nothing found",
    stopped: "Search stopped",
  };

  const vars = { "--n": tiles.length } as CSSProperties;

  return (
    <Card
      label={heading}
      busy={searching || choosing}
      announce={announce[phase]}
      className={className}
      data-variant="picks"
      data-status={phase}
    >
      <AutoHeight>
        <Header icon="search" source={searching ? "Looking for you" : none ? "Product search" : `${found} for you`} working={searching} meta={meta[base]} metaKey={base} />
        <Stack gap={0}>
          <Title>{heading}</Title>
          {terms && <Sub one>{terms}</Sub>}
        </Stack>

        <Crossfade k={view}>
          <>
          {view === "gallery" && (
            <div className={c.gallery} data-phase={phase}>
              <div className={c.pickGrid} style={vars} role="radiogroup" aria-label={heading} onKeyDown={onKeyDown}>
                {tiles.map((item, i) => (
                  <button
                    key={i}
                    {...radio(item, i)}
                    className={c.pick}
                    data-on={!searching && i === current ? "" : undefined}
                    data-gone={item.soldOut ? "" : undefined}
                    aria-label={searching ? "Searching" : [item.name, item.soldOut ? "sold out" : item.price, item.rating && `rated ${item.rating} out of 5`].filter(Boolean).join(", ")}
                    style={{ "--d": `${i * 60}ms` } as CSSProperties}
                  >
                    {/* Placeholder and product share one box, so results land without moving anything. */}
                    <span className={c.pickTile}>
                      <Skeleton width="100%" height={92} radius={8} />
                      <span className={c.pickArt}>
                        <PickImage item={item} />
                      </span>
                      <span className={c.pickCheck} aria-hidden>
                        <Icon.check size={10} />
                      </span>
                    </span>
                    <span className={c.pickText}>
                      <span className={c.pickWait} aria-hidden>
                        <Skeleton width="78%" height={9} radius={4} />
                        <Skeleton width="48%" height={9} radius={4} />
                      </span>
                      <span className={c.pickInfo}>
                        <span className={c.pickName}>{item.name}</span>
                        <span className={c.pickMeta}>
                          <span>{item.soldOut ? "Sold out" : item.price}</span>
                          {item.rating !== undefined && !item.soldOut && <Rating value={item.rating} />}
                        </span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              <Crossfade k={searching || chosen ? phase : `${phase}:${pickKey(pick)}`}>
                <p className={c.reason}>{reason}</p>
              </Crossfade>
            </div>
          )}

          {view === "compare" && (
            <div className={c.compare} style={vars}>
              <div className={c.compareInner}>
              {items.map((item, i) => (
                <span key={pickKey(item)} className={c.compareMark} data-on={i === current ? "" : undefined} style={{ "--c": i } as CSSProperties} aria-hidden />
              ))}
              <div className={c.compareHead} role="radiogroup" aria-label={heading} onKeyDown={onKeyDown}>
                <span />
                {items.map((item, i) => (
                  <button key={i} {...radio(item, i)} className={c.comparePick} data-gone={item.soldOut ? "" : undefined}>
                    <span className={c.compareArt}>
                      <PickImage item={item} />
                    </span>
                    <span className={c.compareName}>{item.name}</span>
                  </button>
                ))}
              </div>
              <table className={c.compareTable}>
                <colgroup>
                  <col className={c.compareLabel} />
                  {items.map((_, i) => (
                    <col key={i} />
                  ))}
                </colgroup>
                <thead className={c.sr}>
                  <tr>
                    <th scope="col">Detail</th>
                    {items.map((item, i) => (
                      <th key={i} scope="col">
                        {item.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.label}>
                      <th scope="row">{line.label}</th>
                      {items.map((item, i) => (
                        <td key={i} data-best={!item.soldOut && [line.best ?? []].flat().includes(i) ? "" : undefined}>
                          {line.values[i] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}

          {phase === "empty" && (
            <Notice icon={<Icon.search size={14} />}>
              <b>Nothing fits yet.</b> {note ?? "I can look at more stores or loosen one of your conditions."}
            </Notice>
          )}
          {phase === "stopped" && (
            <Notice icon={<Icon.pause size={14} />}>
              <b>You stopped the search.</b> {note ?? "Nothing was bought."}
            </Notice>
          )}
          </>
        </Crossfade>

        <div ref={footer}>
          <Crossfade k={searching ? "searching" : none ? "none" : chosen ? "chosen" : "open"}>
            <>
            {searching && (
              <Button block onClick={stop}>
                Stop searching
              </Button>
            )}
            {none && (
              <Button block icon={<Icon.refresh size={13} />} onClick={more}>
                {phase === "empty" ? "Search wider" : "Search again"}
              </Button>
            )}
            {chosen && (
              <Button
                block
                onClick={() => {
                  go(gone ? "sold-out" : "ready");
                  onChangePick?.();
                }}
              >
                Change pick
              </Button>
            )}
            {!searching && !none && !chosen && (
              <Actions split={comparable}>
                {comparable && (
                  <Button disabled={choosing} onClick={() => setPhase(comparing ? (gone ? "sold-out" : "ready") : "comparing")}>
                    <TextSwap value={comparing ? "back" : "compare"} align="center">
                      {comparing ? "Back to picks" : "Compare"}
                    </TextSwap>
                  </Button>
                )}
                {pick ? (
                  <Button kind="primary" block={!comparable} loading={choosing} onClick={choose}>
                    Review and buy
                  </Button>
                ) : (
                  <Button kind="primary" block={!comparable} onClick={more}>
                    Search again
                  </Button>
                )}
              </Actions>
            )}
            </>
          </Crossfade>
        </div>
      </AutoHeight>
    </Card>
  );
}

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
        <div className={c.orderHead}>
        {first && <Thumb item={first} size={54} />}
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
        </div>

        <Reveal show={status === "out-for-delivery"} gap={14}>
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
        </Reveal>

        <Track steps={steps} current={ORDER_STEP[status]} tone={tone} label={returnFlow ? "Return progress" : "Delivery progress"} />

        {/* The outcome region crossfades as a whole, but only when it says something else: on the way it stays put. */}
        <Crossfade k={["delayed", "issue", "cancelled", "refunded"].includes(status) ? status : shipped ? "moving" : "placed"}>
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
  onCancel,
  onStatusChange,
  className,
}: Omit<ReceiptProps, "variant">) {
  const [phase, setPhase] = useSynced<ReceiptStatus>(status, onStatusChange);
  const [cancelling, setCancelling] = useState(false);
  const subscription = (kind ?? (phase === "cancelled" ? "subscription" : "order")) === "subscription";
  const brand = merchant ?? (subscription ? BRANDS.cloudnest : BRANDS.voltra);
  const lines = items ?? (subscription ? [] : [KEYBOARD, CHARGER]);
  const sum = total ?? (subscription ? "$9.99" : "$164.00");
  const shown = amount ?? (subscription ? plan : sum);
  // Demo: the subscription is billed to a Mastercard, orders to a Visa.
  const method = payWith ?? (subscription ? "Mastercard ending 8210" : "Visa ending 4242");
  const network = cardBrand ?? (subscription ? "mastercard" : "visa");
  const refund = phase === "refund-pending" || phase === "refunded";

  const cancel = async () => {
    if (!onCancel) return warnNoHandler("CommerceCard receipt", "onCancel");
    setCancelling(true);
    try {
      const [result] = await Promise.all([onCancel(), new Promise((r) => window.setTimeout(r, 600))]);
      if (result !== false) setPhase("cancelled");
    } finally {
      setCancelling(false);
    }
  };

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

  // For screen readers only: next to the logo and the status pill it would say things twice.
  const line: Record<ReceiptStatus, string> = {
    paid: subscription ? "Billed to" : "Paid with",
    "refund-pending": "Refund to",
    refunded: "Refunded to",
    cancelled: "Billed to",
  };

  return (
    <Card label={`Receipt from ${brand.name}`} announce={phase === "cancelled" ? "Plan cancelled" : undefined} className={className} data-variant="receipt" data-status={phase}>
      <AutoHeight>
        <Header brand={brand} source={brand.name} meta={date} />
        <div className={c.amountRow}>
          <Stack gap={0}>
            <p className={c.amount} data-muted={phase === "refund-pending" ? "" : undefined}>
              {subscription ? (
                // A cancelled plan is crossed out: the line draws itself from left to right.
                <span className={c.plan} data-off={phase === "cancelled" ? "" : undefined}>
                  {phase === "cancelled" && <span className={c.sr}>No longer billed: </span>}
                  {shown}
                </span>
              ) : (
                shown
              )}
            </p>
            <span className={c.method}>
              <span className={c.sr}>{line[phase]} </span>
              <PayMethod brand={network} label={method} />
            </span>
          </Stack>
          <Crossfade k={phase} align="end">
            {pill[phase]}
          </Crossfade>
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

        {phase === "refund-pending" && (
          <Notice>
            <b>Approved by {brand.name}.</b> {note ?? "Banks usually take 3 to 5 business days to show it."}
          </Notice>
        )}
        {subscription && (phase === "paid" || phase === "cancelled") ? (
          // As tall as the button it replaces: cancelling changes the card in place, without resizing it.
          <Crossfade k={phase} className={c.planEnd}>
            {phase === "cancelled" ? (
              <Notice tone="good">
                <b>You keep access until {accessUntil}.</b>
                {note && <> {note}</>}
              </Notice>
            ) : (
              <Button block loading={cancelling} onClick={cancel}>
                Cancel plan
              </Button>
            )}
          </Crossfade>
        ) : (
          phase === "cancelled" && (
            <Notice tone="good">
              <b>Cancelled. You keep access until {accessUntil}.</b> {note ?? "Nothing else is charged after that."}
            </Notice>
          )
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
  const tipTop = dotY - 9;
  // Switches side late, so a pass over most of the chart keeps the tip on one side.
  const tipSide = hoverX < 0.62 ? "translateX(12px)" : "translateX(calc(-100% - 12px))";
  const track = (event: React.PointerEvent) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    // The line ends 6px before the box does (room for the end dot): measure on the same width it is drawn on.
    const width = r.width * (1 - 6 / (box.current?.offsetWidth || W));
    setHover(Math.min(1, Math.max(0, (event.clientX - r.left) / width)));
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
  checkout = {},
  onBuy,
  onPay,
  onDecline,
  onKeepWatching,
  onStop,
  onResume,
  onStatusChange,
  className,
}: Omit<PriceWatchProps, "variant">) {
  const [phase, setPhase] = useSynced<PriceWatchStatus>(status, onStatusChange);
  const deciding = phase === "review" || phase === "paying" || phase === "failed";
  const buying = deciding || phase === "paid";
  // One card from the dropped price to the receipt: it never changes its size on the way.
  const inPlace = buying || (phase === "dropped" && !!onPay);
  const series = history ?? (phase === "dropped" || buying ? WATCH_HISTORY : WATCH_HISTORY.slice(0, 13));
  const latest = series[series.length - 1];
  const now = price ?? (latest !== undefined ? usd(latest) : "");
  const dropped = phase === "dropped" || buying;
  const total = checkout.total ?? now;
  const payWith = checkout.payWith ?? "Visa ending 4242";

  const pay = async () => {
    if (!onPay) return warnNoHandler("CommerceCard price-watch", "onPay");
    setPhase("paying");
    try {
      const [result] = await Promise.all([onPay(), new Promise((r) => window.setTimeout(r, 600))]);
      setPhase(result === false ? "failed" : "paid");
    } catch {
      setPhase("failed");
    }
  };
  const quiet = phase === "stopped" || phase === "out-of-stock";

  const meta: Record<PriceWatchStatus, ReactNode> = {
    watching: `Since ${since}`,
    dropped: (
      <Pill tone="good" icon={<Icon.trendDown size={11} />}>
        {change}
      </Pill>
    ),
    review: <Pill>Needs approval</Pill>,
    paying: <Pill icon={<Spinner size={11} />}>Paying</Pill>,
    paid: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Paid
      </Pill>
    ),
    failed: <Pill tone="bad">Payment failed</Pill>,
    "out-of-stock": <Pill tone="warn">Out of stock</Pill>,
    stopped: <Pill>Stopped</Pill>,
  };

  const amount = (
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
  );
  const chart = (
          <Chart
            history={series}
            dates={historyDates ?? series.map((_, i) => `Dec ${2 + i}`)}
            format={usd}
            target={targetValue}
            tone={dropped ? "good" : undefined}
            muted={quiet}
          />
  );
  const keep = () => {
    if (!onKeepWatching) return warnNoHandler("CommerceCard price-watch", "onKeepWatching");
    onKeepWatching();
    setPhase("watching");
  };

  return (
    <Card
      label={`Price watch for ${item.name}`}
      busy={phase === "paying"}
      announce={{ dropped: `Price dropped to ${now}`, paying: "Paying", paid: `Paid ${total}`, failed: "Payment failed" }[phase as string]}
      className={className}
      data-variant="price-watch"
      data-status={phase}
    >
      <AutoHeight>
        <Header brand={merchant} source={buying ? merchant.name : `Price watch at ${merchant.name}`} meta={meta[phase]} metaKey={phase} />
        <Item item={{ ...item, price: total }} priceHidden={!buying} />
        {inPlace ? (
          <>
            <Layers
              k={buying ? "checkout" : "watch"}
              align="end"
              layers={{
                watch: (
                  <Stack gap={12}>
                    {amount}
                    {chart}
                  </Stack>
                ),
                checkout: (
                  <Stack gap={12}>
                    <Rows
                      rows={[
                        { label: "Subtotal", value: checkout.subtotal ?? now },
                        { label: "Shipping", value: checkout.shipping ?? "Free" },
                        ...(checkout.tax ? [{ label: checkout.taxLabel ?? "Tax", value: checkout.tax }] : []),
                        { label: "Total", value: total, total: true },
                      ]}
                    />
                    <Rows
                      rows={[
                        { label: "Ship to", value: <span>{checkout.shipTo ?? "Alex M., 245 W 17th St, New York"}</span> },
                        { label: "Pay with", value: <PayMethod brand={checkout.cardBrand ?? "visa"} label={payWith} /> },
                      ]}
                    />
                  </Stack>
                ),
              }}
            />
            <Layers
              k={phase === "paid" ? "done" : "act"}
              align="center"
              layers={{
                act: (
                  <Stack gap={8}>
                    {/* The same two buttons all the way: only their labels change. */}
                    <Actions split>
                      <Button
                        disabled={phase === "paying"}
                        onClick={() => {
                          if (!buying) return keep();
                          onDecline?.();
                          setPhase("dropped");
                        }}
                      >
                        <TextSwap value={buying ? "decline" : "keep"} align="center">
                          {buying ? "Decline" : "Keep watching"}
                        </TextSwap>
                      </Button>
                      <Button kind="primary" loading={phase === "paying"} onClick={() => (buying ? pay() : setPhase("review"))}>
                        <TextSwap value={buying ? "pay" : "review"} align="center">
                          {buying ? `Pay ${total}` : "Review and buy"}
                        </TextSwap>
                      </Button>
                    </Actions>
                    <Layers
                      k={phase === "failed" ? "failed" : buying ? "open" : "watch"}
                      layers={{
                        watch: (
                          <Fine>
                            Checks {frequency}, last at {checkedAt}
                          </Fine>
                        ),
                        open: <Fine>Not charged until you approve. Expires in {checkout.expiresIn ?? "10 min"}.</Fine>,
                        failed: <Fine className={c.failed}>{note ?? "Your card was declined. Nothing was charged."}</Fine>,
                      }}
                    />
                  </Stack>
                ),
                done: (
                  <Notice tone="good">
                    <b>
                      Paid {total} at {checkout.paidAt ?? "10:52"}.
                    </b>{" "}
                    {(phase === "paid" && note) || `Order ${checkout.orderId ?? "4003387956"} is placed with ${merchant.name}.`}
                  </Notice>
                ),
              }}
            />
          </>
        ) : (
          <>
            <Crossfade k={dropped ? "dropped" : "base"}>{amount}</Crossfade>
            <Crossfade k={dropped ? "dropped" : "base"}>{chart}</Crossfade>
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
                onClick={keep}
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
          </>
        )}
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Entry                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * Commerce cards for an agent that shops: pick from what it found, approve a
 * checkout, follow the order to the door, keep the receipt and watch a price. Every prop has demo
 * data, so `<CommerceCard variant="order" />` renders a full card. Actions
 * only move the card on when you pass their handler.
 */
export function CommerceCard(props: CommerceCardProps) {
  switch (props.variant) {
    case "picks": {
      const { variant: _v, ...rest } = props;
      return <Picks {...rest} />;
    }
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
