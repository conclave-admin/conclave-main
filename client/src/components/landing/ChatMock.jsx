import ProductDemo from "./ProductDemo";

/**
 * Four columns naming what the demo just showed, so the story is legible to
 * someone who skims past the animation or never sees it play.
 */
const FEATURES = [
  ["Chat", "Rooms for every project, with replies that stay in context."],
  [
    "Decide",
    "Mark the message where the room agreed. It becomes a decision anyone can find later.",
  ],
  [
    "Assign",
    "Turn the next step into an action item with an owner and a due date.",
  ],
  [
    "Catch up",
    "Back after a day away? A catch-up digest shows what changed in a minute.",
  ],
];

/**
 * The landing page's product section.
 *
 * The section's own frame — the purple, the heading, the lead — is unchanged.
 * What sits inside it is now the self-playing demo (brief 0d) in place of the
 * three tabs and the static weekend-crew window.
 *
 * Both demo variants are rendered and one is hidden by a media query rather
 * than chosen in JavaScript: picking in JS needs the viewport width at first
 * paint, which is exactly the thing that is wrong during hydration.
 */
export default function ChatMock() {
  return (
    <section id="product-preview" className="cl-product">
      <div className="cl-container">
        <div className="cl-product-intro">
          <div>
            <p className="cl-eyebrow">A closer look at Conclave</p>
            <h2>
              In the chat.
              <br />
              <em>Out in the world.</em>
            </h2>
          </div>
          <p>
            Conclave turns the moment a room agrees into a decision with an
            owner and a date, so nobody has to scroll back to find it.
          </p>
        </div>

        <div className="cl-product-demo">
          <ProductDemo variant="desktop" />
          <ProductDemo variant="phone" />
        </div>

        <div className="cl-product-feats">
          {FEATURES.map(([title, copy]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
