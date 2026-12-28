"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  Actions,
  AutoHeight,
  Avatar,
  Button,
  Card,
  Crossfade,
  useEasedProgress,
  CopyButton,
  Facts,
  Fine,
  Header,
  Icon,
  Logo,
  MAP_ASPECT,
  MAP_POINTS,
  MapFrame,
  MapSprite,
  MapView,
  Notice,
  Pill,
  Rating,
  Reveal,
  Skeleton,
  Stack,
  Sub,
  Spinner,
  Title,
  Was,
  useSynced,
  warnNoHandler,
  type Brand,
  type GeoPoint,
  type MapRequest,
  type RenderMap,
} from "../shared/AgentCard";
import { BRANDS } from "../shared/brands";
import { TextSwap } from "../shared/TextSwap";
import { AIRCRAFT, CARS, vehicleArt, type AircraftModel, type CarModel, type VehicleArt } from "./vehicles";
import { landPath, project } from "./world";
import t from "./Travel.module.css";

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

export const TRAVEL_VARIANTS = ["place", "ride", "flight"] as const;
export type TravelVariant = (typeof TRAVEL_VARIANTS)[number];

export const PLACE_STATUSES = ["open", "closing-soon", "closed", "loading"] as const;
export type PlaceStatus = (typeof PLACE_STATUSES)[number];

export const RIDE_STATUSES = ["review", "searching", "no-drivers", "arriving", "arrived", "on-trip", "completed", "cancelled"] as const;
export type RideStatus = (typeof RIDE_STATUSES)[number];

export const FLIGHT_STATUSES = ["scheduled", "boarding", "delayed", "gate-change", "in-air", "landed", "cancelled"] as const;
export type FlightStatus = (typeof FLIGHT_STATUSES)[number];

export const TRAVEL_STATUSES = {
  place: PLACE_STATUSES,
  ride: RIDE_STATUSES,
  flight: FLIGHT_STATUSES,
} as const;

type Base = { className?: string };

export type PlaceProps = Base & {
  variant: "place";
  status?: PlaceStatus;
  name?: string;
  category?: string;
  rating?: number;
  reviews?: string;
  price?: string;
  address?: string;
  /** "12 min walk" */
  distance?: string;
  /** "Open until 22:00" style hours for each status. */
  hours?: string;
  opensAt?: string;
  closesAt?: string;
  source?: Brand;
  /** The place's own logo, in a tile beside its name and rating. Without it the name stands alone. */
  logo?: Brand;
  /** Where the place is, for a real map. */
  coords?: GeoPoint;
  /** Where the person is, for a real map. */
  you?: GeoPoint;
  /** Draws a real map. Without it the card shows its placeholder map. */
  renderMap?: RenderMap;
  onDirections?: () => void;
  onCall?: () => void;
  onWebsite?: () => void;
};

export type Driver = { name: string; rating: number; car: string; plate: string; photo?: string };

export type RideProps = Base & {
  variant: "ride";
  status?: RideStatus;
  service?: Brand;
  tier?: string;
  driver?: Driver;
  pickup?: string;
  dropoff?: string;
  /** Minutes until pickup while arriving. */
  arrivesIn?: number;
  /** The car on the map: one of `CAR_MODELS`, your own picture from above, or "marker" for a plain round one. */
  vehicle?: CarModel | "marker" | VehicleArt;
  /** Free waiting time ends at this time once the driver arrived. */
  waitUntil?: string;
  dropoffAt?: string;
  fare?: string;
  estimate?: string;
  /** 0 to 1 along the route while on the trip. */
  progress?: number;
  pickupCoords?: GeoPoint;
  dropoffCoords?: GeoPoint;
  driverCoords?: GeoPoint;
  /** The trip route, pickup to drop-off, for a real map. */
  route?: GeoPoint[];
  /** Draws a real map. Without it the card shows its placeholder map. */
  renderMap?: RenderMap;
  /** Replaces the explanation in the notice of the current status. */
  note?: ReactNode;
  onStatusChange?: (status: RideStatus) => void;
  /** Confirms the quote. Without it the card stays on review. */
  onRequest?: () => void;
  onCall?: () => void;
  onCancel?: () => void;
  onRetry?: () => void;
  onShare?: () => void;
  onRate?: (stars: number) => void;
};

export type Airport = { code: string; city: string; time: string; newTime?: string; coords?: GeoPoint };

export type FlightProps = Base & {
  variant: "flight";
  status?: FlightStatus;
  airline?: Brand;
  flight?: string;
  date?: string;
  from?: Airport;
  to?: Airport;
  duration?: string;
  /** Time left while in the air, "5h 25m". */
  remaining?: string;
  terminal?: string;
  arrivalTerminal?: string;
  gate?: string;
  /** The gate before a gate change. */
  oldGate?: string;
  boarding?: string;
  /** Boarding time after a delay. */
  newBoarding?: string;
  seat?: string;
  belt?: string;
  delay?: string;
  /** The plane on the map: one of `AIRCRAFT_MODELS`, your own picture from above, or "marker" for a plain round one. */
  aircraft?: AircraftModel | "marker" | VehicleArt;
  /** 0 to 1 while in the air. */
  progress?: number;
  confirmation?: string;
  /** A replacement found after a cancellation. */
  alternative?: { flight: string; time: string };
  /** Draws a map of your own. Without it the card draws its dotted world map, which needs `coords` on both airports. */
  renderMap?: RenderMap;
  /** Replaces the explanation in the notice of the current status. */
  note?: ReactNode;
  onBoardingPass?: () => void;
  onRebook?: () => void;
  onOptions?: () => void;
};

export type TravelCardProps = PlaceProps | RideProps | FlightProps;

/* ------------------------------------------------------------------------ */
/* Place: a spot on a map                                                    */
/* ------------------------------------------------------------------------ */

const PLACE_PIN: [number, number] = [214, 58];
const PLACE_YOU: [number, number] = [118, 118];
const PLACE_WALK: [number, number][] = [
  [118, 118],
  [118, 96],
  [214, 96],
  [214, 58],
];

function Place({
  status = "open",
  name: given,
  category = "Café",
  rating = 4.6,
  reviews = "812",
  price = "$$",
  address = "214 Bleecker St, West Village",
  distance = "12 min walk",
  hours,
  opensAt = "08:00",
  closesAt = "22:00",
  source = BRANDS.wayfind,
  logo: tile,
  coords = { lat: 40.7302, lng: -74.0028 },
  you = { lat: 40.7359, lng: -73.9911 },
  renderMap,
  onDirections,
  onCall,
  onWebsite,
  className,
}: Omit<PlaceProps, "variant">) {
  const name = given ?? BRANDS.fernfig.name;
  // The demo place brings its own logo; a place of yours only shows the one you pass.
  const logo = tile ?? (given === undefined ? BRANDS.fernfig : undefined);
  if (status === "loading") {
    return (
      <Card label="Loading place" busy className={className} data-variant="place" data-status="loading">
        <AutoHeight>
          <Skeleton width="100%" height={0} style={{ aspectRatio: "340 / 150", height: "auto", borderRadius: 8 }} />
          <Stack gap={2}>
            <div className={t.place} data-logo={logo ? "" : undefined}>
              {logo && <Skeleton width={38} height={38} radius={9} />}
              <Stack gap={2}>
                <Skeleton width="46%" height={14} style={{ margin: "3px 0" }} />
                <Skeleton width="52%" height={11} style={{ margin: "3.5px 0" }} />
              </Stack>
            </div>
            <Skeleton width="70%" height={11} style={{ margin: "3.5px 0" }} />
            <Skeleton width="40%" height={11} style={{ margin: "3.5px 0" }} />
          </Stack>
          <Actions>
            <Skeleton width="100%" height={30} radius={999} />
            <Skeleton width="100%" height={30} radius={999} />
            <Skeleton width={30} height={30} radius={999} style={{ flex: "none" }} />
          </Actions>
        </AutoHeight>
      </Card>
    );
  }

  const open: Record<Exclude<PlaceStatus, "loading">, { text: string; tone: "good" | "warn" | "bad" }> = {
    open: { text: hours ?? `Open until ${closesAt}`, tone: "good" },
    "closing-soon": { text: hours ?? `Closes soon, at ${closesAt}`, tone: "warn" },
    closed: { text: hours ?? `Closed, opens ${opensAt}`, tone: "bad" },
  };
  const now = open[status];
  const distanceChip = (
    <>
      <Icon.directions size={11} />
      {distance}
    </>
  );

  return (
    <Card label={`${name}, ${category}`} className={className} data-variant="place" data-status={status}>
      <AutoHeight>
        {renderMap ? (
          <MapFrame label={`Map showing ${name}, ${distance}`} aspect={MAP_ASPECT.tall} chip={distanceChip}>
            {renderMap({
              kind: "place",
              label: `Map showing ${name}, ${distance}`,
              aspect: MAP_ASPECT.tall,
              status,
              markers: [
                { role: "you", at: you },
                { role: "destination", at: coords },
              ],
            })}
          </MapFrame>
        ) : (
          <MapView
            label={`Map showing ${name}, ${distance}`}
            route={PLACE_WALK}
            dashed
            markers={[
              { kind: "dot", at: PLACE_YOU, hollow: true, live: true },
              { kind: "pin", at: PLACE_PIN },
            ]}
            chip={distanceChip}
          />
        )}
        <Stack gap={2}>
          <div className={t.place} data-logo={logo ? "" : undefined}>
            {logo && <Logo brand={logo} size="xl" />}
            <Stack gap={2}>
              <div className={t.split}>
                <Title>{name}</Title>
                <Fine>{source.name}</Fine>
              </div>
              <div className={t.meta}>
                <span>
                  <Rating value={rating} />
                  <span>({reviews})</span>
                </span>
                <span>{category}</span>
                <span>{price}</span>
              </div>
            </Stack>
          </div>
          <Sub one>{address}</Sub>
          <Sub tone={now.tone}>{now.text}</Sub>
        </Stack>
        <Actions>
          <Button kind="primary" icon={<Icon.directions size={13} />} onClick={onDirections} style={{ flex: 1 }}>
            Directions
          </Button>
          <Button icon={<Icon.phone size={13} />} onClick={onCall} style={{ flex: 1 }}>
            Call
          </Button>
          <Button aria-label="Website" icon={<Icon.globe size={14} />} onClick={onWebsite} />
        </Actions>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Ride: from quote to drop-off                                              */
/* ------------------------------------------------------------------------ */

const DRIVER: Driver = { name: "Marcus Reed", rating: 4.9, car: "White Toyota Camry", plate: "T748213C" };

/** The driver comes up the street to the pickup at the start of the trip route. */
const APPROACH: [number, number][] = [
  [214, 96],
  [118, 96],
  [46, 96],
  [46, 106],
];

function Ride({
  status = "arriving",
  service = BRANDS.atlas,
  tier = "Comfort",
  driver = DRIVER,
  pickup = "Grand Central, Vanderbilt Ave",
  dropoff = "245 W 17th St, Chelsea",
  arrivesIn = 4,
  waitUntil = "10:31",
  dropoffAt = "10:42",
  fare = "$27.40",
  estimate = "$24 to 30",
  progress = 0.55,
  vehicle = "sedan",
  pickupCoords = { lat: 40.7527, lng: -73.9772 },
  dropoffCoords = { lat: 40.7410, lng: -73.9970 },
  driverCoords = { lat: 40.7505, lng: -73.9734 },
  route,
  renderMap,
  note,
  onStatusChange,
  onRequest,
  onCall,
  onCancel,
  onRetry,
  onShare,
  onRate,
  className,
}: Omit<RideProps, "variant">) {
  const [phase, setPhase] = useSynced<RideStatus>(status, onStatusChange);
  const [stars, setStars] = useState(0);
  const car = vehicleArt(CARS, vehicle);
  // The card follows the driver row only between searching and arriving: everywhere else the parts below change height too.
  const [step, setStep] = useState({ from: phase, to: phase });
  if (step.to !== phase) setStep({ from: step.to, to: phase });
  const onlyRow = [step.from, step.to].every((it) => it === "searching" || it === "arriving");
  const start = MAP_POINTS.route[0];
  const end = MAP_POINTS.route[MAP_POINTS.route.length - 1];
  const first = driver.name.split(" ")[0];

  const cancel = () => {
    if (!onCancel) return warnNoHandler("TravelCard ride", "onCancel");
    onCancel();
    setPhase("cancelled");
  };

  const meta: Record<RideStatus, ReactNode> = {
    review: <Pill>Needs approval</Pill>,
    searching: <Pill icon={<Spinner size={11} />}>Searching</Pill>,
    "no-drivers": <Pill tone="warn">No drivers</Pill>,
    arriving: <Pill>{arrivesIn} min away</Pill>,
    arrived: <Pill tone="good">At pickup</Pill>,
    "on-trip": <Pill>Arrives {dropoffAt}</Pill>,
    completed: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Arrived
      </Pill>
    ),
    cancelled: <Pill>Cancelled</Pill>,
  };

  const title: Record<RideStatus, string> = {
    review: `${tier}, ${estimate}`,
    searching: "Finding your driver",
    "no-drivers": "No drivers nearby",
    arriving: `${first} is on the way`,
    arrived: `${first} is at the pickup`,
    "on-trip": `On the way to ${dropoff}`,
    completed: `${fare} paid`,
    cancelled: "Ride cancelled",
  };

  const request: MapRequest = {
    kind: "ride",
    label: title[phase],
    aspect: MAP_ASPECT.short,
    status: phase,
    markers:
      phase === "arriving" || phase === "arrived"
        ? [
            { role: "vehicle", at: driverCoords },
            { role: "pickup", at: pickupCoords },
          ]
        : phase === "on-trip"
          ? [
              { role: "vehicle", at: driverCoords },
              { role: "dropoff", at: dropoffCoords },
            ]
          : [
              { role: "pickup", at: pickupCoords },
              { role: "dropoff", at: dropoffCoords },
            ],
    route,
    progress: phase === "on-trip" ? progress : undefined,
  };

  const map = renderMap ? (
    <MapFrame label={request.label} aspect={MAP_ASPECT.short}>
      {renderMap(request)}
    </MapFrame>
  ) : phase === "searching" || phase === "no-drivers" ? (
      <MapView label={`Looking for drivers near ${pickup}`} short markers={[{ kind: "dot", at: start, hollow: true, live: phase === "searching" }]} />
    ) : phase === "arriving" ? (
      <MapView
        label={`Driver is ${arrivesIn} minutes from ${pickup}`}
        short
        route={APPROACH}
        progress={0.35}
        vehicle="car"
        art={car}
        markers={[{ kind: "dot", at: start, hollow: true }]}
      />
    ) : phase === "arrived" ? (
      <MapView label={`Driver is at ${pickup}`} short route={APPROACH} progress={1} vehicle="car" art={car} />
    ) : phase === "on-trip" ? (
      <MapView label={`On the way to ${dropoff}`} short route={MAP_POINTS.route} progress={progress} vehicle="car" art={car} markers={[{ kind: "dot", at: start, passed: true }, { kind: "pin", at: end }]} />
    ) : (
      <MapView
        label={`Trip from ${pickup} to ${dropoff}`}
        short
        route={MAP_POINTS.route}
        faded={phase === "cancelled"}
        markers={[
          { kind: "dot", at: start, hollow: true },
          { kind: "pin", at: end },
        ]}
      />
    );

  const showDriver = phase === "arriving" || phase === "arrived" || phase === "on-trip" || phase === "completed";
  const mapKey = phase === "searching" || phase === "no-drivers" ? "s" : phase === "arriving" || phase === "arrived" ? "a" : phase === "on-trip" ? "d" : "t";

  const right: Partial<Record<RideStatus, [string, string]>> = {
    review: ["in 5 min", ""],
    arriving: [`in ${arrivesIn} min`, ""],
    "on-trip": ["", dropoffAt],
    completed: ["", fare],
  };
  const [pickupRight, dropoffRight] = right[phase] ?? ["", ""];

  return (
    <Card
      label={`${service.name} ride: ${title[phase]}`}
      busy={phase === "searching"}
      announce={title[phase]}
      className={className}
      data-variant="ride"
      data-status={phase}
    >
      <AutoHeight>
        <Header brand={service} source={`${service.name} ${tier}`} meta={meta[phase]} metaKey={phase} />
        <Crossfade k={mapKey}>{map}</Crossfade>
        <Crossfade k={phase}>
          <Title>{title[phase]}</Title>
        </Crossfade>

        {/* Opens its own row, so the stops below glide down instead of jumping. */}
        <Reveal show={showDriver} follow={onlyRow}>
          <div className={t.driver}>
            <Avatar name={driver.name} src={driver.photo} />
            <span className={t.driverText}>
              <span className={t.driverName}>
                {driver.name}
                <Rating value={driver.rating} />
              </span>
              <span key={driver.car} className={t.car}>
                {driver.car}
              </span>
            </span>
            <span className={t.plate}>
              <TextSwap value={driver.plate} align="end" />
            </span>
          </div>
        </Reveal>

        <ol className={t.stops} aria-label="Trip">
          <li className={t.stop}>
            <span className={t.stopMark} aria-hidden />
            <span className={t.stopText}>
              <span>{pickup}</span>
              <TextSwap value={pickupRight} align="end" />
            </span>
          </li>
          <li className={t.stop} data-end="">
            <span className={t.stopMark} aria-hidden />
            <span className={t.stopText}>
              <span>{dropoff}</span>
              <TextSwap value={dropoffRight} align="end" />
            </span>
          </li>
        </ol>

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={phase}>
          <Stack gap={12}>
            {phase === "review" && (
              <Stack gap={8}>
                <Actions split>
                  <Button onClick={cancel}>Not now</Button>
                  <Button
                    kind="primary"
                    onClick={() => {
                      if (!onRequest) return warnNoHandler("TravelCard ride", "onRequest");
                      onRequest();
                      setPhase("searching");
                    }}
                  >
                    Request ride
                  </Button>
                </Actions>
                <Fine>Nothing is booked until you confirm.</Fine>
              </Stack>
            )}
            {phase === "searching" && (
              <Button block onClick={cancel}>
                Cancel request
              </Button>
            )}
            {phase === "no-drivers" && (
              <>
                <Notice tone="warn">
                  <b>Every {tier} driver nearby is busy.</b> {note ?? "Demand is high right now. Try again in a few minutes."}
                </Notice>
                <Actions split>
                  <Button onClick={cancel}>Cancel</Button>
                  <Button kind="primary" icon={<Icon.refresh size={12} />} onClick={onRetry}>
                    Try again
                  </Button>
                </Actions>
              </>
            )}
            {(phase === "arriving" || phase === "arrived") && (
              <>
                {phase === "arrived" && (
                  <Notice icon={<Icon.clock size={14} />}>
                    <b>Free waiting until {waitUntil}.</b> {note ?? "After that a small per minute fee applies."}
                  </Notice>
                )}
                <Actions split>
                  <Button icon={<Icon.phone size={13} />} onClick={onCall}>
                    Call {first}
                  </Button>
                  <Button onClick={cancel}>Cancel ride</Button>
                </Actions>
              </>
            )}
            {phase === "on-trip" && (
              <Button block icon={<Icon.external size={13} />} onClick={onShare}>
                Share live trip
              </Button>
            )}
            {phase === "completed" && (
              <div className={t.rateRow}>
                <Rating
                  value={stars}
                  label={`Rate ${driver.name}`}
                  onChange={(n) => {
                    setStars(n);
                    onRate?.(n);
                  }}
                />
                <Fine>
                  <TextSwap value={stars ? "Thanks, rating sent" : `How was the ride with ${first}?`} align="center" />
                </Fine>
              </div>
            )}
            {phase === "cancelled" && (
              <Notice icon={<Icon.x size={14} />}>
                <b>Ride cancelled.</b> {note ?? "It was within the free window, so no fee was charged."}
              </Notice>
            )}
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Flight: one leg, from check-in to the baggage belt                        */
/* ------------------------------------------------------------------------ */

const ARC_W = 340;
const ARC_H = 112;
const ARC_ASPECT = ARC_W / ARC_H;

/** Puts the middle of the 14px plane on 0,0. By weight, not by its box: wings and nose are not even. */
const PLANE_CENTER = "translate(-6.65 -7)";

/** Room around the route: the airport codes stand beside its ends, the plane needs its circle. */
const ARC_PAD_X = 64;
const ARC_PAD_Y = 22;

/** Where the route lies on the world map and how far the view zooms in on it. */
function routeView(from: GeoPoint, to: GeoPoint) {
  const a = project(from);
  const b = project(to);
  // The short way around, also across the date line.
  if (b.x - a.x > 180) b.x -= 360;
  if (b.x - a.x < -180) b.x += 360;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  // Long flights bow towards the nearer pole, as they do on a globe.
  const pole = from.lat + to.lat >= 0 ? -1 : 1;
  const side = dx === 0 ? 1 : Math.sign(dx) * pole;
  const c = { x: (a.x + b.x) / 2 - dy * 0.2 * side, y: (a.y + b.y) / 2 + dx * 0.2 * side };
  const mid = { x: (a.x + b.x) / 4 + c.x / 2, y: (a.y + b.y) / 4 + c.y / 2 };
  const xs = [a.x, b.x, mid.x];
  const ys = [a.y, b.y, mid.y];
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // Never closer than about 13 degrees: a map of the world, not of a city.
  const scale = Math.min(26, (ARC_W - ARC_PAD_X * 2) / (right - left || 1), (ARC_H - ARC_PAD_Y * 2) / (bottom - top || 1));
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  const at = (p: { x: number; y: number }) => ({
    x: Number(((p.x - x) * scale + ARC_W / 2).toFixed(2)),
    y: Number(((p.y - y) * scale + ARC_H / 2).toFixed(2)),
  });
  return { p0: at(a), p1: at(c), p2: at(b), land: landPath({ x, y, scale, width: ARC_W, height: ARC_H }) };
}

/**
 * The route on a dotted map of the world, zoomed to the two airports, with the
 * plane at `progress` along the way. Drawn, so it needs no map key.
 */
function FlightArc({ progress, aircraft, muted, label, from, to }: { progress: number; aircraft?: VehicleArt; muted?: boolean; label: string; from: Airport & { coords: GeoPoint }; to: Airport & { coords: GeoPoint } }) {
  // A dot under a parked plane would show between its wings: it appears once the plane is clear of it.
  const clear = (p: { x: number; y: number }) =>
    aircraft ? Math.min(1, Math.max(0, (Math.hypot(at.x - p.x, at.y - p.y) - aircraft.width / 2 - 4) / 6)) : undefined;
  // The codes keep clear of the wings when the plane stands at the gate.
  const gap = aircraft ? Math.max(aircraft.width, aircraft.height) / 2 + 6 : 16;
  const { lat: lat0, lng: lng0 } = from.coords;
  const { lat: lat1, lng: lng1 } = to.coords;
  const { p0, p1, p2, land } = useMemo(() => routeView({ lat: lat0, lng: lng0 }, { lat: lat1, lng: lng1 }), [lat0, lng0, lat1, lng1]);
  // Codes sit on the outer side of each end, clear of the plane at take-off.
  const out = p0.x >= p2.x ? 1 : -1;
  const q = (a: number, b: number, c: number, k: number) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
  const k = Math.min(1, Math.max(0, progress));
  const at = { x: q(p0.x, p1.x, p2.x, k), y: q(p0.y, p1.y, p2.y, k) };
  // Tangent for the plane's heading.
  const dx = 2 * (1 - k) * (p1.x - p0.x) + 2 * k * (p2.x - p1.x);
  const dy = 2 * (1 - k) * (p1.y - p0.y) + 2 * k * (p2.y - p1.y);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  // The flown part of the curve, split with de Casteljau.
  const m = { x: p0.x + (p1.x - p0.x) * k, y: p0.y + (p1.y - p0.y) * k };
  const flown = `M${p0.x} ${p0.y} Q${m.x} ${m.y} ${at.x} ${at.y}`;
  const whole = `M${p0.x} ${p0.y} Q${p1.x} ${p1.y} ${p2.x} ${p2.y}`;

  return (
    <div className={t.arc} data-muted={muted ? "" : undefined} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${ARC_W} ${ARC_H}`} preserveAspectRatio="xMidYMid slice" aria-hidden>
        <path d={land.d} className={t.arcLand} strokeDasharray={`0 ${land.step}`} strokeWidth={Number((1 + land.step * 0.22).toFixed(2))} />
        <path d={whole} className={t.arcRest} />
        {k > 0 && <path d={flown} className={t.arcFlown} />}
        <circle cx={p0.x} cy={p0.y} r="3.5" className={t.arcFrom} opacity={clear(p0)} />
        <circle cx={p2.x} cy={p2.y} r="3.5" className={t.arcTo} opacity={clear(p2)} />
        <text x={p0.x + gap * out} y={p0.y + 3.5} className={t.arcLabel} textAnchor={out > 0 ? "start" : "end"}>
          {from.code}
        </text>
        <text x={p2.x - gap * out} y={p2.y + 3.5} className={t.arcLabel} textAnchor={out > 0 ? "end" : "start"}>
          {to.code}
        </text>
        {/* Drawn into the strip, so plane, circle and line share one position and never round apart. */}
        {aircraft ? (
          <MapSprite art={aircraft} x={at.x} y={at.y} angle={angle} air />
        ) : (
          <g className={t.arcPlane} transform={`translate(${at.x} ${at.y})`}>
            <circle r="11" />
            <g transform={`rotate(${angle}) ${PLANE_CENTER}`}>
              <Icon.plane size={14} />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

function Flight({
  status = "scheduled",
  airline = BRANDS.northline,
  flight = "NL 214",
  date = "Sun, Dec 27",
  // Local times: New York is UTC-5, San Francisco UTC-8 in December.
  from = { code: "NYC", city: "New York", time: "08:00", newTime: "08:45", coords: { lat: 40.6413, lng: -73.7781 } },
  to = { code: "SFO", city: "San Francisco", time: "11:20", newTime: "12:05", coords: { lat: 37.6213, lng: -122.379 } },
  duration = "6h 20m",
  remaining = "2h 25m",
  terminal = "4",
  arrivalTerminal = "2",
  gate = "B32",
  oldGate = "B22",
  boarding = "07:20",
  newBoarding = "08:05",
  seat = "14A",
  belt = "7",
  delay = "45 min",
  progress = 0.62,
  aircraft = "airliner",
  confirmation = "QX7P2M",
  alternative = { flight: "NL 218", time: "11:15" },
  renderMap,
  note,
  onBoardingPass,
  onRebook,
  onOptions,
  className,
}: Omit<FlightProps, "variant">) {
  const delayed = status === "delayed";
  const cancelled = status === "cancelled";
  const at = status === "in-air" ? progress : status === "landed" ? 1 : 0;
  // Eased once for both: the plane on the map and the one between the cities move as one.
  const shown = useEasedProgress(at) ?? 0;

  const meta: Record<FlightStatus, ReactNode> = {
    scheduled: date,
    boarding: <Pill tone="good">Boarding</Pill>,
    delayed: <Pill tone="warn">Delayed {delay}</Pill>,
    "gate-change": <Pill tone="warn">Gate changed</Pill>,
    "in-air": <Pill>In the air</Pill>,
    landed: (
      <Pill tone="good" icon={<Icon.check size={11} />}>
        Landed
      </Pill>
    ),
    cancelled: <Pill tone="bad">Cancelled</Pill>,
  };

  const time = (a: Airport) =>
    delayed && a.newTime ? (
      <span className={t.time} data-tone="warn">
        <Was>{a.time}</Was>
        {a.newTime}
      </span>
    ) : (
      <span className={t.time}>{a.time}</span>
    );

  const facts =
    status === "landed"
      ? [
          { label: "Terminal", value: arrivalTerminal },
          { label: "Baggage", value: `Belt ${belt}` },
          { label: "Seat", value: seat },
        ]
      : [
          { label: "Terminal", value: terminal },
          {
            label: "Gate",
            value: (
              <TextSwap value={status === "gate-change" ? `${oldGate} ${gate}` : gate}>
                {status === "gate-change" ? (
                  <>
                    <Was>{oldGate}</Was>
                    {gate}
                  </>
                ) : (
                  gate
                )}
              </TextSwap>
            ),
            changed: status === "gate-change",
          },
          { label: "Boarding", value: <TextSwap value={status === "boarding" ? "Now" : delayed ? newBoarding : boarding} /> },
          { label: "Seat", value: seat },
        ];

  const announce: Partial<Record<FlightStatus, string>> = {
    boarding: "Boarding now",
    delayed: `Delayed ${delay}`,
    "gate-change": `Gate changed to ${gate}`,
    landed: "Landed",
    cancelled: "Flight cancelled",
  };

  return (
    <Card
      label={`${airline.name} ${flight}, ${from.code} to ${to.code}`}
      announce={announce[status]}
      className={className}
      data-variant="flight"
      data-status={status}
    >
      <AutoHeight>
        <Header brand={airline} source={`${airline.name} ${flight}`} meta={meta[status]} metaKey={status} />

        {renderMap ? (
          <MapFrame label={`Route from ${from.city} to ${to.city}`} aspect={ARC_ASPECT}>
            {renderMap({
              kind: "flight",
              label: `Route from ${from.city} to ${to.city}`,
              aspect: ARC_ASPECT,
              status,
              markers: [
                { role: "origin", at: from.coords },
                { role: "destination", at: to.coords },
              ],
              progress: at,
            })}
          </MapFrame>
        ) : (
          // Without coordinates there is no honest place for the route on a map.
          from.coords &&
          to.coords && (
            <FlightArc
              progress={shown}
              aircraft={vehicleArt(AIRCRAFT, aircraft)}
              muted={cancelled}
              label={`Route from ${from.city} to ${to.city}`}
              from={{ ...from, coords: from.coords }}
              to={{ ...to, coords: to.coords }}
            />
          )
        )}

        <div className={t.route} data-muted={cancelled ? "" : undefined}>
          <span className={t.port}>
            <span className={t.code}>{from.code}</span>
            {time(from)}
            <span className={t.city}>{from.city}</span>
          </span>
          <span className={t.path}>
            <span className={t.pathLine} data-muted={at === 0 ? "" : undefined} style={{ "--tr-progress": `${shown * 100}%` } as CSSProperties}>
              <svg className={t.plane} viewBox="-10 -10 20 20" aria-hidden>
                <circle r="10" />
                <g transform={PLANE_CENTER}>
                  <Icon.plane size={14} />
                </g>
              </svg>
            </span>
            <span className={t.duration}>
              {/* One swap when the countdown starts and one when it ends, not one per minute. */}
              <TextSwap value={status === "in-air" ? "left" : duration} align="center">
                {status === "in-air" ? `${remaining} left` : duration}
              </TextSwap>
            </span>
          </span>
          <span className={t.port} data-end="">
            <span className={t.code}>{to.code}</span>
            {time(to)}
            <span className={t.city}>{to.city}</span>
          </span>
        </div>

        {!cancelled && (
          <Crossfade k={status === "landed" ? "arrival" : "departure"}>
            <Facts facts={facts} />
          </Crossfade>
        )}

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={status}>
          <Stack gap={12}>
            {delayed && (
              <Notice tone="warn">
                <b>New departure {from.newTime}.</b> {note ?? "The aircraft is arriving late from its previous flight."}
              </Notice>
            )}
            {status === "gate-change" && (
              <Notice tone="warn">
                <b>
                  Now Gate {gate}, not {oldGate}.
                </b>{" "}
                {note ?? "Boarding time stays the same."}
              </Notice>
            )}
            {cancelled && (
              <Notice tone="bad">
                <b>{airline.name} cancelled this flight.</b>{" "}
                {note ?? `There is a free seat on ${alternative.flight} at ${alternative.time}, with no change fee.`}
              </Notice>
            )}

            {cancelled ? (
              <Actions split>
                <Button onClick={onOptions}>Other options</Button>
                <Button kind="primary" onClick={onRebook}>
                  Rebook {alternative.flight}
                </Button>
              </Actions>
            ) : (
              <div className={t.split}>
                <span className={t.booking}>
                  <Fine>Booking {confirmation}</Fine>
                  <CopyButton value={confirmation} label="Copy booking code" />
                </span>
                {status !== "landed" && (
                  <Button icon={<Icon.ticket size={14} />} onClick={onBoardingPass} kind={status === "boarding" ? "primary" : "secondary"}>
                    Boarding pass
                  </Button>
                )}
              </div>
            )}
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Entry                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * Travel cards for an agent that gets you places: a spot on a map, a ride
 * from request to drop-off, and a flight from gate to baggage belt.
 */
export function TravelCard(props: TravelCardProps) {
  switch (props.variant) {
    case "place": {
      const { variant: _v, ...rest } = props;
      return <Place {...rest} />;
    }
    case "ride": {
      const { variant: _v, ...rest } = props;
      return <Ride {...rest} />;
    }
    case "flight": {
      const { variant: _v, ...rest } = props;
      return <Flight {...rest} />;
    }
  }
}

export type { Brand, VehicleArt };
