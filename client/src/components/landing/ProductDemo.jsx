import Spinner from "@/components/ui/Spinner";
import useDemoClock from "@/hooks/useDemoClock";
import IconMark from "@/assets/brand/logo.svg?react";
import IconDecisions from "@/assets/icons/decisions.svg?react";
import IconPin from "@/assets/icons/pin.svg?react";
import IconSend from "@/assets/icons/send.svg?react";
import IconPlus from "@/assets/icons/plus.svg?react";
import IconCalendar from "@/assets/icons/calendar.svg?react";
import IconClose from "@/assets/icons/close.svg?react";
import IconSuccess from "@/assets/icons/success.svg?react";
import IconTasks from "@/assets/icons/tasks.svg?react";
import IconInfo from "@/assets/icons/toast-info.svg?react";
import IconPause from "@/assets/icons/pause.svg?react";
import IconPlay from "@/assets/icons/play.svg?react";
import IconChevronLeft from "@/assets/icons/chevron-left.svg?react";
import { DEMO_DESCRIPTION, demoState } from "./demoScript";

function Typing({ who }) {
  return (
    <div className="cl-dm-typing" role="img" aria-label={`${who} is typing`}>
      <i />
      <i />
      <i />
    </div>
  );
}

/** Desktop avatars are 32, the phone's are 28. */
function Message({ who, avatar, size, time, text, pinned, enter, children }) {
  return (
    <div className={`cl-dm-msg ${enter}${pinned ? " is-pinned" : ""}`}>
      <span
        className={`cl-dm-av cl-dm-av-${size} ${avatar}`}
        aria-hidden="true"
      >
        {who[0]}
      </span>
      <div>
        <div className="cl-dm-meta">
          {who}
          {time && <time>{time}</time>}
          {pinned && (
            <span className="cl-dm-pin cl-dm-pop">
              <IconPin />
              Pinned
            </span>
          )}
        </div>
        {text ? <div className="cl-dm-bub">{text}</div> : <Typing who={who} />}
      </div>
      {children}
    </div>
  );
}

function DecisionCard() {
  return (
    <div className="cl-dm-card cl-dm-slide">
      <div className="cl-dm-row">
        <span className="cl-dm-badge">
          <IconSuccess />
          Decided
        </span>
        <span className="cl-dm-small cl-dm-push">Tue 9 Dec</span>
      </div>
      <p className="cl-dm-card-t">Ship onboarding on Thursday</p>
      <div className="cl-dm-row">
        <span className="cl-dm-av cl-dm-av-20 cl-dm-av-ada" aria-hidden="true">
          A
        </span>
        <span className="cl-dm-small">Ada · from Product launch</span>
      </div>
    </div>
  );
}

function ActionCard({ typed, caret, assignee, due }) {
  return (
    <div className="cl-dm-card cl-dm-enter">
      <div className="cl-dm-row">
        <span className="cl-dm-chk" aria-hidden="true" />
        <p className="cl-dm-card-t cl-dm-min">
          {typed}
          {caret && <span className="cl-dm-caret" aria-hidden="true" />}
        </p>
      </div>
      <div className="cl-dm-row cl-dm-row-chips">
        {assignee && (
          <span className="cl-dm-row cl-dm-pop cl-dm-assignee">
            <span
              className="cl-dm-av cl-dm-av-20 cl-dm-av-ada"
              aria-hidden="true"
            >
              A
            </span>
            <span className="cl-dm-small cl-dm-strong">Ada</span>
          </span>
        )}
        {due && (
          <span className="cl-dm-chip cl-dm-drop">
            <IconCalendar />
            Due Wed
          </span>
        )}
      </div>
    </div>
  );
}

/** Deliberately not the real Toast: it has a list variant the Toast spec doesn't define. */
function DigestToast({ preparing }) {
  if (preparing)
    return (
      <div className="cl-dm-ts cl-dm-enter">
        {/* The shipped Spinner, per the spec: the canvas's own mark rules are stale. */}
        <Spinner size={20} inline label="Preparing your catch-up" />
        <div className="cl-dm-ts-body">
          <p className="cl-dm-ts-title">Preparing your catch-up</p>
        </div>
      </div>
    );
  return (
    <div className="cl-dm-ts cl-dm-fadein">
      <IconInfo className="cl-dm-ts-glyph" aria-hidden="true" />
      <div className="cl-dm-ts-body">
        <p className="cl-dm-ts-title">Your catch-up digest</p>
        <p className="cl-dm-ts-desc">
          1 decision and 1 action item since you left.
        </p>
        <ul className="cl-dm-ts-list">
          <li>
            <IconSuccess />
            Decided: Ship onboarding on Thursday
          </li>
          <li>
            <IconTasks />
            Ada · Write the launch announcement · Wed
          </li>
        </ul>
      </div>
      <span className="cl-dm-ts-x" aria-hidden="true">
        <IconClose />
      </span>
    </div>
  );
}

function RoomHeader({ phone }) {
  return (
    <div className="cl-dm-hd">
      {phone ? (
        <span className="cl-dm-back" aria-hidden="true">
          <IconChevronLeft />
        </span>
      ) : (
        <IconMark className="cl-dm-mark" />
      )}
      <div>
        <p className="cl-dm-hd-t">Product launch</p>
        <p className="cl-dm-hd-s">3 members</p>
      </div>
      <div className="cl-dm-stack">
        {["A", "T", "K"].map((letter, i) => (
          <span
            key={letter}
            className={`cl-dm-av cl-dm-av-24 ${["cl-dm-av-ada", "cl-dm-av-tunde", "cl-dm-av-kemi"][i]}`}
            aria-hidden="true"
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}

function Composer({ placeholder }) {
  return (
    <div className="cl-dm-composer">
      <div className="cl-dm-field">{placeholder}</div>
      <span className="cl-dm-send">
        <IconSend />
      </span>
    </div>
  );
}

/**
 * A self-playing illustration of one story in one room, for the landing page.
 *
 * It is an illustration, not the real app: its markup and classes are its own
 * so that changing a real component never silently redraws the marketing page,
 * and so the demo can show a toast variant the shipped Toast doesn't have.
 *
 * The two variants tell the same story off the same clock but are laid out
 * differently, as the design draws them. Desktop puts decisions and action
 * items in a side panel. The phone has no panel at all: the decision and the
 * action item appear inline in the conversation, indented under the avatar,
 * which is what a phone client would actually do.
 *
 * Everything visible is derived from one clock (see demoScript.js). The
 * visuals are `aria-hidden` and replaced by a single description, because a
 * screen reader walking a looping animation element by element would be
 * unusable; the controls below it stay real buttons.
 *
 * @param {object} props
 * @param {"desktop"|"phone"} [props.variant]
 */
export default function ProductDemo({ variant = "desktop" }) {
  const { t, playing, reduced, toggle, seek, ref } = useDemoClock();
  const s = demoState(t, { variant, still: reduced });
  const phone = variant === "phone";
  const size = phone ? 28 : 32;

  const messages = (
    <>
      {s.typingAda1 && (
        <Message
          who="Ada"
          avatar="cl-dm-av-ada"
          size={size}
          enter="cl-dm-fadein"
        />
      )}
      {s.messageOne && (
        <Message
          who="Ada"
          avatar="cl-dm-av-ada"
          size={size}
          time="09:41"
          enter="cl-dm-enter"
          text="Are we shipping the new onboarding on Thursday?"
        />
      )}
      {s.typingTunde && (
        <Message
          who="Tunde"
          avatar="cl-dm-av-tunde"
          size={size}
          enter="cl-dm-fadein"
        />
      )}
      {s.messageTwo && (
        <Message
          who="Tunde"
          avatar="cl-dm-av-tunde"
          size={size}
          time="09:42"
          enter="cl-dm-enter"
          text="QA is clean. Only the invite email copy is left."
        />
      )}
      {s.typingAda2 && (
        <Message
          who="Ada"
          avatar="cl-dm-av-ada"
          size={size}
          enter="cl-dm-fadein"
        />
      )}
      {s.messageThree && (
        <Message
          who="Ada"
          avatar="cl-dm-av-ada"
          size={size}
          time="09:43"
          enter="cl-dm-enter"
          pinned={s.pinned}
          text="Then let's ship Thursday. I'll own the announcement."
        >
          {!phone && s.toolbar && (
            <div className="cl-dm-tool cl-dm-fadein" aria-hidden="true">
              <span className={`cl-dm-tbtn${s.toolbarDown ? " is-down" : ""}`}>
                <IconDecisions />
                Mark as decision
              </span>
            </div>
          )}
        </Message>
      )}
    </>
  );

  /* The phone's whole story happens in the conversation: no side panel. Each
     of these is indented to the avatar's width so it reads as belonging to
     the message above it rather than as a new speaker. */
  const inline = (
    <>
      {s.quickAction && (
        <div className="cl-dm-indent">
          <span
            className={`cl-dm-qa cl-dm-enter${s.quickActionDown ? " is-down" : ""}`}
          >
            <IconDecisions />
            Mark as decision
          </span>
        </div>
      )}
      {s.decision && (
        <div className="cl-dm-indent">
          <DecisionCard />
        </div>
      )}
      {s.quickActionTwo && (
        <div className="cl-dm-indent">
          <span className={`cl-dm-qa cl-dm-enter${s.addDown ? " is-down" : ""}`}>
            <IconPlus />
            Add action item
          </span>
        </div>
      )}
      {s.action && (
        <div className="cl-dm-indent">
          <ActionCard
            typed={s.typed}
            caret={s.caret}
            assignee={s.assignee}
            due={s.due}
          />
        </div>
      )}
    </>
  );

  const panel = (
    <div className="cl-dm-panel">
      <p className="cl-dm-plabel">Decisions</p>
      <div className="cl-dm-slot cl-dm-slot-dec">
        {s.decision ? (
          <DecisionCard />
        ) : (
          <p className="cl-dm-empty">No decisions yet</p>
        )}
      </div>
      <p className="cl-dm-plabel cl-dm-plabel-2">Action items</p>
      <div className="cl-dm-slot cl-dm-slot-act">
        {s.action ? (
          <ActionCard
            typed={s.typed}
            caret={s.caret}
            assignee={s.assignee}
            due={s.due}
          />
        ) : (
          <p className="cl-dm-empty">No action items yet</p>
        )}
      </div>
      <div className="cl-dm-add-wrap">
        <span className={`cl-dm-btn2${s.addDown ? " is-down" : ""}`}>
          <IconPlus />
          Add action item
        </span>
      </div>
      <p className="cl-dm-small cl-dm-foot">
        Decisions and action items stay pinned to the room, however far the
        chat scrolls.
      </p>
    </div>
  );

  const toast = (s.preparing || s.digest) && (
    <div className="cl-dm-toast-slot">
      <DigestToast preparing={s.preparing} />
    </div>
  );

  return (
    <div
      ref={ref}
      className={`cl-dm ${phone ? "cl-dm-mobile" : "cl-dm-desktop"}${
        reduced ? " is-frozen" : ""
      }${s.isResetting ? " is-reset" : ""}`}
    >
      <p className="cl-dm-sr">{DEMO_DESCRIPTION}</p>

      <div className="cl-dm-stage" aria-hidden="true">
        {phone ? (
          <div className="cl-dm-phone">
            <RoomHeader phone />
            <div className="cl-dm-msgs">
              {messages}
              {inline}
            </div>
            <Composer placeholder="Message" />
            {toast}
          </div>
        ) : (
          <div className="cl-dm-win">
            <RoomHeader />
            <div className="cl-dm-body">
              <div className="cl-dm-chat">
                <div className="cl-dm-msgs">{messages}</div>
                <Composer placeholder="Message Product launch" />
                {toast}
              </div>
              {panel}
            </div>
          </div>
        )}

        {s.ringOne && (
          <span
            className="cl-dm-ring"
            style={{ left: s.ringOneAt[0], top: s.ringOneAt[1] }}
          />
        )}
        {s.ringTwo && (
          <span
            className="cl-dm-ring"
            style={{ left: s.ringTwoAt[0], top: s.ringTwoAt[1] }}
          />
        )}
        <span
          className={`${phone ? "cl-dm-tap" : "cl-dm-cur"}${
            s.cursorVisible ? " is-on" : ""
          }${s.cursorDown ? " is-down" : ""}`}
          style={{ left: s.cursorAt[0], top: s.cursorAt[1] }}
        />
      </div>

      <div className="cl-dm-controls">
        <div className="cl-dm-stg" role="group" aria-label="Demo steps">
          {s.stages.map((stage) => (
            <button
              key={stage.label}
              type="button"
              className={`cl-dm-stg-b${stage.isCurrent ? " is-on" : ""}`}
              aria-current={stage.isCurrent ? "step" : undefined}
              onClick={() => seek(stage.seekTo)}
            >
              <span className="cl-dm-stg-t">
                <span
                  className="cl-dm-stg-f"
                  style={{ width: `${(stage.progress * 100).toFixed(1)}%` }}
                />
              </span>
              <span>
                <span className="cl-dm-stg-n">{stage.number}</span>
                {stage.label}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="cl-dm-pbtn"
          onClick={toggle}
          aria-label={playing ? "Pause demo" : "Play demo"}
        >
          {playing ? <IconPause /> : <IconPlay />}
        </button>
      </div>
    </div>
  );
}
