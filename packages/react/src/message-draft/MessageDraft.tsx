"use client";

import { useState, type ReactNode } from "react";
import {
  Actions,
  AutoHeight,
  Avatar,
  Button,
  Card,
  Stack,
  Crossfade,
  Chip,
  Header,
  Icon,
  Notice,
  Pill,
  Spinner,
  useIsoLayoutEffect,
  useSynced,
  warnNoHandler,
  type Brand,
} from "../shared/AgentCard";
import { BRANDS } from "../shared/brands";
import m from "./MessageDraft.module.css";

/* ------------------------------------------------------------------------ */
/* Types                                                                     */
/* ------------------------------------------------------------------------ */

export const MESSAGE_DRAFT_VARIANTS = ["email", "chat"] as const;
export type MessageDraftVariant = (typeof MESSAGE_DRAFT_VARIANTS)[number];

export const MESSAGE_DRAFT_STATUSES = ["draft", "sending", "sent", "scheduled", "failed", "replied"] as const;
export type MessageDraftStatus = (typeof MESSAGE_DRAFT_STATUSES)[number];

export type Attachment = { name: string; size: string; kind?: string };
export type Reply = { from: string; at: string; text: string; photo?: string };
/** A recipient: a name, or a name with the address it goes to and a photo. */
export type Recipient = string | { name: string; address: string; photo?: string };

export type Draft = { subject?: string; body: string };

type Base = {
  status?: MessageDraftStatus;
  /** Called whenever the card moves to another status on its own (after Send, Cancel send). */
  onStatusChange?: (status: MessageDraftStatus) => void;
  app?: Brand;
  /** The text. Follows the prop until the person edits it. */
  body?: string;
  sentAt?: string;
  scheduledFor?: string;
  error?: string;
  reply?: Reply;
  /** Resolve to finish, return false or throw to land on "failed". */
  onSend?: (draft: Draft) => void | boolean | Promise<void | boolean>;
  /** Called when editing is done, with the new text. */
  onEdit?: (draft: Draft) => void;
  onDiscard?: () => void;
  /** Stops a scheduled send. Resolve to go back to the draft, return false or throw to stay scheduled. */
  onCancelSchedule?: () => void | boolean | Promise<void | boolean>;
  onOpen?: () => void;
  className?: string;
};

export type EmailDraftProps = Base & {
  variant: "email";
  /** The account it is sent from. */
  from?: string;
  to?: Recipient[];
  cc?: Recipient[];
  subject?: string;
  attachment?: Attachment;
};

export type ChatDraftProps = Base & {
  variant: "chat";
  to?: string;
  /** "+1 212 555 0148" or a handle. */
  handle?: string;
  /** When the message was read, for the replied status. */
  readAt?: string;
};

export type MessageDraftCardProps = EmailDraftProps | ChatDraftProps;

/* ------------------------------------------------------------------------ */
/* Shared logic                                                              */
/* ------------------------------------------------------------------------ */

const nameOf = (r: Recipient) => (typeof r === "string" ? r : r.name);

function useDraft(props: Pick<Base, "status" | "onStatusChange" | "onSend" | "onEdit" | "onCancelSchedule">, subject: string | undefined, body: string, card: string) {
  const [phase, setPhase] = useSynced<MessageDraftStatus>(props.status ?? "draft", props.onStatusChange);
  const [editing, setEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [ownText, setOwnText] = useState(body);
  const [ownTitle, setOwnTitle] = useState(subject ?? "");
  // Until the person edits, the text follows the prop (an agent can stream or rewrite it).
  const text = dirty ? ownText : body;
  const title = dirty ? ownTitle : (subject ?? "");

  const setText = (value: string) => {
    if (!dirty) setOwnTitle(subject ?? "");
    setDirty(true);
    setOwnText(value);
  };
  const setTitle = (value: string) => {
    if (!dirty) setOwnText(body);
    setDirty(true);
    setOwnTitle(value);
  };

  const [from, setFrom] = useState<MessageDraftStatus>("draft");
  const send = async () => {
    if (!props.onSend) return warnNoHandler(card, "onSend");
    setEditing(false);
    setFrom(phase === "scheduled" || phase === "failed" ? phase : "draft");
    setPhase("sending");
    try {
      const [result] = await Promise.all([props.onSend({ subject: title || undefined, body: text }), new Promise((r) => window.setTimeout(r, 500))]);
      setPhase(result === false ? "failed" : "sent");
    } catch {
      setPhase("failed");
    }
  };

  const toggleEdit = () => {
    if (editing) props.onEdit?.({ subject: title || undefined, body: text });
    if (phase === "failed") setPhase("draft");
    setEditing(!editing);
  };

  const cancelSchedule = async () => {
    if (!props.onCancelSchedule) return warnNoHandler(card, "onCancelSchedule");
    try {
      const result = await props.onCancelSchedule();
      if (result !== false) setPhase("draft");
    } catch {
      // Stays scheduled: the send was not stopped.
    }
  };

  /** What the card shows: while sending, the layout it was sent from. */
  const view: MessageDraftStatus = phase === "sending" ? from : phase;
  return { phase, view, editing, toggleEdit, text, setText, title, setTitle, send, cancelSchedule };
}

function statusPill(phase: MessageDraftStatus, scheduledFor: string): ReactNode {
  switch (phase) {
    case "draft":
      return <Pill>Draft</Pill>;
    case "sending":
      return <Pill icon={<Spinner size={11} />}>Sending</Pill>;
    case "sent":
      return (
        <Pill tone="good" icon={<Icon.check size={11} />}>
          Sent
        </Pill>
      );
    case "scheduled":
      return <Pill icon={<Icon.clock size={11} />}>{scheduledFor}</Pill>;
    case "failed":
      return <Pill tone="bad">Not sent</Pill>;
    case "replied":
      return <Pill tone="good">Replied</Pill>;
  }
}

const ANNOUNCE: Partial<Record<MessageDraftStatus, string>> = {
  sending: "Sending",
  sent: "Sent",
  failed: "Not sent",
  replied: "New reply",
};

/** Grows a textarea with its text where `field-sizing` is not supported yet. */
function useGrow(el: HTMLTextAreaElement | null, value: string) {
  useIsoLayoutEffect(() => {
    if (!el) return;
    if (typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [el, value]);
}

/* ------------------------------------------------------------------------ */
/* Email                                                                     */
/* ------------------------------------------------------------------------ */

/** Demo portrait from randomuser.me. Pass your own photo URL in real use. */
const SAM_PHOTO = "https://randomuser.me/api/portraits/men/32.jpg";

const EMAIL_BODY = `Hi Sam,

Thanks for picking up repair ticket 4417. The laptop battery is swelling and the trackpad no longer clicks, so I would like the battery replaced under warranty.

I attached photos of the case and the purchase receipt. I can drop it off on Tuesday at 10:30.

Best,
Alex`;

function Email({
  status = "draft",
  app = BRANDS.inkpost,
  from = "alex.morgan@inkpost.example",
  to = [{ name: "Sam Patel", address: "sam.patel@voltra.example", photo: SAM_PHOTO }],
  cc = [],
  subject = "Repair ticket 4417: swollen battery",
  body = EMAIL_BODY,
  attachment = { name: "Battery photos and receipt.pdf", size: "2.4 MB", kind: "PDF" },
  sentAt = "10:52",
  scheduledFor = "Tomorrow 08:00",
  error = "Inkpost lost the connection to the mail server.",
  reply = {
    from: "Sam Patel",
    photo: SAM_PHOTO,
    at: "11:20",
    text: "Thanks Alex, that is covered by the warranty. Bring the charger too, we will check both on Tuesday.",
  },
  onStatusChange,
  onSend,
  onEdit,
  onDiscard,
  onCancelSchedule,
  onOpen,
  className,
}: Omit<EmailDraftProps, "variant">) {
  const d = useDraft({ status, onStatusChange, onSend, onEdit, onCancelSchedule }, subject, body, "MessageDraftCard email");
  const [open, setOpen] = useState(false);
  const [area, setArea] = useState<HTMLTextAreaElement | null>(null);
  useGrow(area, d.text);
  const long = d.text.split("\n").length > 6 || d.text.length > 300;
  const draft = d.phase === "draft" || d.phase === "sending";
  const first = nameOf(to[0] ?? "them");

  const people = (list: Recipient[]) =>
    list.map((r) => {
      const name = nameOf(r);
      const address = typeof r === "string" ? undefined : r.address;
      const photo = typeof r === "string" ? undefined : r.photo;
      return (
        <Chip key={name} lead={<Avatar name={name} size="sm" src={photo} />}>
          {name}
          {address && <span className={m.address}> {address}</span>}
        </Chip>
      );
    });

  return (
    <Card
      label={`Email to ${to.map(nameOf).join(", ")}: ${d.title}`}
      busy={d.phase === "sending"}
      announce={ANNOUNCE[d.phase]}
      className={className}
      data-variant="email"
      data-status={d.phase}
    >
      <AutoHeight>
        <Header brand={app} source={draft ? "Email draft" : "Email"} meta={statusPill(d.phase, scheduledFor)} metaKey={d.phase} />

        <dl className={m.fields}>
          <div className={m.field}>
            <dt>From</dt>
            <dd>
              <span className={m.plain}>{from}</span>
            </dd>
          </div>
          <div className={m.field}>
            <dt>To</dt>
            <dd>{people(to)}</dd>
          </div>
          {cc.length > 0 && (
            <div className={m.field}>
              <dt>Cc</dt>
              <dd>{people(cc)}</dd>
            </div>
          )}
          <div className={m.field}>
            <dt>Subject</dt>
            <dd>
              {d.editing ? (
                <input className={m.input} value={d.title} onChange={(e) => d.setTitle(e.target.value)} aria-label="Subject" />
              ) : (
                <span className={m.subject}>{d.title}</span>
              )}
            </dd>
          </div>
        </dl>

        {/* One box for reading and editing, so pressing Edit never moves the text. */}
        <div className={m.box} data-editing={d.editing ? "" : undefined}>
          {d.editing ? (
            <textarea
              ref={setArea}
              className={`${m.body} ${m.area}`}
              value={d.text}
              onChange={(e) => d.setText(e.target.value)}
              aria-label="Message"
              autoFocus
            />
          ) : (
            <div className={m.body} data-clamped={long && !open ? "" : undefined}>
              {d.text}
            </div>
          )}
        </div>
        {long && !d.editing && (
          <button type="button" className={m.more} onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? "Show less" : "Show all"}
          </button>
        )}

        {attachment && (
          <span className={m.file}>
            <span className={m.fileIcon} aria-hidden>
              {attachment.kind ?? "FILE"}
            </span>
            <span className={m.fileText}>
              <span>{attachment.name}</span>
              <span>{attachment.size}</span>
            </span>
          </span>
        )}

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={d.view}>
          <Stack gap={12}>
            <Outcome phase={d.view} sentAt={sentAt} scheduledFor={scheduledFor} error={error} reply={reply} who={first} />

            <Footer d={d} onDiscard={onDiscard} onOpen={onOpen} openLabel="Open thread" />
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Chat                                                                      */
/* ------------------------------------------------------------------------ */

function Chat({
  status = "draft",
  app = BRANDS.whatsapp,
  to = "Sara Haddad",
  handle = "+1 212 555 0148",
  body = "Hey, the repair shop moved me to 10:30 on Tuesday. Can we push our coffee to 12:00 at Fern & Fig?",
  sentAt = "10:52",
  readAt = "10:53",
  scheduledFor = "Tomorrow 08:00",
  error = "Sara's phone could not be reached.",
  reply = { from: "Sara Haddad", at: "10:55", text: "Sure, 12 works. See you there!" },
  onStatusChange,
  onSend,
  onEdit,
  onDiscard,
  onCancelSchedule,
  onOpen,
  className,
}: Omit<ChatDraftProps, "variant">) {
  const d = useDraft({ status, onStatusChange, onSend, onEdit, onCancelSchedule }, undefined, body, "MessageDraftCard chat");
  const [area, setArea] = useState<HTMLTextAreaElement | null>(null);
  useGrow(area, d.text);
  const draft = d.phase === "draft" || d.phase === "sending";

  const receipt: Record<MessageDraftStatus, ReactNode> = {
    draft: "Not sent yet",
    sending: "Not sent yet",
    sent: `Delivered ${sentAt}`,
    scheduled: `Sends ${scheduledFor.toLowerCase()}`,
    failed: (
      <>
        <Icon.alert size={11} /> Not delivered
      </>
    ),
    replied: `Read ${readAt}`,
  };

  return (
    <Card label={`Message to ${to}`} busy={d.phase === "sending"} announce={ANNOUNCE[d.phase]} className={className} data-variant="chat" data-status={d.phase}>
      <AutoHeight>
        <Header brand={app} source={draft ? `${app.name} draft` : app.name} meta={statusPill(d.phase, scheduledFor)} metaKey={d.phase} />

        <div className={m.to}>
          <Avatar name={to} />
          <span className={m.toText}>
            <span>{to}</span>
            <span>{handle}</span>
          </span>
        </div>

        <div className={m.thread}>
          {d.editing ? (
            <div className={m.chatArea}>
              <textarea
                ref={setArea}
                className={m.area}
                value={d.text}
                onChange={(e) => d.setText(e.target.value)}
                aria-label="Message"
                autoFocus
              />
            </div>
          ) : (
            <span
              className={m.bubble}
              data-from="me"
              data-draft={draft || d.phase === "scheduled" ? "" : undefined}
              data-failed={d.phase === "failed" ? "" : undefined}
            >
              {d.text}
            </span>
          )}
          <span className={m.receipt} data-tone={d.phase === "failed" ? "bad" : undefined}>
            <Crossfade k={d.phase} align="end">
              <span className={m.receiptText}>{receipt[d.phase]}</span>
            </Crossfade>
          </span>
          {d.phase === "replied" && (
            <span className={m.bubble} data-from="them">
              {reply.text}
            </span>
          )}
        </div>

        {/* The outcome region crossfades as a whole when the state changes. */}
        <Crossfade k={d.view}>
          <Stack gap={12}>
            <Outcome phase={d.view} sentAt={sentAt} scheduledFor={scheduledFor} error={error} reply={reply} who={to} chat />

            <Footer d={d} onDiscard={onDiscard} onOpen={onOpen} openLabel={`Open in ${app.name}`} />
          </Stack>
        </Crossfade>
      </AutoHeight>
    </Card>
  );
}

/* ------------------------------------------------------------------------ */
/* Pieces both share                                                         */
/* ------------------------------------------------------------------------ */

function Outcome({
  phase,
  sentAt,
  scheduledFor,
  error,
  reply,
  who,
  chat,
}: {
  phase: MessageDraftStatus;
  sentAt: string;
  scheduledFor: string;
  error: string;
  reply: Reply;
  who: string;
  chat?: boolean;
}) {
  if (phase === "failed")
    return (
      <Notice tone="bad">
        <b>Not sent.</b> {error}
      </Notice>
    );
  if (phase === "scheduled")
    return (
      <Notice icon={<Icon.clock size={14} />}>
        <b>Sends {scheduledFor.toLowerCase()}.</b> You can still change or cancel it.
      </Notice>
    );
  if (phase === "sent" && !chat)
    return (
      <Notice tone="good">
        <b>Sent at {sentAt}.</b> I will tell you when {who} replies.
      </Notice>
    );
  if (phase === "replied" && !chat)
    return (
      <div className={m.reply}>
        <Avatar name={reply.from} src={reply.photo} />
        <span className={m.replyText}>
          <span className={m.replyHead}>
            <span>{reply.from}</span>
            <span>{reply.at}</span>
          </span>
          <span>{reply.text}</span>
        </span>
      </div>
    );
  return null;
}

/*
 * Button layout rule for the family: a decision between two outcomes uses two
 * equal buttons (split). Composing uses a quiet Discard on the left and the
 * actions on the right, like a mail client.
 */
function Footer({
  d,
  onDiscard,
  onOpen,
  openLabel,
}: {
  d: ReturnType<typeof useDraft>;
  onDiscard?: () => void;
  onOpen?: () => void;
  openLabel: string;
}) {
  const sending = d.phase === "sending";
  if (d.view === "draft") {
    return (
      <Actions>
        <Button kind="quiet" disabled={d.phase === "sending"} onClick={onDiscard}>
          Discard
        </Button>
        <span style={{ flex: 1 }} />
        <Button icon={d.editing ? <Icon.check size={13} /> : <Icon.pencil size={12} />} disabled={d.phase === "sending"} onClick={d.toggleEdit}>
          {d.editing ? "Done" : "Edit"}
        </Button>
        <Button kind="primary" icon={<Icon.send size={12} />} loading={d.phase === "sending"} onClick={d.send}>
          Send
        </Button>
      </Actions>
    );
  }
  if (d.view === "failed") {
    return (
      <Actions split>
        <Button disabled={sending} onClick={d.toggleEdit}>
          Edit
        </Button>
        <Button kind="primary" icon={<Icon.refresh size={12} />} loading={sending} onClick={d.send}>
          Try again
        </Button>
      </Actions>
    );
  }
  if (d.view === "scheduled") {
    return (
      <Actions split>
        <Button disabled={sending} onClick={d.cancelSchedule}>
          Cancel send
        </Button>
        <Button kind="primary" icon={<Icon.send size={12} />} loading={sending} onClick={d.send}>
          Send now
        </Button>
      </Actions>
    );
  }
  return (
    <Button block icon={<Icon.external size={13} />} onClick={onOpen}>
      {openLabel}
    </Button>
  );
}

/* ------------------------------------------------------------------------ */
/* Entry                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * A message the agent wrote for you, as an email or a chat message. Nothing
 * goes out until you press Send, and Send only works with `onSend`. Edit
 * opens the text in place.
 */
export function MessageDraftCard(props: MessageDraftCardProps) {
  switch (props.variant) {
    case "email": {
      const { variant: _v, ...rest } = props;
      return <Email {...rest} />;
    }
    case "chat": {
      const { variant: _v, ...rest } = props;
      return <Chat {...rest} />;
    }
  }
}

export type { Brand };
