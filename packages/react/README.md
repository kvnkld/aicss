# @aicss/react

Free AICSS React components. CSS modules included. No Tailwind peer dependency.

```bash
npm install @aicss/react
```

```tsx
import { ThinkingState } from "@aicss/react/thinking-state";
import { Orb } from "@aicss/react/orbs";
```

In Next.js add `transpilePackages: ["@aicss/react"]`.

## Agent cards

Cards an agent drops into a conversation, one component per category. Pick the card with `variant` and its state with `status`. Every prop has demo data, so a bare card renders in full. Actions (Pay, Send, Turn on, and so on) only move a card on when you pass their handler, so a card never shows "Paid" or "Sent" for something that did not happen.

```tsx
import { CommerceCard } from "@aicss/react/commerce";
import { TravelCard } from "@aicss/react/travel";
import { ScheduleCard } from "@aicss/react/schedule";
import { MessageDraftCard } from "@aicss/react/message-draft";

<CommerceCard variant="picks" status="ready" title="Headphones for long flights" picks={picks} onChoose={choose} />
<CommerceCard variant="checkout" status="review" onPay={pay} onDecline={decline} />
<CommerceCard variant="order" status="shipped" trackUrl={url} />
<TravelCard variant="flight" status="gate-change" gate="B12" oldGate="A7" />
<ScheduleCard variant="routine" layout="inline" status="active" onToggle={toggle} />
<MessageDraftCard variant="email" status="draft" onSend={send} />
```

- `commerce`: `picks`, `checkout`, `order`, `receipt`, `price-watch` (pass `onPay` and the price watch turns into its own checkout)
- `travel`: `place`, `ride`, `flight`
- `schedule`: `event`, `routine`
- `message-draft`: `email`, `chat`

### Cars and planes

The travel maps draw the vehicle from above. Pick one of five cars and five planes by name:

```tsx
<TravelCard variant="ride" vehicle="suv" />
<TravelCard variant="flight" aircraft="jumbo" />
```

- `vehicle`: `sedan` (default), `suv`, `compact`, `van`, `coupe`
- `aircraft`: `airliner` (default), `jumbo`, `jet`, `turboprop`, `propeller`

`"marker"` shows a plain round marker instead. For your own picture, pass `{ src, width, height }`: seen from above, nose to the right, size in map pixels. `CARS`, `AIRCRAFT`, `CAR_MODELS` and `AIRCRAFT_MODELS` are exported, for a picker.

A place shows its logo beside the name when you pass one: `<TravelCard variant="place" name="Your place" logo={{ name: "Your place", src: "/logo.png" }} />`

Docs: [https://www.aicss.dev](https://www.aicss.dev)
